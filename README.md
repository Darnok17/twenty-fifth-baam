# Twenty-Fifth Baam · Tower of God character page

A fan-made character file: Baam stands on shinsu water in front of the Tower, holding an orb of shinsu, next to an editorial-style sheet with his profile, position, strengths and abilities.

**Stack:** Vite · React · TypeScript · Three.js (via React Three Fiber + drei) · @react-three/postprocessing · GSAP · Tailwind CSS v4

## Run it
```bash
npm install
npm run dev             # local dev server
npm run build           # production build -> dist/ (deploy this to Vercel / Cloudflare Pages)
npm run lint            # oxlint
npm run check:content   # spoiler/content rules for src/content/*.json (also runs before both builds)
npm run build:artifact  # build for the Claude artifact preview -> dist-artifact/
```

### In VS Code
- **Ctrl+Shift+B** runs the `dev` task (same as `npm run dev`).
- **F5** starts the dev server and opens the page in Chrome with the debugger attached.
- `build` and `lint` are also available under *Terminal → Run Task*.

## Things to try on the page
- **Part 1 / Part 2** (top of the sheet): switches the whole page between Season 1 (paper page, daylight Tower) and Season 2 (ink page, night Tower with lit windows), and swaps his profile, stats and abilities.
- **Shinsu controls** (over the scene), named after the series' three measures of shinsu: **Baang** (방) is how many units he holds (1–5), **Myun** (면) is their size, **Soo** (수) is their density.
- Click the scene (or **Release**): the Baangs are thrown outward and a wave crosses the water.
- Click any **Position** to read what that role does; Baam's, Khun's and Rak's are marked.
- Move the mouse: Baam's head follows the cursor.
- Drag to look around, scroll to zoom.

## Where things live
| File | What it does |
|---|---|
| `src/content/baam.json` | All text and stats, with separate Part 1 and Part 2 content. Every story claim carries `episodes`, `verified` and `season`. Edit this to change content. |
| `src/content/types.ts` | Types for all content: the character profile, the story strip's chapters and panels, and the codex's characters, floors and quiz. |
| `src/content/chapters.json` | The story strip: chapters, panels and the shot for each chapter and window. |
| `src/content/characters.json` · `floors.json` · `quiz.json` | Codex content: bubble speakers and the relationship map (one line and a tie label each), the Tower map's stops (a floor number only where certain), and the Position Test's questions (written for this page, not from the series). |
| `src/content/ledger.md` | The canon ledger: every story claim, where it's used, its episode range, and the VERIFY checklist. |
| `scripts/check-content.mjs` | Fails the build if any content goes past episode 450, lacks an episode reference, or is missing fields. Prints what still needs verifying. |
| `docs/overhaul/PLAN.md` | The plan for the webtoon-style overhaul, with a status entry per milestone. |
| `src/App.tsx` | Reader layout: the fixed 3D stage, the strip (cover, story chapters, codex) and the HUD. Lazy-loads the 3D scene and starts the model download immediately. |
| `src/components/strip/` | Strip primitives: `Strip`, `Chapter`, `Panel`, `Gutter`, `Bubble`, `Caption`, `Sfx`, `SceneWindow`, driven by the panel types in `src/content/types.ts`. |
| `src/components/hud/` | Reader HUD: progress line with the current chapter, the episode list drawer, and the dev-only shot debug overlay (`?debug=shots`). |
| `src/lib/scroll.ts` | ScrollTrigger → store: current chapter, chapter and strip progress, visible scene windows. |
| `src/lib/toc.ts` | Reader table of contents and the mood for each chapter. |
| `src/components/scene/` | The 3D stage: `Scene` (composes the parts, adaptive quality, render pause), `Character` (model loading, anime outline, shinsu orb), `Lights`, `Post` (post-processing) and `ShotDirector` (scroll-driven camera, mood, shinsu and FX). |
| `src/lib/shots.ts` | Shot keys along the strip: finds the two shots around the middle of the viewport and the mix between them; the shinsu lab's orbit offsets. |
| `src/components/mood.ts` | The eight mood palettes for the 3D stage and blending between any two. |
| `src/components/TowerWorld.tsx` | The Tower backdrop, shinsu water, ripples, click shockwave, rising shinsu particles. |
| `src/components/pose.ts` | Poses the skeleton in code (the model has no animations): stance, raised arm, breathing, head tracking. |
| `src/components/codex/` | The codex's five bonus pages after the story. `Codex` holds the chapter shells (in the main bundle) and lazy-loads each page: `CharacterFile` (the dossier, Part 1 / Part 2 switch, positions, fan ratings), `Relationships` (SVG constellation with a plain list fallback), `ShinsuLab` (sticky interactive window, Baang/Myun/Soo explainers, Thorn and Green April showcases), `PositionTest` (the quiz) and `TowerMap` (scroll climbs the Tower). `shots.ts` has their shots. |
| `src/components/ShinsuControls.tsx` | The Baang / Myun / Soo sliders (used by the shinsu lab). |
| `src/components/scene/setpieces/` | Procedural set pieces (door, lighthouses, Thorn, Green April, train, floor rings), each a lazy chunk mounted near the shots naming it. `floorRings.ts` is how the Tower map tells the rings which floors to mark and light. |
| `src/components/era.ts` | Compatibility wrapper: the old day/night `useEra` API on top of `mood.ts`. |
| `src/components/SceneFallback.tsx` | What shows if WebGL isn't available or the 3D code fails to load. |
| `src/lib/store.ts` | Tiny shared store: loading progress, era, shinsu controls, wave, pointer position, reader chapter/progress/mood and visible windows. |
| `src/lib/model.ts` | Downloads the model with progress reporting. |
| `src/assets/baam.glb` | The optimized model (882 KB). The untouched original is in `model-src/`. |

