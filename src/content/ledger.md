# Canon ledger

Every story claim the site makes, where it's used, and how well it's pinned down.

**Rules** (enforced by `npm run check:content`, which runs before every build):
- Nothing past **episode 450** of the Tower of God webtoon, using Webtoon's global episode numbering. Content scope is **Season 1 and Season 2 only**.
- No parentage or lineage reveals, nothing from Season 3, and nothing whose episode can't be placed with confidence.
- Dialogue is original paraphrase only, never a quoted translation line.
- Every story-bearing JSON entry has `episodes: [from, to] | null`, `verified` and `season`. Episode numbers are never guessed: a range nobody has checked is `null` (or marked `verified: false`).

**Columns**
- **Episodes** is the global Webtoon range, or "unverified" when no one has checked it against the source yet.
- **Status** is about the claim itself. **OK** means the wording is confidently accurate and the claim sits inside its season. **VERIFY** means the user needs to check it before it ships as fact. A claim can be OK while its episode range is still unverified; pinning the ranges down is the first VERIFY item.

All paths are in `src/content/baam.json` unless noted.

## Claims on the page

### Masthead and meta

| Claim | Used in | Season / arc | Episodes | Status |
|---|---|---|---|---|
| "Covers Seasons 1 and 2" | `scope` → masthead (`StatsPanel.tsx`) | S1–S2 | ends at the Season 2 finale (believed ~#417, unverified) | VERIFY (Q1: Season 2 must end ≤ 450) |
| "Content stays within Seasons 1–2" | README credits | S1–S2 | as above | VERIFY (same as above) |
| Page description and og copy: "the Irregular who opened the door of the Tower himself" | `index.html` meta | S1, opening | [1, 1] | OK |

### Part 1 (Season 1): "The Irregular"

| Claim | Used in | Season / arc | Episodes | Status |
|---|---|---|---|---|
| Baam grew up alone in a dark cave until Rachel found him; she left to climb the Tower, and he opened its door himself and followed; people who enter that way are called Irregulars | `eras.p1.lede[0]` | S1, opening | [1, 1] | OK |
| On the Second Floor he is quiet, trusting and new to everything, and he picks up shinsu faster than the instructors can explain it | `eras.p1.lede[1]` | S1, Second Floor | unverified | OK |
| Status: Irregular | `eras.p1.profile` | S1, opening | [1, 1] | OK |
| Rank: Regular | `eras.p1.profile` | S1 | unverified | OK |
| Position: Wave Controller | `eras.p1.profile` | S1, Position Test | unverified | OK |
| Floor: Second Floor | `eras.p1.profile` | S1 | unverified | OK |
| Team: Khun and Rak | `eras.p1.profile` | S1 | unverified | OK |
| Shinsu control: raw talent that keeps surprising the Rankers watching him | `eras.p1.abilities` | S1 | unverified | OK |
| Quick study: learns in days what other Regulars take months to get | `eras.p1.abilities` | S1 | unverified | OK |
| Positions: Fisherman, Spear Bearer, Light Bearer, Scout, Wave Controller, and what each one does | `positions` → Positions tabs | S1, Position Test | unverified | OK |
| Rak is a Spear Bearer; Khun is a Light Bearer; Baam is a Wave Controller | `positions[].teammate` / `held` | S1, Position Test | unverified | OK |
| Positions are assigned at the Position Test on the Second Floor | `positionNote` | S1, Position Test | unverified | OK |

### Part 2 (Season 2): "Jyu Viole Grace"

| Claim | Used in | Season / arc | Episodes | Status |
|---|---|---|---|---|
| Years later he resurfaces as Jyu Viole Grace, a Slayer Candidate for FUG; colder, far stronger, keeps old friends at a distance to protect them | `eras.p2.lede[0]` | S2, opening | unverified | OK |
| His shinsu control is in another league; he fights with Thorn and the Ignition Weapon Green April | `eras.p2.lede[1]` | S2 | unverified | OK |
| Alias: Jyu Viole Grace | `eras.p2.profile` | S2 | unverified | OK |
| Affiliation: FUG, Slayer Candidate | `eras.p2.profile` | S2 | unverified | OK |
| Position: Wave Controller | `eras.p2.profile` | S2 | unverified | OK |
| Ignition weapon: Green April | `eras.p2.profile` | S2 | unverified | OK |
| Shinsu control: fine, precise control, with several Baangs at once | `eras.p2.abilities` | S2 | unverified | OK |
| Mimicry: copies a technique after seeing it once or twice | `eras.p2.abilities` | S2 | unverified | OK |
| Thorn: carries fragments of the legendary weapon Thorn | `eras.p2.abilities` | S2 | unverified | OK |
| Green April: "An Ignition Weapon he fights with, alongside Thorn." (softened in M0) | `eras.p2.abilities` | S2 | unverified | OK |

### Shinsu terms (sliders and README)

| Claim | Used in | Season / arc | Episodes | Status |
|---|---|---|---|---|
| Baang (방) = how many separate units of shinsu are held | `shinsu.baang` → `ShinsuControls.tsx`, README | S2 per the plan's audit | unverified | OK (season: VERIFY, see below) |
| Myun (면) = how large each unit is | `shinsu.myun` | as above | unverified | OK (season: VERIFY) |
| Soo (수) = how dense the shinsu inside is | `shinsu.soo` | as above | unverified | OK (season: VERIFY) |

### Not story claims
- `stats`: fan ratings out of 100, labelled "not canon" on the page. They carry no episode reference.
- `credit`: the CC BY 4.0 model credit, kept exactly as it was.
- `chapters.json`, `characters.json`, `floors.json`: empty in M0. M3 and M5 fill them, and each entry carries its own range.

## Removed in M0 (Q8 default: drop until verified)

| Claim | Was in | Why removed |
|---|---|---|
| Height: 168 cm (Part 1) | `eras.p1.profile` | Looks like a fan-wiki figure; no in-range source known |
| Height: 180 cm (Part 2) | `eras.p2.profile` | Same reason |
| Team: "Team Sweet & Sour" (Part 2) | `eras.p2.profile` | Unclear where and when the name is used, and who is on the roster |
| Green April: "A needle-shaped Ignition Weapon that bonded with him." | `eras.p2.abilities` | "Needle-shaped" and "bonded with him" not confirmed; softened wording kept instead |

## Excluded by default
Baam's parentage and family names, other lineage reveals, anything from Season 3, the Hell Train's later stations and its finale, and any fight whose arc boundary can't be placed with confidence.

## VERIFY checklist (for the user)

- [ ] **Season 2 end episode.** What global Webtoon number is the last Season 2 episode? It is believed to be around #417. It must be ≤ 450 for "Covers Seasons 1 and 2" to stand (Q1, Q2).
- [ ] **Season 1 boundary.** Which global numbers do the last Season 1 episode and the first Season 2 episode have? Every Part 1 / Part 2 range depends on this.
- [ ] **Heights.** Do 168 cm (Season 1) and 180 cm (Season 2) come from an in-range official source? If so, give the episode or source and they can come back; otherwise they stay removed.
- [ ] **"Team Sweet & Sour".** Where and when is that name used, who is on the roster, and is it within ≤ 450? Until then Part 2 shows no team.
- [ ] **Green April wording.** Is Green April needle-shaped, and is "bonded with him" accurate (and not a spoiler)? Which episode introduces it? The page currently says only "An Ignition Weapon he fights with, alongside Thorn."
- [ ] **Shinsu terms' season.** Are Baang, Myun and Soo first explained in Season 1 or Season 2, and in which episode? They are recorded as Season 2, following the plan's audit.
- [ ] **Episode 1 claims.** Confirm that the cave, Rachel, the opened door and the term "Irregular" are all in #1 (recorded as `[1, 1]`, verified).
- [ ] **Episode ranges for every row marked "unverified" above.** These include the Position Test, the start of the Second Floor, Jyu Viole Grace's first appearance, the FUG Slayer Candidate status, Thorn, Green April and mimicry. Fill in `episodes` and set `verified: true` in `baam.json` as each is checked. `npm run check:content` lists what's left.
