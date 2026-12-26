# RECON

[![Play RECON](https://img.shields.io/badge/PLAY-RECON-ffd24a?style=for-the-badge)](https://mrketchup1st.github.io/recon/)
[![License: MIT](https://img.shields.io/badge/license-MIT-58b43f?style=flat-square)](LICENSE)
[![Tests](https://github.com/MrKetchup1st/recon/actions/workflows/test.yml/badge.svg)](https://github.com/MrKetchup1st/recon/actions/workflows/test.yml)

**A bright, blocky roguelike of infiltration, intel, and timed actions.**

RECON is a free, single-player browser roguelike action game with a pixel-RPG look. Pick a class, a weapon, and a doctrine, then fight through three acts of turn-based combat against the security forces of a hostile spire using three cardless, timing-based actions: Ball, Sword and Dynamite.

It is an original game inspired by the class / weapon structure of [RENPŌ on Roblox](https://www.roblox.com/games/128197406771552/RENP). Its pixel-adventure presentation draws on classic blocky Roblox RPGs. The player uses a reference avatar supplied by the project owner; enemies, terrain, UI, names, and code are original to RECON.

<p align="center">
  <img src="docs/screenshots/title.webp" alt="RECON title screen: a retro low-resolution pixel forest with round trees, a large cream RECON logo with a sword, the icon menu palette, an upright classic red-shirt blue-trousers Roblox-style Vanguard avatar facing three side-profile enemies, and a green checkered character HUD" width="100%">
</p>

<p align="center">
  <a href="https://mrketchup1st.github.io/recon/"><b>▶ Play RECON in your browser</b></a>
</p>

No download, no account, no server. The game is a static site: HTML, CSS, and vanilla JavaScript with no runtime dependencies. Progress saves to your browser's local storage.

## Screens

<p align="center">
  <img src="docs/screenshots/loadout.webp" alt="Build your operative: choose Vanguard, Ghost, Cipher or Wraith, a weapon and a doctrine" width="49%">
  <img src="docs/screenshots/combat.webp" alt="Turn-based action combat on a pixel forest stage with the top-left Ball, Sword, Other and Strategies action categories" width="49%">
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
  <img src="docs/screenshots/actions.webp" alt="A Sword action in progress: the operative has walked in with a sword and a large hold-and-release green-bar action command is showing under the player" width="100%">
</p>

## What's inside

- **4 classes** — Vanguard, Ghost, Cipher, and Wraith. Vanguard and Ghost are available immediately; Cipher and Wraith are unlocked with INTEL earned across runs.
- **3 weapons and 3 doctrines** — each adds a permanent passive bonus, such as extra first-turn NRG, starting Strength, starting Block, or extra max HP.
- **Three cardless actions** — Ball, Sword and Dynamite (shown as **Other**) are always available in combat from the top-left action palette. There are no decks, hands, draw piles, card rewards, or card shops. **Strategies** is present but empty for now.
- **22 enemies** — 13 standard hostiles, 6 elites, and 3 act bosses. All three bosses have a second phase that changes their attack pattern and buffs them.
- **11 gear items** — passive run-long effects such as extra first-turn NRG, Thorns, a starting frag grenade, or a once-per-run Emergency Beacon.
- **7 events** — branching choices with CRED, healing, extra max HP and gear.
- **Three-act runs** — two route choices per sector, elite fights, safehouses, Black Markets, and a boss at the end of every act.
- **Pixel-RPG presentation** — a low-resolution retro forest backdrop with dither-banded sky and rounded tree canopies, the classic upright noob avatar (yellow skin, red shirt, blue legs) shared by every operative, original side-view sprites for every enemy, a top-left category action palette, chunky checkered HUD panels, and pixel fonts throughout.
- **Action commands** — Ball is a one-second throw with a timed bounce and catch-and-rethrow animation; Sword walks in and asks you to hold left click, then release in the green area; Dynamite picks up, aims, and fills a 2-second spam-click bar. Base damage is 1 for a plain Ball, 1 extra for a bounce, 1 or 2 for Sword, and 1 / 2 / 3 for Dynamite at 25% / 75% / 100%.
- **Enemy attacks** — hostiles walk toward their target with a stepping animation, stop in front, wait one second, then their hits land with damage numbers and HP / Block changes.
- **Idle animations** — operatives and enemies sway, breathe, hover, pant and settle while they wait; each enemy archetype has its own idle motion.
- **Meta progression** — INTEL is banked at the end of a run (win or lose) and spent to unlock classes. Unlocks persist locally.
- **Auto-save** — the current run, gear, credits, and unlocks are saved after each action, so you can close the tab and continue later.

## How a run works

1. **Build your loadout.** Class sets HP and a passive. Weapon and doctrine add permanent combat-start bonuses. Every operative deploys with the same three timed actions.
2. **Choose a route.** Each act is seven sectors of two routes plus a boss. Elite rooms are dangerous but guarantee a gear choice. Safehouses heal or let you move on. Black Markets sell gear and healing.
3. **Fight with timed actions.** Each turn you get 3 NRG. Ball, Sword and Dynamite each cost 1 NRG. With more than one enemy alive, choose an action and then click its target. **End Turn** with the button or `E`.
4. **Get stronger.** Elite and boss fights offer gear choices; Black Markets and events provide more gear, CRED, healing, or max HP. There are no cards and no deckbuilding.
5. **Kill the boss and descend.** Bosses offer gear and INTEL. Clearing an act restores 20% of max HP and grants +5 INTEL. Survive all three acts to complete the run.

### Combat details

- **Ball:** deals 1 base damage. The ball takes 1 second to reach its target; click during that window to bounce it back, catch it, and throw it again for an extra 1 base damage.
- **Sword:** the operative walks in with a sword, then a bar appears under them. Hold left click and release while the marker is in the green area for 2 base damage; otherwise the Sword deals 1.
- **Other (Dynamite):** the operative picks up a dynamite stick and aims. Spam left click for 2 seconds. Each click adds 10% to the bar. Reaching 25% deals 1 base damage, 75% deals 2, and 100% deals 3; filling less than 25% fizzles. The bar and timer are shown under the player.
- **NRG:** each action costs 1 NRG. NRG refills to 3 at the start of each turn; unused NRG is lost. Weapons, doctrines and gear can grant extra first-turn NRG.
- **Strength** adds damage per action hit. **Dexterity** adds Block. **Weak** reduces attack damage; **Frail** reduces Block gained; **Vulnerable** increases damage taken. Base action damage is modified by these statuses.
- **Burn** and **Toxin** ignore Block. Burn ticks at the end of the afflicted unit's turn; Toxin ticks at the start of its turn.
- **Thorns** deals damage back when you take attack damage that gets through Block.
- Enemy HP, damage and Block are scaled to fit the 1–3 base damage action economy; later acts still harden every hostile.
- Enemy intent is always visible in a speech bubble above each hostile. Hover or tap statuses, intents, and gear for full descriptions.
- When an enemy attacks, it walks in front of its target with a stepping animation, stops, waits one second, and then the hit lands. Player hits use the same floating damage numbers and HP / Block changes.
- Full rules, status explanations, and tips are in the in-game **Field Manual**.

### Controls

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Start, continue or begin a new run | Title-screen **Play** / **New** tiles | — |
| Choose an action | Click **Ball**, **Sword**, or **Other** in the top-left palette | — |
| Ball action command | Click while the ball is in flight | — |
| Sword action command | Hold left click, release in the green area | — |
| Dynamite action command | Spam left click while the bar is active | — |
| Choose a target | Click an enemy after selecting an action (when more than one enemy is alive) | — |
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
# Engine test suite (61 tests)
node tests/run-tests.js

# Heuristic bot smoke run: 100 full runs through all classes/weapons/doctrines
node tests/sim.js 100
```

The engine tests cover map generation constraints, deterministic seeds, action outcomes and damage rules, NRG and targeting, every enemy move and boss phase, status timing, class/weapon/doctrine/gear passives, gear rewards, the shop, safehouses, events, act transitions, win/loss endings, meta progression, sprite generation, and the attack events used by the combat animation layer.

The simulation bot plays complete runs using only the cardless actions and assumes perfect action-command execution. Across a 400-run sample it completes about 71% of runs with no crashes. It is there to catch crashes and give a rough balance signal; it is not a player-skill benchmark.

A GitHub Actions workflow runs both checks on every push and pull request.

### Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | Static shell; loads the game scripts, theme, and bundled fonts. |
| `js/util.js` | Deterministic seeded RNG and shared helpers. |
| `js/actions.js` | The Ball, Sword and Dynamite action definitions and category palette. |
| `js/enemies.js` | Enemy stat blocks, move patterns, boss phases, and encounter tables. |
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

- **Inspiration:** RECON is inspired by RENPŌ's structure — choosing a class, a weapon, and a doctrine; using NRG; building DEF; and fighting through roguelike acts. It is a fan-inspired original game and is **not affiliated with, endorsed by, or connected to** Igblu Studio or Roblox.
- **Visual direction:** The bright, blocky pixel-RPG look and the classic noob player avatar draw on classic Roblox adventures such as Block Tales. The top-left category palette is based on a layout reference supplied by the project owner and redrawn with original icons. No official assets, logos, fonts, or audio from Block Tales, Roblox, or RENPŌ are included.
- **Original content:** All actions, enemies, bosses, gear, events, names, UI, icons, enemy and boss sprites, terrain, sound effects, and code in this repository are original to this project. The player avatar is based on a reference image supplied by the project owner.
- **Fonts:** [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) and [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) are bundled under the [SIL Open Font License 1.1](assets/fonts/OFL-PressStart2P.txt). The license files are [OFL-PressStart2P.txt](assets/fonts/OFL-PressStart2P.txt) and [OFL-PixelifySans.txt](assets/fonts/OFL-PixelifySans.txt).
- **Engine/art:** The interface uses CSS and inline SVG. Enemy sprites are generated by `js/sprites.js`; the player avatar is a cropped reference image in `assets/player-noob.png`; the forest backdrop is an original low-resolution pixel illustration in `assets/retro-forest.png`. Sound effects are generated procedurally at runtime.

## License

Code and original content are released under the [MIT License](LICENSE). The bundled fonts remain under the SIL Open Font License 1.1.
