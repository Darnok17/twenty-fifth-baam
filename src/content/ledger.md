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
| "Covers Seasons 1 and 2" | `scope` → masthead (`codex/CharacterFile.tsx`) | S1–S2 | ends at the Season 2 finale (believed ~#417, unverified) | VERIFY (Q1: Season 2 must end ≤ 450) |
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

### Story strip (`src/content/chapters.json`, added in M3)

All dialogue in the strip is an original paraphrase written for this site; none of it is a quoted translation line. The table lists the story claims each chapter makes (narration, bubbles and window descriptions). Atmosphere-only lines ("Dark. No sky…", "Time passes…") are listed with the chapter they set up.

| Claim | Used in | Season / arc | Episodes | Status |
|---|---|---|---|---|
| Baam is alone in a dark cave until a light arrives; the light is Rachel, the first person he meets | `prologue` narration, first window | S1, opening | [1, 1] | OK |
| Rachel says she is passing through and going up the Tower (paraphrase) | `prologue` bubbles | S1, opening | [1, 1] | OK |
| Rachel wants to see the stars for herself (paraphrase) | `prologue` whisper bubble | S1, opening | unverified | VERIFY (which episode first states it) |
| She leaves to climb without him; he resolves to follow (his thought, paraphrase) | `prologue` narration, thought bubble | S1, opening | [1, 1] | OK |
| Nobody chose him; he found the door and opened it himself | `prologue` narration before the hold-to-open panel | S1, opening | [1, 1] | OK |
| A door of light on a dark sea, the Tower beyond (imagery, not a canon depiction) | `prologue` door window (`setPiece: door`) | S1, opening | [1, 1] | OK |
| People who enter that way are called Irregulars | `prologue` last narration | S1, opening | [1, 1] | OK |
| Others in the Tower were chosen/invited; he walked in; the Tower runs on tests | `irregular` narration | S1 | unverified | OK |
| On the Second Floor he falls in with Khun and Rak | `irregular` narration | S1, Second Floor | unverified | OK |
| Khun: a quick, cold strategist who trusts no one until he starts to trust Baam; sizes Baam up as useful (paraphrase) | `irregular` bubble and narration | S1 | unverified | OK |
| Rak: a towering spear fighter who calls people smaller than him "turtles" and wants the top (paraphrase) | `irregular` shout bubble and narration | S1 | unverified | OK |
| Baam asks the two to climb together (paraphrase) | `irregular` bubble | S1 | unverified | OK |
| Shinsu is the water-like force filling the Tower; Baam learns it faster than it can be explained | `irregular` narration, close-up window | S1 | unverified | OK |
| Tests come one after another and the number of Regulars shrinks | `tests` narration | S1, Second Floor | unverified | OK |
| Khun tells him to worry about passing; Baam answers that climbing alone would be pointless (paraphrase, tone only) | `tests` bubbles | S1 | unverified | OK |
| The Position Test gives every Regular a team role | `tests` narration | S1, Position Test | unverified | OK |
| Rak = Spear Bearer (front-line hitter), Khun = Light Bearer (sees the field, calls the plays), Baam = Wave Controller (shapes shinsu) | `tests` narration (same as the `positions` rows above) | S1, Position Test | unverified | OK |
| Floating cubes of light like lighthouses (imagery for Khun's position) | `tests` window (`setPiece: lighthouses`) | S1 | unverified | OK |
| Baam's drive: each test brings him closer to Rachel (thought, paraphrase) | `tests` thought bubble | S1 | unverified | OK |
| The final test of the Second Floor ends Part 1 | `last-test` header and narration | S1, finale | unverified | OK |
| Rachel betrays Baam there so she can keep climbing (paraphrase, veiled) | `last-test` whisper bubble (spoiler) | S1, finale | unverified | OK (motive wording: VERIFY) |
| The betrayal is a push from behind; he falls; she keeps climbing (veiled) | `last-test` narration and window (spoiler) | S1, finale | unverified | VERIFY (staging of the push and fall) |
| Time passes between the parts (no length stated) | `gap` narration | S1 → S2 | unverified | OK |
| He climbs again as Jyu Viole Grace and asks to be called Viole (paraphrase) | `viole` narration and bubble | S2, opening | unverified | OK |
| FUG Slayer Candidate; FUG is a secret organization at odds with the Tower's rulers | `viole` narration | S2, opening | unverified | VERIFY (FUG wording) |
| Colder, much stronger, keeps his friends at a distance so what follows him can't reach them | `viole` narration | S2 | unverified | OK (same as `eras.p2.lede[0]`) |
| Thorn: fragments of a legendary weapon he carries | `viole` narration and money-panel window (`setPiece: thorn-shards`) | S2 | unverified | OK |
| Green April: an Ignition Weapon he fights with, alongside Thorn | `viole` narration and money-panel window (`setPiece: green-april`) | S2 | unverified | OK (wording kept to the M0 softened line) |
| Several Baangs at once, each precise | `viole` narration and money-panel window | S2 | unverified | OK |

Not claims: SFX lettering (쿠웅 / KRRM, 파앗 / FWAP, 쏴아 / SHAAA), gutters, the hold-to-open panel's label, the spoiler veil's own text, and the window shots (camera, mood, set piece) beyond the imagery listed above.

### Speakers (`src/content/characters.json`, added in M3)

Bubbles name their speaker for screen readers only. M5 builds the relationship map on the same file.

| Claim | Used in | Season / arc | Episodes | Status |
|---|---|---|---|---|
| Baam: the boy from the cave who opened the Tower's door himself to follow Rachel; Wave Controller | `characters[baam]` | S1 | [1, 1] (position: unverified) | OK |
| Rachel: found Baam in the cave and left to climb the Tower | `characters[rachel]` | S1, opening | [1, 1] | OK |
| Khun: a sharp strategist Baam teams up with on the Second Floor; Light Bearer | `characters[khun]` | S1 | unverified | OK (family background deliberately left out) |
| Rak: a towering spear fighter Baam teams up with on the Second Floor; Spear Bearer | `characters[rak]` | S1 | unverified | OK |

### Codex (`src/components/codex/`, added in M5)

The codex reuses the profile, positions, shinsu terms and Part 2 abilities above as they are (no change in wording). New claims are listed here; every new entry is `episodes: null, verified: false` except where it only restates an episode 1 beat.

**Relationships** (`characters.json`, the `tie` label plus the one line shown on the map)

| Claim | Used in | Season / arc | Episodes | Status |
|---|---|---|---|---|
| Rachel is "the reason he climbs" | `characters[rachel].tie` | S1, opening | [1, 1] | OK (same beat as the prologue) |
| Khun and Rak are Baam's teammates; Khun and Rak are drawn linked to each other | `characters[khun/rak].tie`, `characters[khun].links` | S1, Second Floor | unverified | OK (same as the Team row above) |
| Endorsi: a proud, competitive Regular from the Second Floor who takes a liking to Baam | `characters[endorsi]` | S1 | unverified | VERIFY (new) |
| Anaak: a fierce fighter on the Second Floor who starts out at odds with Baam and comes round to him | `characters[anaak]` | S1 | unverified | VERIFY (new) |
| Yuri: a powerful Ranker he meets before the Second Floor, who takes his side and lends him a weapon | `characters[yuri]` | S1, opening arc | unverified | VERIFY (new) |
| Hwa Ryun: a Guide (someone who can read the way ahead) who travels with him in Part 2 | `characters[hwa-ryun]` | S2 | unverified | VERIFY (new) |

Deliberately left out of every relationship line: family names and titles (the princesses' title, Khun's family), Anaak's weapon, the name of the weapon Yuri lends him, Hwa Ryun's Season 1 role, and anyone else (Wangnan, Shibisu, Hatz, Lero-Ro and others) until their lines can be checked.

**The Tower map** (`floors.json`)

| Claim | Used in | Season / arc | Episodes | Status |
|---|---|---|---|---|
| The way in: the bottom of the Tower, where Baam opened the door himself (no floor number) | `floors[entrance]` | S1, opening | [1, 1] | OK |
| The Second Floor: where he teams up with Khun and Rak, takes the Position Test and comes to the last test that ends Part 1 | `floors[second-floor]` | S1 | unverified | OK (restates the Part 1 rows; the only numbered stop) |
| Higher floors: Part 2 picks him up years later, much further up (no floor numbers) | `floors[higher]` | S2 | unverified | VERIFY (which numbered floors Season 2 visits) |
| The top: where every climb points; nobody on the map gets there | `floors[top]` | S1, premise | unverified | OK (premise only) |

The `ring` on each stop is a floor of the procedural Tower picked for the camera, not a story floor number.

**Shinsu lab and Position Test**
- The lab's explainers show the `shinsu` terms above; its "Try it" lines describe the sliders, not the series.
- The Thorn and Green April showcases use the Part 2 ability lines above, unchanged. The 3D pieces are abstract stand-ins, and the page says so.
- The Position Test is a quiz written for this page (`quiz.json`), says so on the page, and makes no story claim. Its result names the five positions and marks Baam's, Khun's and Rak's (the Position Test rows above), and repeats "every Regular is given a position at the Position Test on the Second Floor" (same as `positionNote`).

### Not story claims
- `stats`: fan ratings out of 100, labelled "not canon" on the page. They carry no episode reference.
- `credit`: the CC BY 4.0 model credit, kept exactly as it was.
- `quiz.json`: the codex Position Test's questions and answers, written for this page. Each answer points at a position name; no story content.
- `ring` in `floors.json` and the node layout of the relationship map: presentation only.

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
- [ ] **Season 1 finale (M3).** Which global episode range is the last test of the Second Floor? Is "a hand at his back, then nothing under his feet" (Rachel pushes him and he falls) a fair, non-misleading summary? Is "the only way I get to keep climbing" a fair paraphrase of her motive at that point, without revealing anything later? These panels sit behind the spoiler veil.
- [ ] **Rachel and the stars (M3).** Is her wish to see the stars stated in episode 1, or a little later? The prologue bubble is marked unverified until then.
- [ ] **FUG wording (M3).** Is "a secret organization at odds with the Tower's rulers" accurate for what Season 2 establishes early, without leaning on later reveals?
- [ ] **Rak's "turtles" and Khun's first impression (M3).** Both are paraphrased character beats from the early Second Floor; confirm neither is attached to a later episode than Season 1.
- [ ] **Part 2 order (M3).** The strip shows the new name, FUG, the distance from friends, Thorn, Green April and several Baangs in that order. Confirm each is established in Season 2 (they were already in M0's Part 2 rows) and that none of them needs a later arc to be true.
- [ ] **Relationship lines (M5).** Confirm each new line in `characters.json` is accurate, in range and spoiler-free: Endorsi (takes a liking to Baam on the Second Floor), Anaak (starts out at odds with him, comes round), Yuri (meets him before the Second Floor, takes his side, lends him a weapon), Hwa Ryun (a Guide who travels with him in Part 2). Drop any that lean on later reveals.
- [ ] **Season 2 floors (M5).** Which numbered floors does Season 2 take place on? The Tower map shows only "Higher floors" without a number until this is checked.
- [ ] **Episode ranges for every row marked "unverified" above.** These include the Position Test, the start of the Second Floor, Jyu Viole Grace's first appearance, the FUG Slayer Candidate status, Thorn, Green April and mimicry. Fill in `episodes` and set `verified: true` in `baam.json` as each is checked. `npm run check:content` lists what's left.
