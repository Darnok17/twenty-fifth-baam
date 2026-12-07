# Twenty-Fifth Baam: immersive webtoon overhaul (plan)

## Context
The site today is a split page: a 3D Baam in front of a procedural Tower on the left, and a character sheet on the right (bio, facts, position tabs, fan stat bars, abilities), with a Part 1/Part 2 toggle. The goal is to turn it into a vertical, scroll-driven experience that reads like a Tower of God webtoon: panels, gutters, lettering, SFX, a mood for each arc, and a 3D scene that the story drives. All content must stay within **episodes 1–450**.

Notes from reading the code:
- The StrictMode scale fix is already **committed** (`562c025`, `src/components/Scene.tsx:131-136`), and the tree is clean. Keep it. `CharacterModel` moves unchanged.
- `gsap@3.15.1` is installed but never imported. We'll use it for ScrollTrigger.
- `package.json` uses caret ranges, and the lockfile pins what's actually installed (three 0.187.0, fiber 9.8.2, drei 10.7.9, postprocessing 3.2.2, react 19.3.1, vite 8.4.1, tailwind 4.3.5). New dependencies get **exact** versions with no caret.
- The 3D chunk is about 1.3 MB, the model 882 KB, and the main JS 238 KB.

---

## 0. Spoiler audit of current content (cutoff ep 450)

Verdict: no item in `src/data/baam.json` / README / `index.html` is obviously past ep 450. Season 1 and Season 2 both end before 450 in Webtoon's global numbering (as far as I know Season 2 ends around #417). **I'm not certain of that boundary**, so it's open question 1.

| Item | Status |
|---|---|
| Cave, Rachel, opening the door, "Irregular" | OK (ep 1) |
| Position Test on the Second Floor; Baam Wave Controller, Khun Light Bearer, Rak Spear Bearer | OK (Season 1) |
| Jyu Viole Grace, FUG Slayer Candidate, colder, distancing from friends | OK (opening of Season 2) |
| Thorn fragments, Green April, several Baangs, mimicry | OK (Season 2). **Flag:** "needle-shaped" / "bonded with him" wording should be checked |
| Baang / Myun / Soo terminology | OK (introduced in Season 2) |
| **Heights 168 cm / 180 cm** | **Flag:** these look like fan-wiki numbers, not confirmed. Verify or remove |
| **"Team Sweet & Sour"** as Part 2 team | **Flag:** check where and when that name is used, and the roster |
| "Covers Seasons 1 and 2", the og/meta copy | OK if Season 2 ends ≤ 450 (Q1) |
| Stats | Labelled fan ratings; fine |

These are excluded by default even where they might come before 450, because the episode they land on is uncertain or they are major lineage reveals: Baam's parentage or family names, anything Season 3, the Hell Train's later stations and its finale, and any fight whose arc boundary I can't place confidently.

**Process so this stays enforced:** every story-bearing content entry carries `episodes: [from, to]` and `verified: boolean`. A script fails the build if any episode is over 450 or any entry has no episode reference. Unverified entries render with a dev-only "VERIFY" badge, and the build prints a checklist for you.

---

## 1. Creative direction

**Reading model:** a single centered "episode strip" column, about 720px wide on desktop (the width of a webtoon reader) and full-bleed on phones. Panels stack vertically with black or white gutters. Gutter height is pacing: a long empty gutter means a pause or time passing, and a tight stack means action. Some panels are **windows**, transparent cut-outs through which the persistent 3D scene shows. The camera cuts or dollies as each window scrolls through.

**Panel vocabulary** (all original CSS/SVG/3D, nothing traced from official art):
- Narration boxes: rectangular caption boxes, color-keyed by arc.
- Speech bubbles: SVG with a tail; ragged edge for shouting; dashed outline for whispers or thoughts. The speaker name is visually hidden but read by screen readers. **Dialogue is original paraphrase, not quoted translation lines** (Q4).
- SFX lettering: large skewed display type with stroke and drop color, in two layers, Korean hangul over English, e.g. 쿠웅 / KRRM, 파앗 / FWAP, 쏴아 / SHAAA. Animated with a scale-pop on enter.
- Impact panels: radial speed lines, a halftone screen, and a panel-border break where a shinsu blast spills over the gutter.
- Panel-break transitions: tilted borders for action, a slow fade to black for scene changes, and a "page tear" (an SVG mask driven by scroll) for the Part 1 → Part 2 gap.

**Typography:**
- Reading text stays IBM Plex Sans.
- Lettering in bubbles: **Shantell Sans** (OFL, variable, hand-lettered feel, still very readable).
- English SFX: **Bangers** (OFL).
- Hangul SFX: **Black Han Sans** (OFL), subset to the glyphs used, the same way the existing Noto Serif KR subset is made.
- The Noto Serif KR 밤 glyph stays as the signature.

