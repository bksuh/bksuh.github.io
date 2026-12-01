# bksuh.github.io

Personal homepage of Bokeon Suh — a plain static site (no build step), deployed to GitHub Pages by
`.github/workflows/pages-deploy.yml`.

| File | What it is |
| --- | --- |
| `index.html` | Home: bio, news, publications, gallery preview, education |
| `gallery.html` | Album list and album view (`gallery.html?album=<id>`) |
| `style.css` | All styles (light/dark colors are the variables at the top) |
| `theme.js` | Dark/light toggle; remembers the choice, otherwise follows the OS |
| `albums.js` | Gallery helpers shared by both pages |
| `gallery-data.js` | Album list, **generated** — do not edit by hand |
| `media/` | Profile photo, favicons, gallery albums |

## Edit content

News, publications and education are written directly in `index.html`.

## Add a gallery album

```
media/gallery/<category>/<YYYY-MM>_<slug>/
    album.json   {"title": "ICRA 2026", "place": "Vienna, Austria", "cover": "03.jpg",
                  "captions": {"01.jpg": "My poster"}}          (all optional)
    *.jpg *.png *.webp *.gif *.mp4 *.webm
```

`<category>` becomes a filter chip (e.g. `conferences`, `grad-school`, `personal`). Then regenerate the data file:

```bash
python3 scripts/build_gallery.py
```

The Gallery section and nav link stay hidden until at least one album exists.

## Preview locally

```bash
python3 -m http.server 8000
```
