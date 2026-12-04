# Twenty-Fifth Baam · Tower of God

A fan-made character page for Twenty-Fifth Baam: an interactive 3D model in front of the Tower, his profile, position and strengths. You can switch between Part 1 and Part 2.

## Run it locally

```bash
npm install
npm start          # serves ./site at http://localhost:5173
```

In VS Code you can also run the **Serve site** task (Ctrl+Shift+B) or press F5 to serve the site and open it in Chrome.

The page has to be served over HTTP. Opening `site/index.html` straight from disk won't work, because the 3D model (`site/baam.b64.txt`) is loaded with `fetch`.

## Layout

| Path | What it is |
| --- | --- |
| `site/index.html` | Entry page |
| `site/assets/` | Compiled Vite bundle (React + three.js), CSS and fonts |
| `site/baam.b64.txt` | The 3D model as a base64-encoded GLB |
| `site/favicon.svg` | Tower icon |

> **Note:** `site/` holds the **compiled build** only. The original source (React/TS components) wasn't included, so the JS in `site/assets/` is minified.

## Credits

- 3D model: "Tower of God - The 25th Baam (3D Model) + DL" by [HiGuys920](https://sketchfab.com/higuys920), [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/). [Source](https://sketchfab.com/3d-models/tower-of-god-the-25th-baam-3d-model-dl-c8b01e23f39447a4ba50171a92d98ab0)
- *Tower of God* © SIU. This is an unofficial fan project.
