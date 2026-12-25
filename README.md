# RECON

[![Play RECON](https://img.shields.io/badge/PLAY-RECON-ffd24a?style=for-the-badge)](https://mrketchup1st.github.io/recon/)
[![License: MIT](https://img.shields.io/badge/license-MIT-58b43f?style=flat-square)](LICENSE)
[![Tests](https://github.com/MrKetchup1st/recon/actions/workflows/test.yml/badge.svg)](https://github.com/MrKetchup1st/recon/actions/workflows/test.yml)

**A bright, blocky roguelike deckbuilder of infiltration, intel, and impossible odds.**

RECON is a free, single-player browser roguelike deckbuilder with a pixel-RPG look. Pick a class, a weapon, and a doctrine; build a deck; and fight through three acts of turn-based card combat against the security forces of a hostile spire.

It is an original game inspired by the class / weapon / affinity frame of [RENPŌ on Roblox](https://www.roblox.com/games/128197406771552/RENP). Its pixel-adventure presentation draws on the look of classic blocky Roblox RPGs. The player uses a reference avatar supplied by the project owner; enemies, terrain, UI, names, and code are original to RECON.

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
  <img src="docs/screenshots/combat.webp" alt="Turn-based card combat on a grassy pixel platform against a Checkpoint Trooper and a Scout Drone" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/map.webp" alt="Choose your route across eight sectors on a bright pixel route board" width="49%">
  <img src="docs/screenshots/reward.webp" alt="An elite reward screen offering cards and gear" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/shop.webp" alt="The Black Market, selling cards, gear and card services for CRED" width="49%">
  <img src="docs/screenshots/rest.webp" alt="A safehouse offering heal, upgrade and move-on choices" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/keywords.webp" alt="Shield Bash hovered in combat: damage and Block are highlighted in yellow, and a dark keyword panel beside the card explains Damage and Block in two separate sections" width="100%">
</p>

## What's inside

- **4 classes** — Vanguard, Ghost, Cipher, and Wraith. Vanguard and Ghost are available immediately; Cipher and Wraith are unlocked with INTEL earned across runs.
- **3 weapons and 3 doctrines** — each adds a permanent bonus and a signature card to your starting deck.
- **52 cards** — attacks, skills, powers, upgraded versions, status cards, and weapon/doctrine signatures.
- **22 enemies** — 13 standard hostiles, 6 elites, and 3 act bosses. All three bosses have a second phase that changes their attack pattern and buffs them.
- **14 gear items** — passive run-long effects such as extra energy on turn one, Thorns, card rewards with an extra option, or a once-per-run Emergency Beacon.
- **7 events** — branching choices with CRED, healing, upgrades, random cards, and gear.
- **Three-act runs** — two route choices per sector, elite fights, safehouses, Black Markets, and a boss at the end of every act.
- **Pixel-RPG presentation** — a low-resolution retro forest backdrop with dither-banded sky and rounded tree canopies, the classic upright noob avatar (yellow skin, red shirt, blue legs) shared by every operative, original side-view sprites for every enemy, a top-left icon palette, chunky checkered HUD panels, and pixel fonts throughout.
- **Animated attacks** — every operative and enemy walks toward its target with a stepping cycle, stops in front of it, waits one second, then damage numbers and HP / Block changes land on the hit.
- **Walking animations** — the player waddles and enemies step and bounce on the way to a target and on the way back; movement pauses into the idle stance before the hit lands.
- **Idle animations** — operatives and enemies sway, breathe, hover, pant and settle while they wait; each enemy archetype has its own idle motion.
- **Keyword tips** — mechanics such as damage, Block, Burn, Vulnerable and Exhaust are highlighted in yellow. Hover or focus a card to open a side box with a separate section for every keyword it uses.
- **Meta progression** — INTEL is banked at the end of a run (win or lose) and spent to unlock classes. Unlocks persist locally.
- **Auto-save** — the current run, owned deck, gear, credits, and unlocks are saved after each action, so you can close the tab and continue later.

## How a run works

1. **Build your loadout.** Class sets HP, passive, and core cards. Weapon adds a bonus and a signature card. Doctrine adds a combat-start bonus and a signature card.
2. **Choose a route.** Each act is seven sectors of two routes plus a boss. Elite rooms are dangerous but guarantee a gear choice. Safehouses heal, upgrade a card, or let you move on. Black Markets sell cards, gear, healing, card removal, and upgrades.
3. **Fight with cards.** Each turn you draw five cards and have 3 NRG. Cards cost NRG to play. Attack cards with multiple enemies need a target. Block absorbs incoming attack damage until the start of your next turn.
4. **Build and prune.** After each fight choose one card from three (four with Field Manual), or skip. Upgrade key cards at safehouses. Remove cards at shops.
5. **Kill the boss and descend.** Bosses drop a card choice and a gear choice. Clearing a boss restores 20% of max HP and grants INTEL. Survive all three acts to complete the run.

### Combat details

- **Strength** adds damage per attack hit. **Dexterity** adds Block. **Weak** reduces attack damage; **Frail** reduces Block gained; **Vulnerable** increases damage taken.
- **Burn** and **Toxin** ignore Block. Burn ticks at the end of the afflicted unit's turn; Toxin ticks at the start of its turn.
- **Thorns** deals damage back when you take attack damage that gets through Block.
- Enemy intent is always visible in a speech bubble above each hostile. Hover or tap statuses, powers, intents, and gear for full descriptions.
- Highlighted words on cards are rule keywords. Hover or focus a card to open a side box with a separate definition section for each keyword on that card.
- When a card or enemy attacks, the attacker walks in front of its target with a stepping animation before the hit lands. Damage numbers show HP loss on impact; attacks absorbed by Block show a blue Block number instead.
- Powers and statuses appear as badges near your operative.
- Full rules, status explanations, and tips are in the in-game **Field Manual**.

### Controls

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Start, continue or begin a new run | Title-screen **Play** / **New** tiles | — |
| Select or play a card | Click a card in hand | `1`–`9`, `0` |
| Read card keyword definitions | Hover or focus a card | Tab to a card |
| Choose a target | Click an enemy after selecting a targeting card | — |
| End turn | Click **End Turn** | `E` |
| Cancel targeting / close dialog | — | `Esc` |
| Open deck | Click **Cards** in the action palette | `D` |
| Open gear | Click **Gear** in the action palette | — |
| Open the field manual | Click **Help** in the action palette | — |
| Open the run menu | Click **Menu** in the action palette | — |

The title screen's top-left palette is its main menu. On mobile, the route map and hand scroll horizontally, and the act / room readout moves into the character card. Sound effects are synthesized with the Web Audio API and can be muted from the Sound tile (title) or the top-right speaker button (in-run).

## Save data

RECON stores everything in a single `localStorage` entry (`recon.save.v1`): the active run, INTEL bank, unlocked classes, loadout selection, and the sound setting. It sends nothing to a server. Clearing site data resets your progress.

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
# Engine test suite (57 tests)
node tests/run-tests.js

# Heuristic bot smoke run: 100 full runs through all classes/weapons/doctrines
node tests/sim.js 100
```

The engine tests cover map generation constraints, deterministic seeds, all 52 cards at both upgrade levels, every enemy move, status timing, class/weapon/doctrine/gear passives, rewards, the shop, rest sites, events, act transitions, win/loss endings, meta progression, sprite generation, card keyword definitions, and the attack events used by the combat animation layer.

The simulation bot plays complete runs with a greedy card/route policy. It is there to catch crashes and give a rough balance signal: across a 400-run sample it completes about 62% of runs, with no crashes. It is not a player-skill benchmark.

A GitHub Actions workflow runs both checks on every push and pull request.

### Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | Static shell; loads the game scripts, theme, and bundled fonts. |
| `js/util.js` | Deterministic seeded RNG and shared helpers. |
| `js/cards.js` | All card definitions and upgrade variants. |
| `js/enemies.js` | Enemy stat blocks, move patterns, boss phases, and encounter tables. |
| `js/content.js` | Classes, weapons, doctrines, gear, events, acts, and UI metadata. |
| `js/engine.js` | Pure game engine: run creation, maps, combat, rewards, shop, events, meta. |
| `js/sprites.js` | Original blocky side-view enemy sprites generated as inline SVG, plus the shared inline-SVG frame for the reference player avatar. |
| `js/audio.js` | Procedural Web Audio sound effects (no audio files). |
| `js/ui.js` | Rendering, input handling, modals, feedback, and save/continue flow. |
| `js/main.js` | Boot. |
| `css/style.css` | Base page structure and component layout. |
| `css/pixel.css` | Pixel-adventure theme: bright forest chrome, icon palette, character HUD, stage, cards, sprites, and responsive rules. |
| `assets/player-noob.png` | Cropped, transparent-background reference noob avatar used for every operative. |
| `assets/retro-forest.png` | Original 360×225 retro pixel forest backdrop with round trees; the CSS upscales it with crisp pixels and adds subtle scanlines. |
| `assets/fonts/` | Bundled Press Start 2P and Pixelify Sans fonts plus their OFL licenses. |
| `tests/` | Node test suite and run simulator. |
| `tools/serve.js` | Tiny zero-dependency local static server. |
| `docs/screenshots/` | Images used in this README. |

## Inspiration, originality, and credits

- **Inspiration:** RECON is inspired by RENPŌ's structure — choosing a class, weapon, and affinity; spending NRG on cards; stacking DEF; and fighting through roguelike acts. It is a fan-inspired original game and is **not affiliated with, endorsed by, or connected to** Igblu Studio or Roblox.
- **Visual direction:** The bright, blocky pixel-RPG look and the classic noob player avatar draw on classic Roblox adventures such as Block Tales. No official assets, logos, fonts, or audio from Block Tales, Roblox, or RENPŌ are included.
- **Original content:** All cards, enemies, bosses, gear, events, names, UI, icons, enemy and boss sprites, terrain, sound effects, and code in this repository are original to this project. The player avatar is based on a reference image supplied by the project owner.
- **Fonts:** [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) and [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) are bundled under the [SIL Open Font License 1.1](assets/fonts/OFL-PressStart2P.txt). The license files are [OFL-PressStart2P.txt](assets/fonts/OFL-PressStart2P.txt) and [OFL-PixelifySans.txt](assets/fonts/OFL-PixelifySans.txt).
- **Engine/art:** The interface uses CSS and inline SVG. Enemy sprites are generated by `js/sprites.js`; the player avatar is a cropped reference image in `assets/player-noob.png`; the forest backdrop is an original low-resolution pixel illustration in `assets/retro-forest.png`. Sound effects are generated procedurally at runtime.

## License

Code and original content are released under the [MIT License](LICENSE). The bundled fonts remain under the SIL Open Font License 1.1.
