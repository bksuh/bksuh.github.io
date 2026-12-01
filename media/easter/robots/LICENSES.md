# Robot models in the easter egg

`spot.bin`, `go2.bin` and `rby1.bin` are posed, merged and decimated versions of the models in
[MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie). They were baked from the
MJCF files and OBJ meshes listed below (standing "home" keyframe for Spot and Go2, zero pose for
RB-Y1), reduced to 30k–50k triangles, and stored as plain vertex/colour/index buffers by
`scripts/mjcf_bake.py` (e.g. `python3 scripts/mjcf_bake.py bake <menagerie>/unitree_go2/go2.xml go2.bin 30000 home`).

| File | Source in Menagerie | Original | License |
|---|---|---|---|
| `spot.bin` | `boston_dynamics_spot/spot.xml` | Boston Dynamics Spot; derived from `spot_ros2` (bdaiinstitute) and Clearpath Robotics' `spot_ros` | BSD-3-Clause, Copyright (c) 2021 Clearpath Robotics Inc. |
| `go2.bin` | `unitree_go2/go2.xml` | Unitree Go2; derived from Unitree's public model | BSD-3-Clause, Copyright (c) 2016-2022 HangZhou YuShu TECHNOLOGY CO.,LTD. ("Unitree Robotics") |
| `rby1.bin` | `rainbow_robotics_rby1/rby1a_1.2.xml` | Rainbow Robotics RB-Y1 (model A, v1.2); derived from Rainbow Robotics' public resources | Apache-2.0 |

The full license texts are in the matching folders of the Menagerie repository:
`boston_dynamics_spot/LICENSE`, `unitree_go2/LICENSE`, `rainbow_robotics_rby1/LICENSE`.

Spot, Go2 and RB-Y1 are products and trademarks of their respective makers. They appear here only
as props in a personal joke page, with no endorsement implied.

## BSD-3-Clause (Spot, Go2)

Redistribution and use in source and binary forms, with or without modification, are permitted
provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions
   and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice, this list of
   conditions and the following disclaimer in the documentation and/or other materials provided
   with the distribution.
3. Neither the name of the copyright holder nor the names of its contributors may be used to
   endorse or promote products derived from this software without specific prior written
   permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR
IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR
CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER
IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF
THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

## Apache-2.0 (RB-Y1)

Licensed under the Apache License, Version 2.0: https://www.apache.org/licenses/LICENSE-2.0.
Changes made: the model was posed, its meshes merged into one, decimated, and re-encoded as a
binary vertex/colour/index buffer.
