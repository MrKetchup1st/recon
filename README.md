# RECON

[![Play RECON](https://img.shields.io/badge/PLAY-RECON-ffd24a?style=for-the-badge)](https://mrketchup1st.github.io/recon/)
[![License: MIT](https://img.shields.io/badge/license-MIT-58b43f?style=flat-square)](LICENSE)
[![Tests](https://github.com/MrKetchup1st/recon/actions/workflows/test.yml/badge.svg)](https://github.com/MrKetchup1st/recon/actions/workflows/test.yml)

**A bright, blocky roguelike of infiltration, intel, and timed actions.**

RECON is a free, single-player browser roguelike action game with a pixel-RPG look. Pick a class, a weapon, and a doctrine, then fight through three acts of turn-based combat against the filtered roster of the [Block Tales Enemy Index](https://block-tales.fandom.com/wiki/Enemy_Index). Each turn you make 2 moves, enemies act, and SP pays for special moves. Press Ball/Launcher, Sword or Other to open a menu containing only that category's moves; elite fights can drop new move cards.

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
  <img src="docs/screenshots/loadout.webp" alt="Build your operative: choose Vanguard, Ghost, Cipher or Wraith, a weapon and a doctrine; the summary shows 2 moves per turn and 3 max SP" width="49%">
  <img src="docs/screenshots/combat.webp" alt="Turn-based action combat on a pixel forest stage with the top-left Ball, Sword, Other and Strategies category buttons, SP and MOVES HUD, and the hint to open a move menu" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/map.webp" alt="Choose your route across sectors on a bright pixel route board" width="49%">
  <img src="docs/screenshots/reward.webp" alt="An elite reward screen offering gear and a new move card" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/shop.webp" alt="The Black Market, selling gear and healing for CRED" width="49%">
  <img src="docs/screenshots/rest.webp" alt="A safehouse offering heal or move-on choices" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/actions.webp" alt="A Sword action in progress against Ancient Knight: the operative has walked in with a sword and a large tap-in-the-green action command is showing under the player" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/sword-target.webp" alt="Selecting Sword against three enemies: only the closest enemy gets the TARGET marker and the others cannot be targeted" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/boss.webp" alt="Act II boss fight against Cruel King, showing the BOSS tag, 30/30 HP, and the top-left action menus" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/ball-menu.webp" alt="The Ball moves menu, which contains only Ball and Linebounce" width="49%">
  <img src="docs/screenshots/move-cards.webp" alt="The Move Cards collection showing Linebounce, Power Stab and Rocket Boots" width="49%">
</p>

## What's inside

- **4 classes** — Vanguard (Defense 1), Ghost (first hit each fight +2), Cipher (Defense Down in Strategies), and Wraith (Launcher replaces Ball). Vanguard and Ghost are available immediately; Cipher and Wraith are unlocked with INTEL earned across runs.
- **SP and 2-move turns** — each turn you make 2 moves, then the enemies act. Basic Sword and Ball cost 0 SP; Launcher and other special moves cost 1 SP; Dynamite costs 2 SP. SP carries over turns, maxes at 3, and you gain 1 SP at the start of turns 3, 5, 7… End Turn or `E` still lets you pass early.
- **Category move menus and elite move cards** — Ball/Launcher, Sword and Other each open a menu containing only that category's moves. Strategies stays a direct Cipher ability. When your class has an unowned move card available, an elite drops one at random in addition to gear: **Linebounce**, **Power Stab**, or **Rocket Boots**. Card drops are permanent for the run and appear in their category's menu. There are no decks, hands, draw piles, or card shops. See [Move cards](#move-cards).
- **3 weapons and 3 doctrines** — each adds a permanent passive bonus, such as starting SP, starting Strength, starting Block, or extra max HP.
- **115 Block Tales enemies** — 85 regular enemies, 13 elites and 17 bosses. Every enemy over 20 HP is a boss, and all 17 bosses have a second phase that changes their attack pattern and buffs them. Enemies over 51 HP are excluded. See [Enemy roster](#enemy-roster).
- **11 gear items** — passive run-long effects such as starting SP, Thorns, a starting frag grenade, or a once-per-run Emergency Beacon.
- **7 events** — branching choices with CRED, healing, extra max HP and gear.
- **Three-act runs** — two route choices per sector, elite fights, safehouses, Black Markets, and a boss at the end of every act drawn from the act's boss pool.
- **Pixel-RPG presentation** — a low-resolution retro forest backdrop with dither-banded sky and rounded tree canopies, the classic upright noob avatar (yellow skin, red shirt, blue legs) shared by every operative, original side-view sprites for every enemy, a top-left category action palette, chunky checkered HUD panels, and pixel fonts throughout.
- **Action commands** — Ball is a one-second throw: its first hit lands for 1 damage, and a timed click bounces it back, catches it and rethrows it for a second 1-damage hit; Sword walks in and asks you to tap when the marker enters the green area and can only target the closest enemy; Dynamite picks up, aims, and fills a 2-second spam-click bar; Wraith's Launcher shoulders a rocket launcher, locks a reticle and fires a rocket with splash at the nearest enemies on both sides; Cipher's Strategies button runs a Defense Down scan. The move cards add Linebounce (one 2-damage hit per living enemy, in sequence), Power Stab (a half-width green window for 3/2 damage, closest enemy only) and Rocket Boots (Sword's window for 1/0 damage plus 2 turns of Burn).
- **Enemy attacks** — hostiles walk toward their target with a stepping animation, stop in front, wait one second, then their hits land with damage numbers and HP / Block changes.
- **Idle animations** — operatives and enemies sway, breathe, hover, pant and settle while they wait; each enemy archetype has its own idle motion.
- **Meta progression** — INTEL is banked at the end of a run (win or lose) and spent to unlock classes. Unlocks persist locally.
- **Auto-save** — the current run, gear, credits, and unlocks are saved after each action, so you can close the tab and continue later.

## Enemy roster

The roster is built from the 121 enemy entries listed in the [Block Tales Enemy Index](https://block-tales.fandom.com/wiki/Enemy_Index). Keeping every entry at 51 HP or below leaves **115 enemies**: 85 regular enemies, 13 elites and 17 bosses. Enemy names and HP are taken from the wiki; sprites and move patterns are original RECON interpretations designed for the action system.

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
| **Cipher** | 58 | **Defense Down.** Cipher's **Strategies** button spends 1 SP to apply Defense Down to all living enemies for 2 turns. Each hit against an affected enemy deals +1 damage. The status drops by 1 at the end of that enemy's turn. |
| **Wraith** | 64 | **Launcher.** The Ball action is replaced by the Launcher (1 SP). It deals 2 damage to the chosen target and 1 splash damage to the nearest living enemy on each side. The rocket fires immediately rather than using a click-timing command. |

All four abilities are implemented in the pure engine and covered by tests. The Strategies slot stays empty on Vanguard, Ghost and Wraith.

<p align="center">
  <img src="docs/screenshots/launcher.webp" alt="Wraith aiming a shoulder-mounted rocket launcher at Mummy, with F'Ella and Skeleton as the two flanking splash targets" width="49%">
  <img src="docs/screenshots/cipher.webp" alt="Cipher's Strategies ability has applied Defense Down to F'Ella, Mummy and Skeleton" width="49%">
</p>

## Move cards

If your class still has an unowned move card it can use, an elite victory drops one at random, in addition to the normal gear choice; the card is learned when you claim the reward. Bosses drop gear and INTEL but not move cards. Move cards last for the run and are used from their category menu. Wraith cannot get Linebounce because the Launcher replaces Ball.

| Move card | Menu | SP | Effect |
| --- | --- | --- | --- |
| **Linebounce** | Ball | 1 | Bounces through every living enemy, dealing one 2-damage hit to each in sequence. A lone enemy only takes 2 damage once. |
| **Power Stab** | Sword | 1 | Deals 3 damage on a successful tap and 2 otherwise. Its green window is half the width of Sword's. Only targets the closest enemy. |
| **Rocket Boots** | Other | 1 | Uses Sword's green window. On a successful tap it deals 1 damage and inflicts 2 turns of Burn; on a miss it deals 0 and inflicts nothing. |

There are still no decks, hands, draw piles, or card shops. Move cards are simply extra buttons inside their category menu.

## How a run works

1. **Build your loadout.** Class sets HP and a unique class ability. Weapon and doctrine add combat-start bonuses, including starting SP. Every operative can use free Sword and Ball basic attacks; Wraith replaces Ball with the 1-SP Launcher, and Cipher adds Defense Down to Strategies.
2. **Choose a route.** Each act is seven sectors of two routes plus a boss. Elite rooms are dangerous but guarantee a gear choice and a move card when one is available. Safehouses heal or let you move on. Black Markets sell gear and healing.
3. **Fight with 2 moves per turn.** Open Ball/Launcher, Sword or Other to choose a move. After your second move, the enemies act automatically. Sword and Ball are free; Launcher and most special moves cost 1 SP; Dynamite costs 2 SP. **End Turn** or `E` still passes early.
4. **Get stronger.** Elite and boss fights offer gear choices; elites also drop move cards. Black Markets and events provide more gear, CRED, healing, or max HP. There are no decks or hands, and move cards are used directly from their category menu.
5. **Kill the boss and descend.** Bosses offer gear and INTEL. Clearing an act restores 20% of max HP and grants +5 INTEL. Survive all three acts to complete the run.

### Combat details

- **Moves and turns:** you get 2 moves each player turn, then the enemies act automatically. End Turn or `E` can pass early. Every move, including free basic attacks, uses one of those two moves.
- **SP:** max 3. Each combat starts with 0 SP plus any `startSp` from your weapon, doctrine and gear (Vibroknife, Phantom Doctrine and Power Cell each grant 1). SP carries over turns and you gain 1 SP at the start of turns 3, 5, 7… Sword and Ball cost 0 SP; Launcher and other special moves cost 1 SP; Dynamite costs 2 SP.
- **Move menus:** Ball/Launcher, Sword and Other each open a menu containing only the moves in that category. Selecting a targeted move then asks for a target when more than one enemy is alive; when only the closest enemy is eligible, only that enemy is highlighted and selectable. New move cards appear in their category menu. Strategies applies directly.
- **Ball:** deals 1 base damage on its first hit after a 1-second flight. Click during that flight to bounce it back, catch it, and throw it again; the second hit also deals 1 base damage. Vanguard, Ghost and Cipher use Ball; Wraith replaces it with the Launcher.
- **Launcher (Wraith):** shoulders the launcher, locks a reticle on the chosen target, then fires a rocket. The target takes 2 base damage; the nearest living enemy on each side takes 1 splash damage. Strength, Weak, Vulnerable, Defense Down and each target's Block apply to the hits. Costs 1 SP.
- **Sword:** the operative walks in with a sword, then a bar appears under them. Tap or click while the marker is in the green area for 2 base damage; otherwise the Sword deals 1. If you do not tap before the bar finishes, it resolves as a miss. Sword can only target the closest living enemy. Costs 0 SP.
- **Other (Dynamite):** the operative picks up a dynamite stick and aims. Spam left click for 2 seconds. Each click adds 10% to the bar. Reaching 25% deals 1 base damage, 75% deals 2, and 100% deals 3; filling less than 25% fizzles. Costs 2 SP.
- **Linebounce (move card):** hits every living enemy once, one after another, for 2 damage each. With one enemy left it only hits once. Costs 1 SP.
- **Power Stab (move card):** a Sword move whose green window is half as wide. It deals 3 on a successful tap and 2 otherwise, and can only target the closest living enemy. Costs 1 SP.
- **Rocket Boots (move card):** uses Sword's green window. A successful tap deals 1 damage and inflicts 2 turns of Burn; a miss deals 0 and inflicts no Burn. Costs 1 SP.
- **Strategies:** empty for Vanguard, Ghost and Wraith. For Cipher it spends 1 SP to apply Defense Down to every living enemy for 2 turns: each hit against an affected enemy deals +1 damage, and the status drops by 1 at the end of that enemy's turn.
- **Defense:** Vanguard has 1 Defense, reducing each enemy attack hit by 1. It does not reduce Burn or Toxin ticks. **Defense Down** is the opposite effect for enemies: +1 damage per attack hit while active.
- **Strength** adds damage per action hit. **Dexterity** adds Block. **Weak** reduces attack damage; **Frail** reduces Block gained; **Vulnerable** increases damage taken; **Defense Down** adds +1 per hit. Base action damage is modified by these statuses.
- **Burn** deals 1 damage at the end of the afflicted unit's turn, ignoring Block, and its numeric value is the remaining number of turns. **Toxin** deals its stacks at the start of the turn, ignoring Block.
- **Thorns** deals damage back when you take attack damage that gets through Block.
- Enemy HP is used exactly from the Enemy Index; it is not multiplied by an act scalar. Enemy attack and Block values come from each hostile's move pattern.
- Enemy intent is always visible in a speech bubble above each hostile. Hover or tap statuses, intents, and gear for full descriptions.
- When an enemy attacks, it walks in front of its target with a stepping animation, stops, waits one second, and then the hit lands. Player hits use the same floating damage numbers and HP / Block changes.
- Full rules, status explanations, and tips are in the in-game **Field Manual**.

### Controls

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Start, continue or begin a new run | Title-screen **Play** / **New** tiles | — |
| Open a move menu | Click **Ball**/**Launcher**, **Sword**, or **Other** in the top-left palette | — |
| Use a move | Pick a move inside that category's menu | — |
| Cipher's Defense Down | Click **Strategies** in the top-left palette | — |
| Ball action command | Click while the ball is in flight to bounce it back for a second hit | — |
| Launcher | Pick **Launcher** from the Launcher menu, then choose a target; the rocket fires automatically | — |
| Sword / Power Stab command | Tap/click when the marker is in the green area | — |
| Rocket Boots command | Tap/click when the marker is in the green area | — |
| Linebounce | Pick **Linebounce** from the Ball menu; it hits every living enemy in sequence | — |
| Dynamite action command | Spam left click while the bar is active | — |
| Choose a target | Click an enemy after choosing a targeted move (when more than one enemy is alive). Sword and Power Stab only allow the closest living enemy. | — |
| End/pass turn | Enemies act after your second move; click **End Turn** or press `E` to pass early | `E` |
| Cancel targeting / close dialog | — | `Esc` |
| Open the run menu / gear / move cards / field manual | Top-right menu button, then **View Gear**, **Move Cards**, or **Field Manual** | — |
| Open the combat log | Pulse button in the top-right while in combat | — |

The title screen's top-left palette is its main menu. On mobile, the route map and panels scroll vertically; the action palette stays at the top-left and the run menu stays in the top-right. Sound effects are synthesized with the Web Audio API and can be muted from the Sound tile (title) or the top-right speaker button (in-run).

## Save data

RECON stores everything in a single `localStorage` entry (`recon.save.v1`): the active run, INTEL bank, unlocked classes, loadout selection, gear, move cards, and the sound setting. It sends nothing to a server. Clearing site data resets your progress. Active runs from previous versions are ignored; saved meta progression and settings are kept.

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
# Engine test suite (85 tests)
node tests/run-tests.js

# Heuristic bot smoke run: 100 full runs through all classes/weapons/doctrines
node tests/sim.js 100
```

The engine tests cover map generation constraints, deterministic seeds, the 115-enemy roster and its HP/boss filter, every enemy move and boss phase, boss pools, class action palettes and restrictions, Vanguard Defense, Ghost's first-hit bonus, Cipher's Defense Down, Wraith's Launcher and splash geometry, staged Ball first-hit/bounce resolution (including the 1-damage second hit), Sword and Power Stab closest-target rules, SP starting values/regen/action costs, the two-move cap, SP category menus and move-card ownership, Linebounce/Power Stab/Rocket Boots, elite move drops and claims, the Burn rework, action outcomes and damage rules, targeting, status timing, weapon/doctrine/gear bonuses, gear rewards, the shop, safehouses, events, act transitions, win/loss endings, meta progression, sprite generation, and the attack events used by the combat animation layer.

The simulation bot plays complete runs using base actions and unlocked move cards, with perfect action-command execution. In a 200-run sample it won 116 runs (58.0%) with zero crashes and unlocked 486 move cards; it is maintained as a crash/smoke check rather than a balance benchmark. A human player still has to time the commands, manage SP, and choose when to use move cards.

A GitHub Actions workflow runs both checks on every push and pull request.

### Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | Static shell; loads the game scripts, theme, and bundled fonts. |
| `js/util.js` | Deterministic seeded RNG and shared helpers. |
| `js/actions.js` | Base actions, SP costs, elite move cards, class restrictions, and category-menu lookup. |
| `js/enemies.js` | The filtered Block Tales enemy roster (names/HP), original move patterns, boss phases, pools, and encounter tables. |
| `js/content.js` | Classes, weapons, doctrines, gear, events, acts, and UI metadata. |
| `js/engine.js` | Pure game engine: run creation, maps, SP combat, move-card drops, timed action resolution, rewards, shop, events, meta. |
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

- **Inspiration:** RECON is inspired by RENPŌ's structure — choosing a class, a weapon, and a doctrine; spending a combat resource; building DEF; and fighting through roguelike acts. Its enemy roster draws on the [Block Tales Enemy Index](https://block-tales.fandom.com/wiki/Enemy_Index). This is a fan-made project and is **not affiliated with, endorsed by, or connected to** Igblu Studio, Roblox, or the creators of Block Tales.
- **Enemy data:** Enemy names and HP values are sourced from the Block Tales Enemy Index; the page lists 121 entries, from which this project keeps the 115 at 51 HP or below. Entries above 51 HP are omitted. The filtered names/HP and the index-source labels used for matching are recorded in `js/enemies.js`.
- **Visual direction:** The bright, blocky pixel-RPG look and the classic noob player avatar draw on classic Roblox adventures such as Block Tales. The top-left category palette is based on a layout reference supplied by the project owner and redrawn with original icons. No official Block Tales images, sprites, logos, textures, fonts, or audio are included; all enemy sprites and move patterns are original RECON interpretations.
- **Original content:** All action mechanics, gear, events, UI, icons, enemy and boss sprites, move patterns, terrain, sound effects, and code in this repository are original to this project, apart from the enemy names/HP noted above and the player avatar (based on a reference image supplied by the project owner).
- **Fonts:** [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) and [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) are bundled under the [SIL Open Font License 1.1](assets/fonts/OFL-PressStart2P.txt). The license files are [OFL-PressStart2P.txt](assets/fonts/OFL-PressStart2P.txt) and [OFL-PixelifySans.txt](assets/fonts/OFL-PixelifySans.txt).
- **Engine/art:** The interface uses CSS and inline SVG. Enemy sprites are generated by `js/sprites.js`; the player avatar is a cropped reference image in `assets/player-noob.png`; the forest backdrop is an original low-resolution pixel illustration in `assets/retro-forest.png`. Sound effects are generated procedurally at runtime.

## License

Code and original content are released under the [MIT License](LICENSE). The bundled fonts remain under the SIL Open Font License 1.1.
