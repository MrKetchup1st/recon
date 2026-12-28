# RECON

[![Play RECON](https://img.shields.io/badge/PLAY-RECON-ffd24a?style=for-the-badge)](https://mrketchup1st.github.io/recon/)
[![License: MIT](https://img.shields.io/badge/license-MIT-58b43f?style=flat-square)](LICENSE)
[![Tests](https://github.com/MrKetchup1st/recon/actions/workflows/test.yml/badge.svg)](https://github.com/MrKetchup1st/recon/actions/workflows/test.yml)

**A bright, blocky roguelike of infiltration, intel, and timed actions.**

RECON is a free, single-player browser roguelike action game with a pixel-RPG look. Pick a class, a weapon, and a doctrine, then fight through three acts of turn-based combat against the filtered roster of the [Block Tales Enemy Index](https://block-tales.fandom.com/wiki/Enemy_Index) using the cardless action palette: Sword and Dynamite (Other), plus Ball or Wraith's Launcher, and Cipher's Defense Down in the Strategies slot.

It is a fan-made game inspired by the class / weapon structure of [RENPŌ on Roblox](https://www.roblox.com/games/128197406771552/RENP) and the enemies of Block Tales. Enemy names and HP values come from the Enemy Index; the sprites, attack patterns, terrain, action mechanics, UI and code are original to this project. The player uses a reference avatar supplied by the project owner. RECON is not affiliated with or endorsed by the creators of RENPŌ or Block Tales.

<p align="center">
  <img src="docs/screenshots/title.webp" alt="RECON title screen: a retro low-resolution pixel forest with round trees, a large cream RECON logo with a sword, the icon menu palette, an upright classic red-shirt blue-trousers Roblox-style Vanguard avatar facing Nooblet (2 HP), Banished Knight (12 HP) and Cruel King (30 HP), and a green checkered character HUD" width="100%">
</p>

<p align="center">
  <a href="https://mrketchup1st.github.io/recon/"><b>▶ Play RECON in your browser</b></a>
</p>

No download, no account, no server. The game is a static site: HTML, CSS, and vanilla JavaScript with no runtime dependencies. Progress saves to your browser's local storage.

## Screens

<p align="center">
  <img src="docs/screenshots/loadout.webp" alt="Build your operative: choose Vanguard, Ghost, Cipher or Wraith, a weapon and a doctrine" width="49%">
  <img src="docs/screenshots/combat.webp" alt="Turn-based action combat against Tree Golem and F'Ella on a pixel forest stage with the top-left Ball, Sword, Other and Strategies action categories" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/map.webp" alt="Choose your route across sectors on a bright pixel route board" width="49%">
  <img src="docs/screenshots/reward.webp" alt="An elite reward screen offering gear" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/shop.webp" alt="The Black Market, selling gear and healing for CRED" width="49%">
  <img src="docs/screenshots/rest.webp" alt="A safehouse offering heal or move-on choices" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/actions.webp" alt="A Sword action in progress against Ancient Knight: the operative has walked in with a sword and a large tap-in-the-green action command is showing under the player" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/boss.webp" alt="Act II boss fight against Cruel King, showing the BOSS tag, 30/30 HP, and the top-left action palette" width="100%">
</p>

## What's inside

- **4 classes** — Vanguard (Defense 1), Ghost (first hit each fight +2), Cipher (Defense Down in Strategies), and Wraith (Launcher replaces Ball). Vanguard and Ghost are available immediately; Cipher and Wraith are unlocked with INTEL earned across runs.
- **3 weapons and 3 doctrines** — each adds a permanent passive bonus, such as extra first-turn NRG, starting Strength, starting Block, or extra max HP.
- **Class kits and cardless actions** — every operative gets Sword and Dynamite (shown as **Other**) from the top-left palette. The first slot is Ball, or Wraith's Launcher; Cipher's Strategies slot holds Defense Down. There are no decks, hands, draw piles, card rewards, or card shops. See [Class kits](#class-kits).
- **115 Block Tales enemies** — 85 regular enemies, 13 elites and 17 bosses. Every enemy over 20 HP is a boss, and all 17 bosses have a second phase that changes their attack pattern and buffs them. Enemies over 51 HP are excluded. See [Enemy roster](#enemy-roster).
- **11 gear items** — passive run-long effects such as extra first-turn NRG, Thorns, a starting frag grenade, or a once-per-run Emergency Beacon.
- **7 events** — branching choices with CRED, healing, extra max HP and gear.
- **Three-act runs** — two route choices per sector, elite fights, safehouses, Black Markets, and a boss at the end of every act drawn from the act's boss pool.
- **Pixel-RPG presentation** — a low-resolution retro forest backdrop with dither-banded sky and rounded tree canopies, the classic upright noob avatar (yellow skin, red shirt, blue legs) shared by every operative, original side-view sprites for every enemy, a top-left category action palette, chunky checkered HUD panels, and pixel fonts throughout.
- **Action commands** — Ball is a one-second throw: its first hit lands for 1 damage, and a timed click bounces it back, catches it and rethrows it for 1 more; Sword walks in and asks you to tap when the marker enters the green area; Dynamite picks up, aims, and fills a 2-second spam-click bar; Wraith's Launcher shoulders a rocket launcher, locks a reticle and fires a rocket with splash at the nearest enemies on both sides; Cipher's Strategies button runs a Defense Down scan. Base damage is 1 for a plain Ball, 1 extra for a bounce, 1 or 2 for Sword, 1 / 2 / 3 for Dynamite at 25% / 75% / 100%, and 2 + 1/1 for the Launcher.
- **Enemy attacks** — hostiles walk toward their target with a stepping animation, stop in front, wait one second, then their hits land with damage numbers and HP / Block changes.
- **Idle animations** — operatives and enemies sway, breathe, hover, pant and settle while they wait; each enemy archetype has its own idle motion.
- **Meta progression** — INTEL is banked at the end of a run (win or lose) and spent to unlock classes. Unlocks persist locally.
- **Auto-save** — the current run, gear, credits, and unlocks are saved after each action, so you can close the tab and continue later.

## Enemy roster

The roster is built from the 121 enemy entries listed in the [Block Tales Enemy Index](https://block-tales.fandom.com/wiki/Enemy_Index). Keeping every entry at 51 HP or below leaves **115 enemies**: 85 regular enemies, 13 elites and 17 bosses. Enemy names and HP are taken from the wiki; sprites and move patterns are original RECON interpretations designed for the cardless actions.

- **17 bosses** — every included enemy with more than 20 HP. Each act draws one boss from its own pool, and every boss has a second phase. `Cruel King` is the Act II boss shown in the screenshot above.
- **13 elites** — these are the official Block Tales bosses at or below 20 HP, kept in the existing elite rooms rather than being demoted to regular enemies: Spiky Killbot (2), Blue Noob (6), Red Noob (7), Supreme Ant (10), Banished Knight (12), Purple Noob (14), Sentient Statue (14), The Left Hand (15), The Right Hand (15), Temple Guardian (15), Green Noob (16), Turkey (20) and Komodo Dragon (20). The hands are indexed separately from the 15 HP Temple Guardian head.
- **85 regular enemies** — every other included entry, distributed through the normal encounter tables.

Boss pools:

| Act | Boss pool (HP) |
| --- | --- |
| I — The Perimeter | Robur (25), Slasher (30), Azuri (30), Bigfoot (30), The Great Flocci (30), Noobador (30) |
| II — The Interior | Cruel King (30), Greed (34), Reginald (40), Griefer (40), Solitude (40), Captain Trotter (40) |
| III — The Core | Bubonic Plant (40), Toothy Deer (40), Fear (50), Blackrock King (50), Hatred (50) |

Ignored because they are over 51 HP: Mutant (100), Supreme Mosquito (60), The Ancients (60), Frostmaw (80), Finn McCool (100) and Opticus the Magnificent (600). Entries that are not among the Enemy Index's 121 entries — for example Devious Dude, Shedletsky, Tutorial Terry, Test Dummy and Call allies — are not part of this roster.

Enemy HP is exact and is no longer multiplied by an act scalar. All 115 enemies and all 17 bosses appear in the encounter tables; the old RECON enemy IDs were removed. Some normal encounters now field three enemies, so the Launcher can hit a target with a living enemy on either side.

## Class kits

The original Bulwark/Predator/Scan/Siphon passives were replaced by these class abilities. Weapons, doctrines and gear still add their own bonuses.

| Class | HP | Class ability |
| --- | --- | --- |
| **Vanguard** | 80 | **Bulwark — Defense 1.** Every enemy attack hit deals 1 less damage (minimum 0). Defense applies to attack hits, not Burn/Toxin ticks. |
| **Ghost** | 72 | **Predator — first hit +2.** The first damaging hit of each fight deals +2 damage. It applies once per fight, not each turn or to every hit of a multi-hit action. |
| **Cipher** | 58 | **Defense Down.** Cipher's **Strategies** button spends 1 NRG to apply Defense Down to all living enemies for 2 turns. Each hit against an affected enemy deals +1 damage. The status drops by 1 at the end of that enemy's turn. |
| **Wraith** | 64 | **Launcher.** The Ball action is replaced by the Launcher (1 NRG). It deals 2 damage to the chosen target and 1 splash damage to the nearest living enemy on each side. The rocket fires immediately rather than using a click-timing command. |

All four abilities are implemented in the pure engine and covered by tests. The Strategies slot stays empty on Vanguard, Ghost and Wraith.

<p align="center">
  <img src="docs/screenshots/launcher.webp" alt="Wraith aiming a shoulder-mounted rocket launcher at Mummy, with F'Ella and Skeleton as the two flanking splash targets" width="49%">
  <img src="docs/screenshots/cipher.webp" alt="Cipher's Strategies ability has applied Defense Down to F'Ella, Mummy and Skeleton" width="49%">
</p>

## How a run works

1. **Build your loadout.** Class sets HP and a unique class ability. Weapon and doctrine add permanent combat-start bonuses. Every operative can use Sword and Dynamite; Wraith replaces Ball with the Launcher, and Cipher adds Defense Down to Strategies.
2. **Choose a route.** Each act is seven sectors of two routes plus a boss. Elite rooms are dangerous but guarantee a gear choice. Safehouses heal or let you move on. Black Markets sell gear and healing.
3. **Fight with timed actions.** Each turn you get 3 NRG. Sword, Dynamite, Ball/Launcher and Defense Down each cost 1 NRG. With more than one enemy alive, targeted actions ask you to click a target, while Cipher's Strategies button applies to all enemies. **End Turn** with the button or `E`.
4. **Get stronger.** Elite and boss fights offer gear choices; Black Markets and events provide more gear, CRED, healing, or max HP. There are no cards and no deckbuilding.
5. **Kill the boss and descend.** Bosses offer gear and INTEL. Clearing an act restores 20% of max HP and grants +5 INTEL. Survive all three acts to complete the run.

### Combat details

- **Ball:** deals 1 base damage on its first hit after a 1-second flight. Click during that flight to bounce it back, catch it, and throw it again for an extra 1 base damage after the rethrow. Vanguard, Ghost and Cipher use Ball; Wraith replaces it with the Launcher.
- **Launcher (Wraith):** shoulders the launcher, locks a reticle on the chosen target, then fires a rocket. The target takes 2 base damage; the nearest living enemy on each side takes 1 splash damage. Strength, Weak, Vulnerable, Defense Down and each target's Block apply to the hits.
- **Sword:** the operative walks in with a sword, then a bar appears under them. Tap or click while the marker is in the green area for 2 base damage; otherwise the Sword deals 1. If you do not tap before the bar finishes, it resolves as a miss.
- **Other (Dynamite):** the operative picks up a dynamite stick and aims. Spam left click for 2 seconds. Each click adds 10% to the bar. Reaching 25% deals 1 base damage, 75% deals 2, and 100% deals 3; filling less than 25% fizzles. The bar and timer are shown under the player.
- **Strategies:** empty for Vanguard, Ghost and Wraith. For Cipher it is an active 1-NRG Defense Down ability: every living enemy gets 2 turns of Defense Down, which adds +1 damage to every attack hit and drops by 1 at the end of that enemy's turn.
- **Defense:** Vanguard has 1 Defense, reducing each enemy attack hit by 1. It does not reduce Burn or Toxin ticks. **Defense Down** is the opposite effect for enemies: +1 damage per attack hit while active.
- **NRG:** each action costs 1 NRG. NRG refills to 3 at the start of each turn; unused NRG is lost. Weapons, doctrines and gear can grant extra first-turn NRG.
- **Strength** adds damage per action hit. **Dexterity** adds Block. **Weak** reduces attack damage; **Frail** reduces Block gained; **Vulnerable** increases damage taken; **Defense Down** adds +1 per hit. Base action damage is modified by these statuses.
- **Burn** and **Toxin** ignore Block. Burn ticks at the end of the afflicted unit's turn; Toxin ticks at the start of its turn.
- **Thorns** deals damage back when you take attack damage that gets through Block.
- Enemy HP is used exactly from the Enemy Index; it is not multiplied by an act scalar. Enemy attack and Block values come from each hostile's move pattern.
- Enemy intent is always visible in a speech bubble above each hostile. Hover or tap statuses, intents, and gear for full descriptions.
- When an enemy attacks, it walks in front of its target with a stepping animation, stops, waits one second, and then the hit lands. Player hits use the same floating damage numbers and HP / Block changes.
- Full rules, status explanations, and tips are in the in-game **Field Manual**.

### Controls

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Start, continue or begin a new run | Title-screen **Play** / **New** tiles | — |
| Choose an action | Click **Ball** or **Launcher**, **Sword**, or **Other** in the top-left palette | — |
| Cipher's Defense Down | Click **Strategies** in the top-left palette | — |
| Ball action command | Click while the ball is in flight to bounce it back for a second hit | — |
| Launcher | Click **Launcher**, then choose a target; the rocket fires automatically | — |
| Sword action command | Tap/click when the marker is in the green area | — |
| Dynamite action command | Spam left click while the bar is active | — |
| Choose a target | Click an enemy after selecting a targeted action (when more than one enemy is alive) | — |
| End turn | Click **End Turn** | `E` |
| Cancel targeting / close dialog | — | `Esc` |
| Open the run menu / gear / field manual | Top-right menu button, then **View Gear** or **Field Manual** | — |
| Open the combat log | Pulse button in the top-right while in combat | — |

The title screen's top-left palette is its main menu. On mobile, the route map and panels scroll vertically; the action palette stays at the top-left and the run menu stays in the top-right. Sound effects are synthesized with the Web Audio API and can be muted from the Sound tile (title) or the top-right speaker button (in-run).

## Save data

RECON stores everything in a single `localStorage` entry (`recon.save.v1`): the active run, INTEL bank, unlocked classes, loadout selection, gear, and the sound setting. It sends nothing to a server. Clearing site data resets your progress. Card-era runs from the previous version are ignored; saved meta progression and settings are kept.

## Local development

No install step or build step is required; there are no runtime or test dependencies.

```bash
# serve the game at http://127.0.0.1:5173/
npm start

# equivalent, if you prefer Python
python -m http.server 5173
```

Opening `index.html` directly also works, though a local server is recommended so browser storage behaves consistently.

### Tests

```bash
# Engine test suite (75 tests)
node tests/run-tests.js

# Heuristic bot smoke run: 100 full runs through all classes/weapons/doctrines
node tests/sim.js 100
```

The engine tests cover map generation constraints, deterministic seeds, the 115-enemy roster and its HP/boss filter, every enemy move and boss phase, boss pools, class action palettes and restrictions, Vanguard Defense, Ghost's first-hit bonus, Cipher's Defense Down, Wraith's Launcher and splash geometry, staged Ball first-hit/bounce resolution, action outcomes and damage rules, NRG and targeting, status timing, weapon/doctrine/gear passives, gear rewards, the shop, safehouses, events, act transitions, win/loss endings, meta progression, sprite generation, and the attack events used by the combat animation layer.

The simulation bot plays complete runs using only the cardless actions and assumes perfect action-command execution. Because the Block Tales HP values are much lower than the old RECON enemy roster, the perfect-command bot currently wins nearly every run with zero crashes; it is maintained as a crash/smoke check rather than a balance benchmark. A human player still has to time the commands and manage Block and gear.

A GitHub Actions workflow runs both checks on every push and pull request.

### Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | Static shell; loads the game scripts, theme, and bundled fonts. |
| `js/util.js` | Deterministic seeded RNG and shared helpers. |
| `js/actions.js` | Action definitions (Ball, Launcher, Sword, Dynamite, Defense Down) and class-specific palette slots. |
| `js/enemies.js` | The filtered Block Tales enemy roster (names/HP), original move patterns, boss phases, pools, and encounter tables. |
| `js/content.js` | Classes, weapons, doctrines, gear, events, acts, and UI metadata. |
| `js/engine.js` | Pure game engine: run creation, maps, combat, timed action resolution, rewards, shop, events, meta. |
| `js/sprites.js` | Original blocky side-view enemy sprites generated as inline SVG, plus the shared inline-SVG frame for the reference player avatar. |
| `js/audio.js` | Procedural Web Audio sound effects (no audio files). |
| `js/ui.js` | Rendering, input handling, action animations and command bars, modals, feedback, and save/continue flow. |
| `js/main.js` | Boot. |
| `css/style.css` | Base page structure and component layout. |
| `css/pixel.css` | Pixel-adventure theme: bright forest chrome, action palette, command bars, character HUD, stage, sprites, and responsive rules. |
| `assets/player-noob.png` | Cropped, transparent-background reference noob avatar used for every operative. |
| `assets/retro-forest.png` | Original 360×225 retro pixel forest backdrop with round trees; the CSS upscales it with crisp pixels and adds subtle scanlines. |
| `assets/fonts/` | Bundled Press Start 2P and Pixelify Sans fonts plus their OFL licenses. |
| `tests/` | Node test suite and run simulator. |
| `tools/serve.js` | Tiny zero-dependency local static server. |
| `docs/screenshots/` | Images used in this README. |

## Inspiration, originality, and credits

- **Inspiration:** RECON is inspired by RENPŌ's structure — choosing a class, a weapon, and a doctrine; using NRG; building DEF; and fighting through roguelike acts. Its enemy roster draws on the [Block Tales Enemy Index](https://block-tales.fandom.com/wiki/Enemy_Index). This is a fan-made project and is **not affiliated with, endorsed by, or connected to** Igblu Studio, Roblox, or the creators of Block Tales.
- **Enemy data:** Enemy names and HP values are sourced from the Block Tales Enemy Index; the page lists 121 entries, from which this project keeps the 115 at 51 HP or below. Entries above 51 HP are omitted. The filtered names/HP and the index-source labels used for matching are recorded in `js/enemies.js`.
- **Visual direction:** The bright, blocky pixel-RPG look and the classic noob player avatar draw on classic Roblox adventures such as Block Tales. The top-left category palette is based on a layout reference supplied by the project owner and redrawn with original icons. No official Block Tales images, sprites, logos, textures, fonts, or audio are included; all enemy sprites and move patterns are original RECON interpretations.
- **Original content:** All action mechanics, gear, events, UI, icons, enemy and boss sprites, move patterns, terrain, sound effects, and code in this repository are original to this project, apart from the enemy names/HP noted above and the player avatar (based on a reference image supplied by the project owner).
- **Fonts:** [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) and [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) are bundled under the [SIL Open Font License 1.1](assets/fonts/OFL-PressStart2P.txt). The license files are [OFL-PressStart2P.txt](assets/fonts/OFL-PressStart2P.txt) and [OFL-PixelifySans.txt](assets/fonts/OFL-PixelifySans.txt).
- **Engine/art:** The interface uses CSS and inline SVG. Enemy sprites are generated by `js/sprites.js`; the player avatar is a cropped reference image in `assets/player-noob.png`; the forest backdrop is an original low-resolution pixel illustration in `assets/retro-forest.png`. Sound effects are generated procedurally at runtime.

## License

Code and original content are released under the [MIT License](LICENSE). The bundled fonts remain under the SIL Open Font License 1.1.