## How the model was optimized
The original download was 3.26 MB. It was shrunk to 882 KB with [glTF-Transform](https://gltf-transform.dev):
```bash
npx @gltf-transform/cli optimize model-src/baam-original.glb step1.glb --compress false --texture-compress webp --texture-size 1024 --simplify false --instance false --flatten false
npx @gltf-transform/cli quantize step1.glb src/assets/baam.glb --quantization-volume scene
```
Quantization and WebP textures are read natively by three.js, so no extra decoder (Draco/Meshopt) is needed.

## Design
- **Palette** from Baam himself: coat black, warm paper white, and the vermilion of his coat's swirls as the single accent. Part 2 is ink-on-black, Part 1 flips to black-on-paper; both come from four CSS variables switched by `<html data-era>`. Shinsu blue only lives in the 3D scene.
- **Type:** IBM Plex Sans for reading, Archivo (condensed via its width axis) for the name and numbers, and Noto Serif KR Black for the big 밤. The Korean font is subset to the 10 glyphs the page uses (3 KB) with fontTools:
  ```python
  # pick the glyphs from @fontsource/noto-serif-kr's 900-weight chunks, subset, merge, save as woff2
  ```
- **Lettering** (the reader strip): Shantell Sans in speech bubbles (`@fontsource-variable/shantell-sans`), Bangers for English SFX (`@fontsource/bangers`), and Black Han Sans for hangul SFX. All three are under the SIL Open Font License.
- **Black Han Sans subset:** `src/assets/fonts/black-han-sans-sfx.woff2` (3.5 KB) holds only the hangul syllables the SFX panels use. Current glyph list: **쿠 웅 파 앗 쏴 아** (from 쿠웅 / KRRM, 파앗 / FWAP, 쏴아 / SHAAA). If you add an SFX with new syllables, regenerate it from the full `BlackHanSans-Regular.ttf` (google/fonts, `ofl/blackhansans`) with [subset-font](https://www.npmjs.com/package/subset-font) (HarfBuzz, no Python needed), passing every syllable in use:
  ```js
  // node subset.mjs  (run from a scratch folder with subset-font installed, not from this repo)
  import { readFileSync, writeFileSync } from 'node:fs'
  import subsetFont from 'subset-font'
  const out = await subsetFont(readFileSync('BlackHanSans-Regular.ttf'), '쿠웅파앗쏴아', { targetFormat: 'woff2' })
  writeFileSync('src/assets/fonts/black-han-sans-sfx.woff2', out)
  ```
  A syllable missing from the subset would fall back to the Noto Serif KR subset, then the system's Korean font, so `npm run check:content` rejects any SFX whose hangul isn't in the list (`SFX_HANGUL` in `scripts/check-content.mjs` and `src/content/types.ts`; update both when you regenerate). The story chapters (M3) use only 쿠웅, 파앗 and 쏴아, so the subset is unchanged.
- **Moods:** each chapter has a palette (`cave`, `floor-2`, `tests`, `last-test`, `viole`, `workshop`, `hidden-floor`, `train`) set by `data-mood` on its section and, for the chapter being read, on `<html>`. `data-era` still drives the character file.
- Sentence-case labels, thin rules instead of boxes, no glows on the page itself.

## How the scene is made
1. **Post-processing**: gentle bloom only on colors brighter than 1.0 (orb, windows, particles), plus vignette, light grain and AgX tone mapping.
2. **Unlit model**: the model's materials skip tone mapping so its anime colors stay exactly as painted.
3. **Anime outline**: an "inverted hull", a copy of each mesh pushed outward along smooth normals and drawn inside-out, giving a thin dark-blue rim that separates the coat from the background.
4. **The Tower**: stacked cylinders with scattered warm windows; the orb is a distorted translucent sphere so shinsu reads as water.
5. **Pose in code**: limbs are aimed in world space (`aim()` in `pose.ts`), so it works without knowing each bone's local axes.

## Performance
- The 3D code (~1.3 MB) loads as its own chunk; the text appears right away.
- The 3D stage is fixed behind the strip and only renders while a scene window is on screen (counted by ScrollTrigger in `src/lib/scroll.ts`).
- GSAP + ScrollTrigger load as their own chunk after the first render.
- Quality drops automatically (resolution, reflections, particles) on slow devices and small screens.

## After deploying
Change `og:image` in `index.html` to a full URL (`https://your-domain/og.jpg`) so link previews show the image everywhere.

## Credits
3D model: "[Tower of God - The 25th Baam (3D Model)](https://sketchfab.com/3d-models/tower-of-god-the-25th-baam-3d-model-dl-c8b01e23f39447a4ba50171a92d98ab0)" by [HiGuys920](https://sketchfab.com/higuys920), licensed under [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). Optimized (compressed) for the web.

Non-commercial fan project. Tower of God © SIU / Webtoon. Stats are fan ratings, not canon. Content stays within Seasons 1–2.
