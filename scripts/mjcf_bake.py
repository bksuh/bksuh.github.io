"""Bake a MuJoCo Menagerie robot (MJCF + OBJ meshes) into one posed, decimated, vertex-coloured mesh.

usage:
  python3 -I mjcf_bake.py list  <robot.xml>                 -> prints the OBJ files the visual geoms use
  python3 -I mjcf_bake.py bake  <robot.xml> <out.bin> <tris> [key]
Output .bin (little endian): uint32 nV, uint32 nT, uint32 flags(bit0: uint16 indices),
  float32 pos[nV*3] (three.js frame: y up, robot facing +z), uint8 col[nV*3] padded to 4 bytes,
  uint16|uint32 idx[nT*3].
"""
import sys, os, struct, math
import xml.etree.ElementTree as ET
import numpy as np

def fl(s, n=None):
    v = [float(x) for x in s.split()]
    return v

def quat_to_mat(q):
    w, x, y, z = q
    n = math.sqrt(w*w + x*x + y*y + z*z); w, x, y, z = w/n, x/n, y/n, z/n
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
                     [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
                     [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])

def axis_angle(axis, a):
    axis = np.asarray(axis, float); axis = axis / np.linalg.norm(axis)
    x, y, z = axis; c, s = math.cos(a), math.sin(a); C = 1 - c
    return np.array([[c+x*x*C, x*y*C-z*s, x*z*C+y*s],
                     [y*x*C+z*s, c+y*y*C, y*z*C-x*s],
                     [z*x*C-y*s, z*y*C+x*s, c+z*z*C]])

def euler_mat(e, seq):
    R = np.eye(3)
    for ang, ax in zip(e, seq):
        v = {'x': [1, 0, 0], 'y': [0, 1, 0], 'z': [0, 0, 1]}[ax.lower()]
        Ri = axis_angle(v, ang)
        R = R @ Ri if ax.islower() else Ri @ R   # lowercase: intrinsic (rotating frame)
    return R

def T(R=None, p=None):
    M = np.eye(4)
    if R is not None: M[:3, :3] = R
    if p is not None: M[:3, 3] = p
    return M

class MJCF:
    def __init__(self, path):
        self.path = path; self.dir = os.path.dirname(path)
        self.root = ET.parse(path).getroot()
        comp = self.root.find('compiler')
        self.meshdir = os.path.join(self.dir, comp.get('meshdir', '') if comp is not None else '')
        self.angle_deg = comp is not None and comp.get('angle', 'degree') == 'degree'
        self.eulerseq = comp.get('eulerseq', 'xyz') if comp is not None else 'xyz'
        self.defaults = {}
        top = self.root.find('default')
        if top is not None: self._defaults(top, 'main', {})
        self.materials = {m.get('name'): m.attrib for m in self.root.iter('material') if m.get('name')}
        self.meshes = {}
        for a in self.root.iter('asset'):
            for m in a.findall('mesh'):
                f = m.get('file'); name = m.get('name') or os.path.splitext(os.path.basename(f))[0]
                self.meshes[name] = (f, fl(m.get('scale', '1 1 1')))

    def _defaults(self, el, name, inherited):
        here = {k: dict(v) for k, v in inherited.items()}
        for ch in el:
            if ch.tag != 'default': here.setdefault(ch.tag, {}).update(ch.attrib)
        self.defaults[name] = here
        for ch in el.findall('default'): self._defaults(ch, ch.get('class'), here)

    def attrs(self, el, cls):
        c = el.get('class') or cls or 'main'
        d = dict(self.defaults.get(c, self.defaults.get('main', {})).get(el.tag, {}))
        d.update(el.attrib)
        return d

    def rot(self, a):
        if 'quat' in a: return quat_to_mat(fl(a['quat']))
        if 'euler' in a:
            e = fl(a['euler'])
            if self.angle_deg: e = [math.radians(x) for x in e]
            return euler_mat(e, self.eulerseq)
        if 'axisangle' in a:
            v = fl(a['axisangle']); ang = math.radians(v[3]) if self.angle_deg else v[3]
            return axis_angle(v[:3], ang)
        if 'zaxis' in a:
            z = np.array(fl(a['zaxis'])); z /= np.linalg.norm(z)
            ref = np.array([1, 0, 0]) if abs(z[0]) < 0.9 else np.array([0, 1, 0])
            x = np.cross(ref, z); x /= np.linalg.norm(x); y = np.cross(z, x)
            return np.stack([x, y, z], 1)
        return np.eye(3)

    def visual_geoms(self, qpos=None):
        """yield (world 4x4, mesh name, rgba) for every visual mesh geom"""
        out, qi = [], [0]
        def walk(body, M, cls):
            cls = body.get('childclass') or cls
            a = self.attrs(body, cls) if body.tag == 'body' else {}
            if body.tag == 'body':
                M = M @ T(self.rot(a), fl(a.get('pos', '0 0 0')))
            for j in list(body.findall('joint')) + list(body.findall('freejoint')):
                ja = self.attrs(j, cls)
                if j.tag == 'freejoint' or ja.get('type') == 'free':
                    qi[0] += 7; continue
                q = qpos[qi[0]] if qpos is not None and qi[0] < len(qpos) else 0.0
                qi[0] += 1
                if ja.get('type', 'hinge') == 'hinge':
                    p = np.array(fl(ja.get('pos', '0 0 0')))
                    M = M @ T(None, p) @ T(axis_angle(fl(ja.get('axis', '0 0 1')), q)) @ T(None, -p)
                elif ja.get('type') == 'slide':
                    M = M @ T(None, np.array(fl(ja.get('axis', '0 0 1'))) * q)
            for g in body.findall('geom'):
                ga = self.attrs(g, cls)
                if ga.get('type', 'sphere') != 'mesh' or 'mesh' not in ga: continue
                if not (ga.get('group') == '2' or ga.get('contype') == '0'): continue
                rgba = fl(ga['rgba']) if 'rgba' in g.attrib else None
                if rgba is None and 'material' in ga and 'rgba' in self.materials.get(ga['material'], {}):
                    rgba = fl(self.materials[ga['material']]['rgba'])
                if rgba is None: rgba = fl(ga.get('rgba', '0.5 0.5 0.5 1'))
                if rgba[3] < 0.05: continue
                out.append((M @ T(self.rot(ga), fl(ga.get('pos', '0 0 0'))), ga['mesh'], rgba))
            for ch in body.findall('body'): walk(ch, M, cls)
        wb = self.root.find('worldbody')
        for b in wb.findall('body'): walk(b, np.eye(4), None)
        return out

