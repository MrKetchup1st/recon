# RECON

[![Play RECON](https://img.shields.io/badge/PLAY-RECON-ffb84d?style=for-the-badge)](https://mrketchup1st.github.io/recon/)
[![License: MIT](https://img.shields.io/badge/license-MIT-4fe3d0?style=flat-square)](LICENSE)
[![Tests](https://github.com/MrKetchup1st/recon/actions/workflows/test.yml/badge.svg)](https://github.com/MrKetchup1st/recon/actions/workflows/test.yml)

**A roguelike deckbuilder of infiltration, intel, and impossible odds.**

RECON is a free, single-player browser roguelike deckbuilder. Pick a class, a weapon, and a doctrine; build a deck; and fight through three acts of turn-based card combat against the security forces of a hostile spire.

It is an original game inspired by the class / weapon / affinity frame of [RENPŌ on Roblox](https://www.roblox.com/games/128197406771552/RENP).

<p align="center">
  <img src="docs/screenshots/title.webp" alt="RECON title screen: a retro terminal with a radar sweep and the RECON logo" width="100%">
</p>

<p align="center">
  <a href="https://mrketchup1st.github.io/recon/"><b>▶ Play RECON in your browser</b></a>
</p>

No download, no account, no server. The game is a static site: HTML, CSS, and vanilla JavaScript with no runtime dependencies. Progress saves to your browser's local storage.

## Screens

<p align="center">
  <img src="docs/screenshots/loadout.webp" alt="Build your operative: choose Vanguard, Ghost, Cipher or Wraith, a weapon and a doctrine" width="49%">
  <img src="docs/screenshots/combat.webp" alt="Turn-based card combat against a Checkpoint Trooper and a Sniffer Hound" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/reward.webp" alt="An elite reward screen offering cards and gear" width="49%">
  <img src="docs/screenshots/shop.webp" alt="The Black Market, selling cards, gear and card services for CRED" width="49%">
</p>

## What's inside

- **4 classes** — Vanguard, Ghost, Cipher, and Wraith. Vanguard and Ghost are available immediately; Cipher and Wraith are unlocked with INTEL earned across runs.
- **3 weapons and 3 doctrines** — each adds a permanent bonus and a signature card to your starting deck.
- **52 cards** — attacks, skills, powers, upgraded versions, status cards, and weapon/doctrine signatures.
- **22 enemies** — 13 standard hostiles, 6 elites, and 3 act bosses. All three bosses have a second phase that changes their attack pattern and buffs them.
- **14 gear items** — passive run-long effects such as extra energy on turn one, Thorns, card rewards with an extra option, or a once-per-run Emergency Beacon.
- **7 events** — branching choices with CRED, healing, upgrades, random cards, and gear.
- **Three-act runs** — two route choices per sector, elite fights, safehouses, Black Markets, and a boss at the end of every act.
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
- Enemy intent is always visible. Hover or tap statuses, powers, intents, and gear for full descriptions.
- Full rules, status explanations, and tips are in the in-game **Field Manual**.

### Controls

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Select or play a card | Click a card in hand | `1`–`9`, `0` |
| Choose a target | Click an enemy after selecting a targeting card | — |
| End turn | Click **End Turn** | `E` |
| Cancel targeting / close dialog | — | `Esc` |
| Open deck | Click **Deck** | `D` |
| Open menu | Click **Menu** | — |

On mobile, the route map and hand scroll horizontally. Sound effects are synthesized with the Web Audio API and can be muted from the top-right speaker button.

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
# Engine test suite (53 tests)
node tests/run-tests.js

# Heuristic bot smoke run: 100 full runs through all classes/weapons/doctrines
node tests/sim.js 100
```

The engine tests cover map generation constraints, deterministic seeds, all 52 cards at both upgrade levels, every enemy move, status timing, class/weapon/doctrine/gear passives, rewards, the shop, rest sites, events, act transitions, win/loss endings, and meta progression.

The simulation bot plays complete runs with a greedy card/route policy. It is there to catch crashes and give a rough balance signal: across a 400-run sample it completes about 62% of runs, with no crashes. It is not a player-skill benchmark.

A GitHub Actions workflow runs both checks on every push and pull request.

### Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | Static shell; loads the game scripts and bundled fonts. |
| `js/util.js` | Deterministic seeded RNG and shared helpers. |
| `js/cards.js` | All card definitions and upgrade variants. |
| `js/enemies.js` | Enemy stat blocks, move patterns, boss phases, and encounter tables. |
| `js/content.js` | Classes, weapons, doctrines, gear, events, acts, and UI metadata. |
| `js/engine.js` | Pure game engine: run creation, maps, combat, rewards, shop, events, meta. |
| `js/audio.js` | Procedural Web Audio sound effects (no audio files). |
| `js/ui.js` | Rendering, input handling, modals, feedback, and save/continue flow. |
| `js/main.js` | Boot. |
| `css/style.css` | The full interface and responsive layout. |
| `assets/fonts/` | Bundled Chakra Petch and Share Tech Mono fonts plus their OFL licenses. |
| `tests/` | Node test suite and run simulator. |
| `tools/serve.js` | Tiny zero-dependency local static server. |
| `docs/screenshots/` | Images used in this README. |

## Inspiration, originality, and credits

- **Inspiration:** RECON is inspired by RENPŌ's structure — choosing a class, weapon, and affinity; spending NRG on cards; stacking DEF; and fighting through roguelike acts. It is a fan-inspired original game and is **not affiliated with, endorsed by, or connected to** Igblu Studio or Roblox.
- **Original content:** All cards, enemies, bosses, gear, events, names, UI, icons, sound effects, and code in this repository are original to this project. No assets from RENPŌ or Roblox are included.
- **Fonts:** [Chakra Petch](https://fonts.google.com/specimen/Chakra+Petch) and [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono) are bundled under the [SIL Open Font License 1.1](assets/fonts/OFL-ChakraPetch.txt); see the license files in `assets/fonts/`.
- **Engine/art:** The interface uses only CSS, inline SVG, and text glyphs. Sound effects are generated procedurally at runtime.

## License

Code and original content are released under the [MIT License](LICENSE). The bundled fonts remain under the SIL Open Font License 1.1.