**Palettes (mood per arc; tokens on `<html data-mood>`, generalizing today's `data-era`):**
- `cave`: near-black with one warm star-point (Rachel's light motif, abstract)
- `floor-2`: bright paper white and sky blue, crisp ink lines; Part 1 daylight, as today
- `tests`: warmer paper, cyan shinsu, vermilion accents for action
- `last-test`: desaturated blue-grey turning to black
- `viole`: ink black, cold blue, vermilion; today's Part 2 night
- `workshop` / `hidden-floor` / `train`: variants of the night palette (cyan, violet, sodium-orange)

Shinsu is always cyan-to-white water, and in the 3D scene it always appears as fluid light.

**Atmosphere:**
- Shinsu water and particles are always present (reuse from `TowerWorld.tsx`).
- Fog density and sky color follow mood.
- The Tower is visible in exterior shots, and the camera climbs it to mark floors.

---

## 2. Structure (the scroll, top to bottom)

The strip is divided into chapters, styled as episode headers ("EP. 01-ish"; arc names only, no claimed episode numbers until they are verified).

1. **Cover / title drop.** The Tower in the night sky. "스물다섯번째 밤 / Twenty-Fifth Baam" letters itself in. Below it: an audio opt-in, the episode list (TOC), and a "skip to the codex" link.
2. **Prologue: the cave.** Darkness, one point of light, Rachel (a silhouette only), and the door. Interactive moment: **press and hold to open the door**. The 3D scene: a door of light on the shinsu sea, then the camera pushes through.
3. **Part 1: The Irregular** (`floor-2` / `tests`). Short panel sequences for Season 1 arcs: arrival and the first floors, meeting Khun and Rak, the Second Floor tests, and the Position Test. Episode ranges for each beat go into the ledger and are verified. The 3D scene returns to the day Tower; shinsu ripples grow as Baam learns control.
4. **The Last Test** (`last-test`). The final test of Season 1 on the Second Floor and the climax of Part 1, where Rachel betrays Baam. Done as a slow, wide-gutter sequence; tone over detail, with an optional spoiler veil (Q6). The "Irregular" theme is not this chapter: it runs through all of Part 1 (chapters 2–3).
5. **Gap** (page tear). Time passes. A long black gutter, then the night palette fades in.
6. **Part 2: Jyu Viole Grace** (`viole`, then arc variants). Season 2 arcs in short sequences, each with one SFX "money panel" (a full-impact image) rendered as a 3D window: Thorn shards, Green April, several Baangs. Only arcs whose episode ranges are verified ≤ 450 are included.
7. **Codex**, the reference section, styled as "bonus pages" after the episodes:
   - **Character file**: today's sheet (profile, Part 1/2 switch, fan stats), re-styled as a dossier.
   - **Relationships**: an SVG constellation of Baam's ties (Rachel, Khun, Rak, Endorsi, Anaak, Hwa Ryun, Wangnan, and others), limited to facts established in-range. Each node has one paraphrased line and an episode-range badge.
   - **Abilities and shinsu lab**: a sticky 3D window with the existing Baang/Myun/Soo sliders and Release, plus explainer panels for each term. Thorn and Green April each get a small 3D showcase.
   - **Positions**: an interactive "Position Test". Answer 4–5 playful questions, then see which position fits you, with Baam, Khun and Rak marked. Reuses the existing positions data.
   - **The Tower**: a vertical floor map. Scrolling it drives the camera up the procedural Tower and marks the floors Baam reaches within range (floor numbers verified).
8. **Credits footer**: keep the CC BY 4.0 model credit exactly, plus the fan-project disclaimer and font licenses.

**How the 3D and the scroll interact:** one persistent, fixed, full-viewport `<Canvas>` sits behind the strip. Each chapter declares a **shot**:

```
{ camera:{pos,target,fov}, mood, setPiece, shinsu:{baang,myun,soo}, fx:{ripples,particles,speedlines} }
```

A `ShotDirector` blends between the current and next shot using section progress. Opaque panels cover the canvas. While no window is on screen, rendering pauses, the same way the existing IntersectionObserver pause works.

---

## 3. Interactivity and immersion

- **Scroll-linked camera**, replacing `CameraRig`'s one-time sweep. `OrbitControls` is enabled only inside the shinsu lab and set-piece showcases.
- **Shinsu FX, reused:**
  - `ShinsuOrb`/`Baang` keep their behavior; shots drive their parameters.
  - `Shockwave`, `RisingShinsu` and `waveStrength` fire on SFX panels, so impacts flash bloom (`WaveBloom`).
  - Pointer head-tracking in `pose.ts` stays.
- **New procedural set pieces:**
  - door of light
  - floating "lighthouse" cubes (Khun's position)
  - abstract crimson shard swarm (Thorn)
  - emerald needle with ribbon trail (Green April)
  - night train silhouette with lit windows
  - floor rings on the Tower

  All are built from primitives and shaders. No external art.
- **DOM effects:** SFX pop, a very small panel shake on impacts, speed lines and halftone as CSS/SVG overlays. These are cheaper than post-processing on phones.
- **Interactive moments:**
  - hold to open the door
  - click/tap Release on the money panels
  - the shinsu lab sliders
  - the Position Test quiz
  - relationship nodes you can focus
  - the Tower climb
- **Audio (decided: CC0 recordings):** opt-in and muted by default. Short, looped **CC0** ambience recordings (water/sea, deep drone or wind, a soft hum for shinsu, a few impact transients for SFX panels), compressed to small Opus/OGG with an MP3 fallback only if needed, total budget about 1.5 MB, lazy-loaded only after the user turns audio on. Web Audio is used for mixing, looping, crossfades per mood, and a filter or gain on the hum that follows Soo. Each file's source URL, author and CC0 licence is recorded in `src/assets/audio/CREDITS.md` and in the footer. Artifact build: binaries are shipped like the model (base64 text in `public-artifact/` via `scripts/encode-model.mjs`, renamed as needed) or audio is disabled there with a note; decide in M6 and keep each file under the limits. One toggle in the HUD; the choice is remembered in `localStorage` (wrapped in try/catch).
- **HUD:** a thin top progress bar (reuses the `LoadLine` style) showing the chapter name, plus the episode-list drawer and the audio toggle.

---

## 4. Technical plan

**Architecture**
- `App.tsx` becomes: `<FixedStage>` (the lazy `Scene`) + `<Strip>` (chapters) + `<Hud>`.
- `src/lib/store.ts` gains:

  ```
  chapter, chapterProgress, shotFrom, shotTo, shotMix,
  mood, audioOn, windowsVisible
  ```

  The per-frame 3D code reads them via `getState()`, the existing pattern, so there are no React re-renders per frame.
- `era.ts` is generalized to `mood.ts`: N named palettes, the same `useEra`-style listener API, and blending between moods. `useEra` stays as a wrapper so `TowerWorld.tsx` keeps working while it migrates.
- `Scene.tsx` is split into modules:
  - `scene/Character.tsx` (`CharacterModel`, outline, orb, unchanged logic)
  - `scene/ShotDirector.tsx`
  - `scene/Lights.tsx`
  - `scene/Post.tsx`
  - `scene/setpieces/*.tsx`, lazy, so each mounts only near its chapter

**Libraries (pinned exactly)**
- Use the already-installed `gsap@3.15.1` with **ScrollTrigger** (bundled with it; all plugins are free) for scrubbed progress and pinning.
- No Lenis: native scroll is better for accessibility.
- New packages, font files only: `@fontsource/bangers`, `@fontsource-variable/shantell-sans`. Black Han Sans is a committed subset woff2 (as with the Noto subset).

**Content and data model:** `src/content/`
- `types.ts`
- `baam.json` (migrated profile, stats, positions, shinsu terms)
- `chapters.json`: each panel is one of `narration | bubble | sfx | window | interactive | gutter`
- `characters.json`
- `floors.json`
- `ledger.md`: the human-readable source list for every episode claim

`scripts/check-content.mjs` enforces `episodes` ≤ 450 and required fields. It runs before `build` and `build:artifact`.

**Phones and performance**
- One canvas; pause while no window is visible. Lazy set pieces. Existing `PerformanceMonitor` → low tier: DPR 1–1.25, `ShinsuWater` resolution 256, or a plain material on very low devices.
- Particle count is scaled by tier. No `MeshReflectorMaterial` on the low tier.
- Text-first: the full story reads with WebGL off. `StaticScene` is extended into per-shot SVG/CSS stills.
- Budget: main JS ≤ 280 KB; the 3D chunk grows by ≤ 150 KB.

**Accessibility**
- All text is real DOM, never in the canvas. Reading text ≥ 16px.
- Contrast is checked for every mood, especially lettering on paper.
- `prefers-reduced-motion`: no scrubbed camera (hard cuts with a crossfade), no shake, no SFX pop, auto-play effects off.
- Keyboard: skip links, a chapter list drawer (focus-trapped, Esc closes), focusable interactive panels (hold-to-open also works with Space/Enter), and existing slider labels.
- The canvas is `aria-hidden`, and each window has an sr-only description of its shot. Bubbles are `<figure>`s with the speaker in sr-only text.

**Artifact build (`npm run build:artifact`)**
- Keep the base64 model path (`.env.artifact`, `scripts/encode-model.mjs`, `public-artifact/`).
- Audio files are CC0 binaries: ship them base64-encoded like the model, or turn audio off in the artifact build (M6 decides).
- Fonts are emitted as normal assets, as today. Verify each file is under 16 MB.
- Add `check-content` to the script chain.
- Verify ScrollTrigger works inside the artifact iframe (window scroll).

---

## 5. Milestones (files)

**M0: Canon ledger and content model (no visual change)**
- New: `src/content/types.ts`, `src/content/*.json`, `src/content/ledger.md`, `scripts/check-content.mjs`
- Move `src/data/baam.json` → `src/content/baam.json`, adding episode refs. Remove or fix the flagged items.
- Update `package.json` scripts.
- **Gate: you verify the ledger checklist.**

**M1: Reader shell**
- Rewrite `src/App.tsx` (fixed stage, strip, HUD).
- New: `src/components/strip/{Strip,Chapter,Panel,Gutter,Bubble,Caption,Sfx,SceneWindow}.tsx`, `src/components/hud/{Hud,EpisodeList,ProgressLine}.tsx`, `src/lib/scroll.ts` (ScrollTrigger → store)
- Update `src/index.css` (mood tokens, lettering classes) and the fonts.

**M2: Shot system**
- New: `src/components/scene/ShotDirector.tsx`, `src/components/mood.ts`
- Split `Scene.tsx` into `scene/*`. `CameraRig` and the static `OrbitControls` are replaced.
- Update `era.ts` → wrapper. Update `TowerWorld.tsx` to use the mood hooks.

**M3: Story chapters**
- Write `chapters.json` content (Prologue → Part 1 → Last Test → Gap → Part 2, verified arcs only), with shots for each.

**M4: Set pieces and FX**
- New: `src/components/scene/setpieces/{Door,Lighthouses,ThornShards,GreenApril,Train,FloorRings}.tsx`, `src/components/strip/fx/{SpeedLines,Halftone,PageTear}.tsx`

**M5: Codex**
- Move `StatsPanel.tsx` → `codex/CharacterFile.tsx` (re-styled).
- New: `codex/{Relationships,ShinsuLab,PositionTest,TowerMap}.tsx`. `ShinsuLab` reuses `ShinsuControls.tsx`.

**M6: Audio, accessibility, performance, docs**
- New: `src/lib/audio.ts`, `src/components/hud/AudioToggle.tsx`
- Extend `SceneFallback.tsx` with stills.
- Update the README, the `index.html` meta, and `og.jpg` (an original render).

---

## Open questions
1. **Episode numbering**: does "450" mean Webtoon's global episode number (where, I believe, Season 2 ends around #417)? *Default: yes.*
2. **Season 3 (#418–450)**: should it be included? I can't place its early events confidently. *Default: stop at the end of Season 2. You'd add Season 3 beats yourself after checking them.*
3. **Lineage reveals and other major twists** within range: *Default: omit.*
4. **Dialogue**: *Default: original paraphrase only, no verbatim translation quotes.*
5. **Desktop layout**: *Default: centered strip over a full-bleed 3D stage, with the split layout dropped.*
6. **Spoiler veil** (tap to reveal) on in-range twists such as the Last Test, for newer readers? *Default: yes, optional.*
7. **Audio**: **decided: CC0 recordings** (see section 3).
8. **Heights and "Team Sweet & Sour"**: keep them after you verify, or drop them?

---

## Verification
- `npm run lint`, `npm run build` (includes `tsc -b`), `npm run build:artifact`; `check-content` passes. Confirm the build fails on purpose when a test entry uses `episodes: [451, 451]`.
- `npm run dev` at localhost:5173:
  - Scroll the full strip at desktop width and at a 390px phone width.
  - Check shot transitions, pausing when no window is visible, and the low-quality tier (CPU throttle in DevTools).
  - Turn on reduced-motion emulation: hard cuts, no shake.
  - Keyboard-only pass: TOC drawer, hold-to-open with Space, the sliders, the quiz.
  - WebGL disabled: the story is still complete with stills.
- Publish the artifact build and check that the model loads from base64, the fonts render, and ScrollTrigger runs in the iframe.
- Spoiler review: print `ledger.md` and the "VERIFY" list for your sign-off before M3 content ships.

---

## Execution (decided 2026-12-04)
- Each milestone runs in its **own T3 thread**, in its own git worktree and branch, with its own pull request. Same pattern as the OtakuVault phase threads.
- **Stacked branches:** M0 branches from `main`. Each later milestone branches from the previous milestone's branch, and its PR targets that branch. Nothing is merged into `main` without the user's say-so.
- A milestone is done when lint, `npm run build`, `npm run build:artifact` and the content check pass, the work is committed and pushed, and the PR is opened and linked. The thread then reports back to the coordinating thread ("Plan immersive webtoon-style overhaul"), which starts the next milestone.
- Open questions not yet answered use their defaults:
  - Q1, Q2: global Webtoon numbering; content stops at the end of Season 2.
  - Q3, Q4: no lineage reveals; dialogue is paraphrased only.
  - Q5: centred strip over a full-bleed stage.
  - Q6: optional spoiler veil.
  - Q8: drop the heights and the team name until they are verified.
- Anything uncertain goes into `src/content/ledger.md` under "VERIFY" and does not ship as fact.
- The plan is copied into the repo as `docs/overhaul/PLAN.md` in M0. Each milestone appends its status there.

---

## Status

### M0: Canon ledger and content model (branch `overhaul/m0-content-model`)
- Plan copied here as `docs/overhaul/PLAN.md`.
- Content moved from `src/data/baam.json` to `src/content/baam.json`; `src/data/` deleted. The app reads it through `src/content/index.ts` (typed by `src/content/types.ts`).
- Story-bearing entries (lede paragraphs, profile facts, abilities, positions, the position note, shinsu terms) are now objects carrying `episodes: [from, to] | null`, `verified`, and `season`.
- §0 audit applied: both heights and "Team Sweet & Sour" removed (Q8 default); the Green April ability softened to "An Ignition Weapon he fights with, alongside Thorn." The original wording is under VERIFY. The model credit block is unchanged.
- Empty but valid `chapters.json`, `characters.json` and `floors.json` stubs, with their shapes in `types.ts`.
- `src/content/ledger.md` lists every story claim on the page and the VERIFY checklist.
- `scripts/check-content.mjs` (`npm run check:content`) runs first in `build` and `build:artifact`. It fails on any episode over 450, a missing `episodes` field, `episodes: null` on a verified entry, or missing required fields. It was tested with a temporary `[451, 451]` entry, which made it fail.
- **Gate:** the user signs off the VERIFY checklist in `src/content/ledger.md` before M3 ships story content.

### M1: Reader shell (branch `overhaul/m1-reader-shell`, stacked on M0)
- `src/App.tsx` is now the reader: a fixed full-viewport stage (lazy `Scene`, model preload, WebGL check, error boundaries and `LoadLine` kept), a centered 720px strip (full-bleed on phones), and the HUD. A scrim with a strip-wide hole dims the stage beside the column.
- Strip primitives in `src/components/strip/`: `Strip`, `Chapter` (episode-style header, "Ch. 01" kicker, no episode numbers), `Panel` (maps each `chapters.json` panel kind), `Gutter`, `Bubble` (SVG body and tail; speech, shout, whisper, thought; speaker sr-only), `Caption`, `Sfx` (Black Han Sans hangul behind Bangers English; scale-pop on enter), `SceneWindow` (transparent cut-out; reports visibility).
- The built-in cover (a full-height window with the title) and codex (today's `StatsPanel` as the placeholder character file, then a shinsu-lab window holding `ShinsuControls`, then the credits) wrap the chapters from `chapters.json`.
- `chapters.json` has one demo chapter ("Demo: the panel kit") with generic placeholder text only, `verified: false`, `episodes: null`; M3 replaces it.
- HUD in `src/components/hud/`: progress line (strip progress plus the current chapter name), and the episode-list drawer (native modal `<dialog>`, Tab trapped, Esc and backdrop close it, picking a chapter focuses its heading). Skip link to the codex.
- `src/lib/scroll.ts`: ScrollTrigger feeds `chapter`, `chapterProgress`, `stripProgress` and `windowsVisible` into the store. GSAP loads as its own chunk after first render, which keeps main JS at ~249 KB (budget 280 KB). `Scene.tsx` now renders only while a window is visible, which replaces its IntersectionObserver. The camera is unchanged.
- `src/index.css`: mood tokens for all eight moods on `<html data-mood>` and on each chapter section (`data-era` still drives the character file), plus lettering classes. Fonts: `@fontsource/bangers@5.3.0` and `@fontsource-variable/shantell-sans@5.3.0` pinned exactly. Black Han Sans is a committed 3.5 KB subset (쿠 웅 파 앗 쏴 아) made with `subset-font`, because fontTools wasn't available; the glyph list and command are in the README.
- Deferred:
  - The stage ignores pointer input in the reader, so wheel and touch always scroll the page. That means no OrbitControls drag and no click-to-release on the canvas; the Release button still works. M2 re-enables controls inside the lab and showcases.
  - The `StatsPanel` meta labels are still 13px. M5 restyles the file.
  - DOM order is skip link, HUD, strip, so the HUD comes before the strip in the Tab order.
- Checked: lint, check-content, build and build:artifact pass. Playwright (headless Chromium, SwiftShader) at 1440×900 and 390×844 confirmed chapter and mood tracking, the render pause between windows, no horizontal overflow on the phone, the keyboard path (skip link, Episodes, drawer trap, Esc, chapter jump), and that reduced motion leaves the SFX static and visible.

### M2: Shot system (branch `overhaul/m2-shot-system`, stacked on M1)
- `Scene.tsx` is split into `src/components/scene/`:
  - `Scene.tsx` composes the parts and stays lazy-loaded from `App`.
  - `Character.tsx` holds `CharacterModel`, the outline, `ShinsuOrb`/`Baang` and `BackGlow`. The logic is unchanged and the StrictMode scale reset is kept.
  - `Lights.tsx`, `Post.tsx` and `ShotDirector.tsx`.
  - `CameraRig` and the static `OrbitControls` are gone.
- **Shots.** `src/lib/shots.ts` keeps one shot key per chapter (anchored near its top) and per scene window (anchored at its center). On scroll it writes `shotFrom`, `shotTo` and `shotMix` into the store; the mix uses a smoothstep with a hold around each key. `ShotDirector` reads them with `getState()` every frame and blends:
  - the camera's position, target and fov
  - the mood
  - the shinsu (Baang/Myun/Soo)
  - the FX levels: ripples and particles; speed lines are carried, unused until M4

  `setPiece` is carried through, unused until M4. Framing backs off on portrait and square screens, like the old `CameraRig` did. The cover keeps a 2.2 s intro ease-in. Damping smooths scroll steps, and the camera snaps after a render pause. Reduced motion: hard cut to the nearer shot, covered by a 0.35 s fade from the sky color.
- **Shot sources.**
  - `chapters.json`: a chapter-level `shot`, plus window `shot`s. The demo chapter has a close-up chapter shot and two windows (a side view, and a wide Tower view in `last-test`). Generic alt text only, no story facts.
  - `App.tsx`: cover and codex shots. The codex shots take `floor-2` / `viole` from the Part 1 / Part 2 switch.
  - `check-content` now validates shot shape and mood names.
- **Moods.** `src/components/mood.ts` defines 8 palettes:
  - fields: sky and fog, ambient, outline, Tower body/ledge/lines/glow/haze, window light, water, back glow, vignette, `night`
  - `MoodController` blends between any two moods
  - `useMood` registers listeners

  `era.ts` is now a wrapper (`useEra(t)` with `t = palette.night`, plus `EraController`, `mix` and `mixColor`). `TowerWorld.tsx`, `Character`, `Lights` and `Post` use `useMood`.
- **Interaction.** `SceneWindow` has an `interactive` flag, used only by the shinsu lab, with the logic in `strip/labInput.ts`:
  - drag turns the camera within the old OrbitControls limits; it's a custom orbit layered on the shot, so scroll blending never fights it
  - a click releases a wave
  - the head follows the pointer only while the pointer is over the lab or focus is inside it
  - with the window focused: arrow keys turn, +/− zoom, Space or Enter releases
  - a visible hint is shown
  - touch keeps `pan-y`, and the wheel always scrolls the page

  Everywhere else the stage takes no input.
- **Debug.** `?debug=shots` (dev builds only; not in the production bundle) shows the chapter, both shots with their moods, the mix, the visible windows and the FPS.
- **Kept:** the render pause while no window is visible, the `PerformanceMonitor` tiers, the DPR caps, the model credit, and M1's a11y behaviour. Main JS is 254 KB (budget 280 KB). The Scene chunk is 1.28 MB, about the same as before.
- **Checked:**
  - lint, check:content, build and build:artifact pass
  - Playwright at 1440×900 and 390×844: scroll-driven shots at 8 positions, the reduced-motion cut fade, the Part 1 → Part 2 switch (stage goes day → night), and the lab with mouse drag, click, keys, and the wheel still scrolling
  - FPS measured only with software GL (no GPU in this environment)
- **Deferred:**
  - real GPU FPS numbers (needs a machine with a GPU)
  - `speedlines` and `setPiece` drive nothing yet (M4)
  - the lab's touch orbit is horizontal-only by design

### M3: Story chapters (branch `overhaul/m3-story-chapters`, stacked on M2)
- **Content.** The demo chapter is gone. `chapters.json` now holds six chapters, all paraphrased dialogue (Q4), no lineage reveals (Q3), nothing past Season 2 (Q1, Q2):
  1. `prologue` (`cave`): the dark, Rachel's light, her leaving, the door. Episode-1 panels are `[1, 1]`, verified; Rachel's wish to see the stars stays unverified.
  2. `irregular` (`floor-2`): arrival in daylight, meeting Khun and Rak, learning shinsu.
  3. `tests` (`tests`): the Second Floor tests and the Position Test (Spear Bearer, Light Bearer, Wave Controller).
  4. `last-test` (`last-test`, `veiled`): the final test of Season 1, Rachel's betrayal; long gutters, tone over detail.
  5. `gap` (`viole`): black gutters and two captions that fade in.
  6. `viole` (`viole`, one `workshop` window): the new name, FUG Slayer Candidate, colder and stronger, distance from friends, then three money panels (Thorn, Green April, several Baangs).

  Every chapter has a chapter shot and 1–4 window shots (camera, mood, shinsu, FX; `setPiece` set to `door`, `lighthouses`, `thorn-shards`, `green-april` for M4). Only `episodes: [1, 1]` is claimed anywhere; everything else is `null`, `verified: false`.
- **Speakers.** `characters.json` has Baam, Rachel, Khun and Rak (name, one safe line, position), so bubbles get proper sr-only speaker names. M5 builds on it.
- **Cover.** The title letters itself in (CSS, off with reduced motion; the `h1` keeps one accessible name), and an episode list from `chapters.json` sits under it.
- **Hold to open the door** (`strip/HoldDoor.tsx`): hold the button 1.2 s (mouse, pen, touch), or hold Space/Enter while it has focus; letting go drains it. A click from assistive tech (no pointer press, `detail === 0`) opens it at once. Reduced motion: the fill steps in quarters and the open door doesn't pulse. On open it fires `releaseWave()` and sets `doorOpenAt` in the store for M4's door set piece. It never blocks reading.
- **Spoiler veil** (Q6, `strip/SpoilerVeil.tsx`): consecutive panels marked `spoiler` share one opaque card with a sticky message and two real buttons ("Show these panels", "Always show spoilers"). The panels underneath keep their height (so shots and pacing don't jump) and are `inert` plus `visibility: hidden` until revealed; revealing moves focus to them. The HUD has a "Show spoilers" switch (`aria-pressed`), remembered in `localStorage` with every access in try/catch. `check-content` only allows `spoiler` panels in a `veiled` chapter.
- **Episode list.** Entries come from `chapters.json` (titles and parts), grouped as Prologue / Part 1 · Season 1 / Between the parts / Part 2 · Season 2 / Bonus pages.
- **Content model and check.** New optional fields: `spoiler` on any panel, `enter: 'fade'` on narration, `size: 'tall'` on windows. `check-content` now also checks parts, interactive actions, gutter and window sizes, duplicate chapter ids, that every bubble's speaker is in `characters.json`, and that SFX hangul is inside the Black Han Sans subset (`SFX_HANGUL`; the subset itself is unchanged).
- **Pacing.** The Last Test widens its gutters (normal 120px, long 70vh) and cells; the Gap is black.
- **Ledger.** `ledger.md` has a row for every strip claim and speaker line, and five new VERIFY items (the Season 1 finale's staging and Rachel's motive wording, Rachel and the stars, the FUG wording, Rak's "turtles" and Khun's first impression, the Part 2 beats' order).
- **Kept:** the render pause, shot blending, the lab interaction, the model credit, pinned versions (no new dependencies). Main JS is 272 KB (budget 280 KB; the story content added about 17 KB).
- **Checked:** lint, check:content, build and build:artifact pass. Playwright (headless Chromium, SwiftShader) at 1440×900 and 390×844: every chapter, no horizontal overflow, no reading text under 16px in the strip; hold-to-open with the mouse (a short tap doesn't open it, a 1.5 s hold does), with Space held (an Enter tap doesn't, the page doesn't scroll), and with a synthetic assistive-tech click; the veil (inert, empty to the accessibility tree except its buttons; reveal moves focus; the HUD switch lifts it and survives a reload); reduced motion (no title drop, no fades, no SFX pop, the hold still works).
- **Deferred to M4:** the door, lighthouse, Thorn and Green April set pieces (declared in the shots, not drawn yet), the page tear for the Gap (a fade for now), and the SFX only appearing after the door opens.


### M4: Set pieces and FX (branch `overhaul/m4-setpieces-fx`, stacked on M3)
- **Set pieces** in `src/components/scene/setpieces/`. All are procedural (primitives, simple materials, canvas-drawn glow textures) and abstract; none copies an in-story design.
  - `Door`: a frame of light bars with two dark leaves on the shinsu sea, behind him. While the reader holds the prologue button the leaves strain open a crack (`doorHold`). Once `doorOpenAt` is set they swing open and light spills across the water.
  - `Lighthouses`: framed glass cubes with bright cores and faint beams in a loose ring (Position Test).
  - `ThornShards`: a swarm of crimson-black splinters that snaps into one line, holds, then scatters.
  - `GreenApril`: an emerald needle looping around him with a tapered ribbon trail. The trail samples the path in the past, so it doesn't depend on frame rate and also works as a still.
  - `Train`: a generic night train on the horizon with lit windows. No chapter names it yet.
  - `FloorRings`: glowing rings on chosen Tower floors with a pulsing current floor. `setpieces/floorRings.ts` holds the marks for M5's Tower map. The Tower layout moved to `src/components/tower.ts` so both can share it.
  - **Mounting.** `setpieces/index.tsx` mounts only the pieces named by the two shots being blended or the shot just before or after them (`nearbySetPieces` in `lib/shots.ts`). Each piece is its own lazy chunk of 2–4 KB, and leaving the area unmounts it. `ShotDirector` writes `setPieceLive` (0..1 per piece) from the shot mix, and pieces fade or scale with it.
  - **Mood and tier.** Every piece takes its colors from the mood palette (`useMood`). On the low tier they use fewer instances and unlit materials, with no beams, halo or door point light.
  - **Reduced motion.** Pieces hold a still pose. The door doesn't swing and its light fades up.
  - **Dev only:** `?setpiece=train,floor-rings` forces pieces on, and `?quality=low` forces the low tier.
- **Shot FX** in `src/components/strip/fx/`:
  - `SpeedLines`: radial SVG wedges.
  - `Halftone`: a CSS dot screen.
  - Impact windows (shots with `fx.speedlines`) get both, faded by `--impact`, which `fx/impact.ts` measures from the window's distance to the viewport middle. That rAF loop runs only while the window is on screen.
  - In 3D, `fxLive.speedlines` makes the rising particles stream faster.
  - SFX panels carry a light halftone. On first entry they pop, give a 0.38 s shake of about 3 px, and call `releaseWave()`.
  - `PageTear`: the Last Test's paper ends in a ragged SVG edge over black. Scrolling (ScrollTrigger scrub via `trackProgress`) moves the tear up the page while a torn strip falls away. A new `transition: "tear"` gutter at the end of `last-test` uses it. It replaces the Gap's caption fades, which are removed from the content.
  - **Reduced motion:** no pop, no shake, no wave from SFX, static speed lines, and a still torn edge.
- **Photosensitivity.** Waves are split into motion (shockwave, particles, Baangs thrown outward) and a separate flash (bloom swell and the orb's light spike, via `flashStrength`). Flashes are spaced at least 340 ms apart, so there are never more than 3 per second, and there are none with reduced motion. Checked by firing a wave every 40 ms for 1 s: 3 flashes. Nothing strobes full-screen.
- **M3 leftover fixed.** The door's KRRM (`"after": "door-open"` on the SFX panel) keeps its space but stays hidden until the door opens, then pops.
- **Content model and check.** New optional fields: `after: 'door-open'` on SFX panels and `transition: 'tear'` on gutters. `SET_PIECES` is now exported from `types.ts`. `check-content` validates `setPiece`, `after` and `transition`. No new story facts and no episode claims changed.
- **Sizes.** Main JS is 274.4 KB (budget 280; +2.7 KB). The Scene chunk is 1,284.3 KB (+1.5 KB over M3's 1,282.8 KB). Set-piece chunks add 15.8 KB in total, `PageTear` 1.4 KB and `common` 0.8 KB, so 3D growth is about 18 KB against the 150 KB budget. No new dependencies. The render pause with no window on screen is unchanged.
- **Checked.**
  - lint (0 warnings), check:content, build and build:artifact pass.
  - Playwright (headless Chromium, SwiftShader) at 1440×900 and 390×844:
    - the door shut, then opened by a mouse hold
    - KRRM hidden before the door opens and shown after
    - lighthouses, Thorn, Green April and the Baangs window
    - an SFX impact and the speed-line window
    - the tear at two scroll points
    - reduced motion (no shake or pop attributes, speed-line animation `none`, still tear, open door)
    - the low tier (`?quality=low`)
    - train and floor rings forced on
    - no horizontal overflow
- **Deferred.**
  - Real-GPU frame rates (SwiftShader only here).
  - `train` stays unreferenced until a chapter needs it (Season 2's train arc isn't in the strip).
  - `FloorRings` gets wired to the Tower map in M5.
  - The hold button still changes width when its label switches to "The door is open" (M3 behaviour).

### M5: Codex (branch `overhaul/m5-codex`, rebased onto `main` after M1–M4 merged)
- **Five bonus pages** after the story, each its own chapter with an episode-style header ("Bonus 1"–"Bonus 5"), a shot, and an entry in the episode list and the cover's contents. The skip link still lands on the first (`#codex-title`). `src/components/codex/Codex.tsx` holds the chapter shells in the main bundle; every page body is a lazy chunk fetched when the browser is idle after the first render.
  1. **Character file** (`codex/CharacterFile.tsx`, moved from `StatsPanel.tsx`): restyled as a dossier (folder tab, "fan file" stamp, offset accent shadow). Keeps the Part 1 / Part 2 switch, profile, positions, fan ratings (now titled "Strengths: fan ratings", with "out of 100 (fan rating)" for screen readers) and abilities. All reading text is 16–17px; only small uppercase labels stay at 14px, in colors of at least 4.5:1. The positions tablist gained arrow-key navigation.
  2. **Relationships** (`codex/Relationships.tsx`): an SVG constellation (lines and glow only, `aria-hidden`) with the names as real buttons in a `<ul>`: Baam in the middle, then Rachel, Khun, Rak, Endorsi, Anaak, Yuri and Hwa Ryun. Each button is described by its tie, one line, the season and an episode badge ("Ep. 1" or "Unverified"). Tab or arrow keys (Home/End) move between names; focusing, hovering or clicking shows the card and lights its lines; a yellow focus ring. "Read as a list" gives the same facts as plain text. Data: `characters.json` gains `tie` and `links`.
  3. **Shinsu lab** (`codex/ShinsuLab.tsx`): the interactive window (M2's lab input, `ShinsuControls`) is sticky while a stretch of page scrolls past. The Baang, Myun and Soo explainers take turns inside it and light their slider; all three stay in the DOM as an ordered list for screen readers. The lab's shot keys and visibility are measured on the unpinned stage around the sticky window, so the camera holds the lab framing for the whole pinned stretch and the canvas never pauses while it's on screen. Then two showcases, Thorn and Green April, reusing the M4 set pieces and the Part 2 ability lines.
  4. **Position Test** (`codex/PositionTest.tsx`, `content/quiz.json`): five original questions, one at a time as native radio groups. Focus moves to each question and to the result; a polite live region announces the result and the restart. Most picks wins and a tie goes to the later answer. The result shows the position's description, whose it is (Baam, Khun, Rak) and the picks per position. "Take it again" restarts. A lighthouses window sits above it.
  5. **The Tower** (`codex/TowerMap.tsx`, `content/floors.json`): a tall window with four stops (the way in, the Second Floor, higher floors, the top). Each stop is a shot key beside the procedural Tower at that stop's floor, so scrolling climbs the camera. `FloorRings` now draws a ring on every stop and lights the one belonging to the nearer blended shot (`floorRings.byShot`); its halo moves with it. Only the Second Floor has a number.
- **Content check.** `check-content` validates `tie` and `links` (links must name other characters, ids unique), floors (`id`, `floor` a whole number or `null`, `ring` 0–33 and rising, unique ids), and the new `quiz.json` (3–6 questions, at least 2 options each, every option's position exists in `baam.json`). Tested with a temporary `[451, 451]` floor, `ring: 40` and a misspelt position; all three failed.
- **M4 leftover fixed.** The hold-to-open button keeps one width: both labels share a grid cell and only the current one is visible (and read).
- **Also fixed.** The Noto Serif KR subset maps 방, 면 and 수 to empty glyphs, so the shinsu labels were blank everywhere. They now use the system Korean sans (`.ko-sys`) until the subset is regenerated.
- **Sizes.** Main JS 271.2 KB (budget 280; it was 274.4, and moving the character file and sliders into lazy chunks paid for the codex shells). Codex chunks: CharacterFile 5.5 KB, Relationships 3.2 KB, ShinsuLab 5.4 KB, PositionTest 6.0 KB, TowerMap 2.9 KB. Scene chunk 1,284.2 KB (unchanged); FloorRings 1.7 KB. No new dependencies.
- **Ledger.** A Codex section lists the new relationship lines, the Tower map's stops and what is deliberately left out. New VERIFY items: the four new relationship lines (Endorsi, Anaak, Yuri, Hwa Ryun) and which numbered floors Season 2 visits.
- **Checked.** lint, check:content, build and build:artifact pass. Playwright (headless Chromium, SwiftShader) at 1440×900 and 390×844 for every codex page in both palettes. No horizontal overflow, no codex text under 16px except the 14px uppercase labels and badges, and no console errors. Keyboard-only runs:
  - the skip link
  - Relationships: Tab, arrows, End, Tab to "Read as a list", Enter opens it
  - the lab: focus the window; arrows, + and Space don't scroll the page; Tab reaches Release and the sliders, and the arrow keys move Baang 1 → 3
  - the full Position Test with Space and arrows: Enter submits each step, focus lands on each question and on the result, the live region reads the result, and "Take it again" clears the answers and refocuses question 1

  Reduced motion: hard cuts, the lab notes and relationship highlights switch with no transition, and no entrance animation.
- **Deferred.**
  - Regenerate the Noto Serif KR subset with real 방 면 수 glyphs (`.ko-sys` is the stopgap). This environment has no Korean system font, so screenshots show tofu there; real devices fall back to their own Korean font.
  - The relationship map lists only characters with a confident one-liner; Wangnan and others wait for the ledger.
  - Real-GPU frame rates (SwiftShader only here).