def load_obj(path):
    V, F = [], []
    with open(path) as f:
        for ln in f:
            if ln.startswith('v '):
                V.append([float(x) for x in ln.split()[1:4]])
            elif ln.startswith('f '):
                idx = [int(t.split('/')[0]) for t in ln.split()[1:]]
                idx = [i - 1 if i > 0 else len(V) + i for i in idx]
                for k in range(1, len(idx) - 1): F.append([idx[0], idx[k], idx[k + 1]])
    return np.array(V, float), np.array(F, np.int64)

def main():
    cmd, xml = sys.argv[1], sys.argv[2]
    m = MJCF(xml)
    if cmd == 'list':
        names = sorted({g[1] for g in m.visual_geoms()})
        for n in names: print(m.meshes[n][0])
        return
    out, tris = sys.argv[3], int(sys.argv[4])
    key = sys.argv[5] if len(sys.argv) > 5 else None
    qpos = None
    if key:
        for k in m.root.iter('key'):
            if k.get('name') == key: qpos = fl(k.get('qpos'))
    import open3d as o3d
    geoms = m.visual_geoms(qpos)
    allV, allF, allC, off = [], [], [], 0
    for M, name, rgba in geoms:
        f, scale = m.meshes[name]
        V, F = load_obj(os.path.join(m.meshdir, f))
        V = V * np.array(scale)
        V = (M[:3, :3] @ V.T).T + M[:3, 3]
        allV.append(V); allF.append(F + off); allC.append(np.tile(rgba[:3], (len(V), 1))); off += len(V)
    V = np.concatenate(allV); F = np.concatenate(allF); Cc = np.concatenate(allC)
    # MuJoCo frame (z up, robot facing +x) -> three.js (y up, facing +z): X = y, Y = z, Z = x
    V = V[:, [1, 2, 0]]
    V[:, 1] -= V[:, 1].min()                                    # stand on the floor
    V[:, 0] -= (V[:, 0].min() + V[:, 0].max()) / 2              # centre left/right and front/back
    V[:, 2] -= (V[:, 2].min() + V[:, 2].max()) / 2
    mesh = o3d.geometry.TriangleMesh(o3d.utility.Vector3dVector(V), o3d.utility.Vector3iVector(F.astype(np.int32)))
    mesh.vertex_colors = o3d.utility.Vector3dVector(Cc)
    mesh.remove_duplicated_vertices(); mesh.remove_degenerate_triangles(); mesh.remove_unreferenced_vertices()
    n0 = len(mesh.triangles)
    if n0 > tris: mesh = mesh.simplify_quadric_decimation(tris)
    mesh.remove_degenerate_triangles(); mesh.remove_unreferenced_vertices()
    V = np.asarray(mesh.vertices, np.float32); F = np.asarray(mesh.triangles, np.uint32)
    C = (np.clip(np.asarray(mesh.vertex_colors), 0, 1) * 255 + 0.5).astype(np.uint8)
    small = len(V) < 65536
    with open(out, 'wb') as fo:
        fo.write(struct.pack('<III', len(V), len(F), 1 if small else 0))
        fo.write(V.tobytes())
        cb = C.tobytes(); fo.write(cb + b'\0' * (-len(cb) % 4))
        fo.write(F.astype(np.uint16 if small else np.uint32).tobytes())
    ext = V.max(0) - V.min(0)
    print(f'{out}: {len(geoms)} geoms, {n0} -> {len(F)} tris, {len(V)} verts, size {ext.round(3)} m, {os.path.getsize(out)//1024} KB')

if __name__ == '__main__':
    main()
