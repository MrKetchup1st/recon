# RECON

[![Play RECON](https://img.shields.io/badge/PLAY-RECON-ffd24a?style=for-the-badge)](https://mrketchup1st.github.io/recon/)
[![License: MIT](https://img.shields.io/badge/license-MIT-58b43f?style=flat-square)](LICENSE)
[![Tests](https://github.com/MrKetchup1st/recon/actions/workflows/test.yml/badge.svg)](https://github.com/MrKetchup1st/recon/actions/workflows/test.yml)

**A bright, blocky roguelike of infiltration, intel, and timed actions.**

RECON is a free, single-player browser roguelike action game with a pixel-RPG look. Pick a class, an affinity, and a doctrine, then fight through three acts of turn-based combat against the filtered roster of the [Block Tales Enemy Index](https://block-tales.fandom.com/wiki/Enemy_Index). Each turn you make 2 moves, enemies attack in distinct rush and jump-slam styles, and SP pays for special moves. Press Ball/Launcher, Sword, Other or Strategies to open a menu for that category; starting cards and elite drops add new moves. During enemy attacks, press SPACE or click/tap anywhere to block within the 1-second window.

It is a fan-made game inspired by the class / affinity / doctrine structure of [RENPŌ on Roblox](https://www.roblox.com/games/128197406771552/RENP) and the enemies of Block Tales. Enemy names and base HP values come from the Enemy Index; the sprites, attack patterns, terrain, action mechanics, UI and code are original to this project. The player uses a reference avatar supplied by the project owner. RECON is not affiliated with or endorsed by the creators of RENPŌ or Block Tales.

<p align="center">
  <img src="docs/screenshots/title.webp" alt="RECON title screen: a retro low-resolution pixel forest with round trees, a large cream RECON logo with a sword, the icon menu palette, an upright classic red-shirt blue-trousers Roblox-style Vanguard avatar facing Nooblet (3 HP), Banished Knight (18 HP) and Cruel King (45 HP), and a green checkered character HUD" width="100%">
</p>

<p align="center">
  <a href="https://mrketchup1st.github.io/recon/"><b>▶ Play RECON in your browser</b></a>
</p>

No download, no account, no server. The game is a static site: HTML, CSS, and vanilla JavaScript with no runtime dependencies. Progress saves to your browser's local storage.

## Screens

<p align="center">
  <img src="docs/screenshots/loadout.webp" alt="Build your operative: all four classes start at 15 HP with one revive per run; the four affinity choices are No Affinity, Fire (with the supplied flame card icon), Poison (with the supplied bubble card icon) and Wind; the doctrine choices are Training Wheel, HP+ and Card Choice" width="49%">
  <img src="docs/screenshots/combat.webp" alt="Turn-based action combat on a pixel forest stage with the top-left Ball, Sword, Other and Strategies category buttons, 15 HP, SP and MOVES HUD, a REVIVE 1 badge, and the hint to open a move menu" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/map.webp" alt="A parchment route map with four color-coded lanes, criss-cross intersections, an act boss seal and a pinned legend; the Vanguard HUD shows REVIVE 1" width="49%">
  <img src="docs/screenshots/reward.webp" alt="An elite reward screen offering gear and a Sword Toss move card" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/shop.webp" alt="The Black Market, selling gear and healing for CRED" width="49%">
  <img src="docs/screenshots/rest.webp" alt="A safehouse offering heal or move-on choices" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/actions.webp" alt="A Sword action in progress against Ancient Knight: the operative has walked in with a sword and a large tap-in-the-green action command is showing under the player" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/dynamite.webp" alt="The Dynamite command bar at 100%, showing Spam left click or Space and Each click or Space adds 10%" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/sword-target.webp" alt="Selecting Sword against three enemies: only the closest enemy gets the TARGET marker and the others cannot be targeted" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/sword-toss-hit.webp" alt="Sword Toss on a perfect tap: the sword is high on its bent flight path toward Sharp Nooblet, with the Perfect — throw! hint showing" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/fireball.webp" alt="Fireball cast on Cultist Noob: only Cultist Noob has a Burn 1/turn · 2t badge, while Nooblet and Sharp Nooblet have no Burn" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/rocket-boots-flight.webp" alt="The Vanguard flying toward Ancient Knight with rocket boots on both feet during the Rocket Boots action" width="49%">
  <img src="docs/screenshots/rocket-boots-kick.webp" alt="The Vanguard hovering beside Ancient Knight and kicking with the right rocket boot on a perfect timing hit" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/block-alert.webp" alt="Training Wheel active during a rushing enemy attack: a red exclamation mark above the Vanguard and the prompt to press SPACE or click/tap anywhere to block" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/revive-choice.webp" alt="The Bleeding Out prompt at 0 HP, offering Self Revive at 8 HP or Bleed Out to end the run" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/dodge-guard.webp" alt="Wind Affinity Dodge: the Vanguard crosses their arms to guard, with the hint Dodge — guard up!" width="49%">
  <img src="docs/screenshots/extra-fire.webp" alt="Fire Affinity Extra Fire targeting: TARGET flags on the Vanguard and on enemies, with the hint Select a target for Extra Fire — choose an enemy or yourself" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/strategies-menu.webp" alt="The Strategies moves menu showing Extra Fire with the supplied flame card icon and AFFINITY tag" width="49%">
  <img src="docs/screenshots/dodge-menu.webp" alt="The Strategies moves menu showing Dodge with the supplied shield-and-slash card icon and AFFINITY tag" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/venom-menu.webp" alt="The Strategies moves menu showing Venom with the supplied green sword card icon and AFFINITY tag" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/elite-solo.webp" alt="An elite room containing one lone elite enemy, Banished Knight" width="49%">
  <img src="docs/screenshots/elite-wave.webp" alt="An elite room containing four regular enemies instead of an elite" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/boss.webp" alt="Act II boss fight against Cruel King, showing the BOSS tag, 45/45 HP, Cruel King's DEF 1 badge and ATK 8 Cleave intent, and the top-left action menus" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/boss-summon.webp" alt="Act III boss Fear at 75/75 HP with a DEF 1 badge and Burn 1/turn · 2t, alongside Cheeky Eagle summoned by Fear at 6 HP on combat turn 5" width="100%">
</p>
<p align="center">
  <img src="docs/screenshots/ball-menu.webp" alt="The Ball moves menu, containing Ball, Linebounce and Fireball" width="49%">
  <img src="docs/screenshots/move-cards.webp" alt="The Move Cards collection showing all seven cards: Linebounce, Power Stab, Rocket Boots, Sword Toss, Fireball, Focus and Infect" width="49%">
</p>

## What's inside

- **4 classes** — Vanguard (Defense 1), Ghost (first hit each fight +2), Cipher (Defense Down in Strategies), and Wraith (Launcher replaces Ball). All four start at **15 HP** and carry one revive per run that they can choose to use when downed. Vanguard and Ghost are available immediately; Cipher and Wraith are unlocked with INTEL earned across runs.
- **SP and 2-move turns** — each turn you make 2 moves, then the enemies act. Sword, Ball, Launcher, Sword Toss and Focus cost 0 SP; most other special moves cost 1 SP; Dynamite costs 2 SP. SP carries over turns and **between battles**, maxes at 3, and you gain 1 SP at the start of turns 3, 5, 7…. Each battle starts with your saved SP, or your gear starting SP if that is higher. End Turn or `E` still lets you pass early.
- **Category move menus and cards** — Ball/Launcher, Sword, Other and Strategies each open a menu containing only that category's moves. When your class has an unowned move card available, an elite drops one at random in addition to gear: **Linebounce**, **Power Stab**, **Rocket Boots**, **Sword Toss**, **Fireball**, **Focus**, or **Infect**. Card drops are permanent for the run and appear in their category's menu. There are no decks, hands, draw piles, or card shops. See [Move cards](#move-cards).
- **4 affinities and 3 doctrines** — Weapons are removed. The affinities are **No Affinity** (+1% INTEL banked at the end of every run), **Fire** (adds Extra Fire to Strategies), **Poison** (adds Venom), and **Wind** (adds Dodge). The starting doctrines are **Training Wheel** (shows the red block-window `!`), **HP+** (+10 max HP), and **Card Choice** (start with one of four cards: Sword Toss, Fireball, Focus or Infect).
- **Active blocking** — every enemy attack has a 1-second timed block window. Press SPACE or click/tap anywhere during the window to block that enemy action's attack damage. Non-damage debuffs still apply. The red `!` above you appears only during the window, only while Training Wheel is your doctrine, and not while Dodge 1 already makes the attack harmless.
- **115 Block Tales enemies** — 85 regular enemies, 13 elites and 17 bosses. Every enemy over 20 base HP is a boss, and all 17 bosses have a second phase that changes their attack pattern and buffs them. Base HP above 51 is excluded. Some enemy attacks also inflict Weak, Vulnerable, Frail, Burn or Toxin. See [Enemy roster](#enemy-roster).
- **Enemy balance** — every enemy has **50% more HP** in combat and deals **30% less attack damage** than its base move pattern. Act II and Act III bosses have **Defense 1**, reducing each incoming hit by 1. Act III bosses **summon one low-tier Act I enemy every 4th turn**; the newcomer acts starting on the next enemy turn. Elite rooms contain **either one lone elite or four regular enemies**, never a mixed group.
- **Victory recovery** — every won battle (skirmish, elite or boss) restores **1 HP**, up to your maximum, before rewards. Ration Pack adds **4 more HP** to every victory.
- **10 gear items** — passive run-long effects such as starting SP, Thorns, or a once-per-run Emergency Beacon.
- **7 events** — branching choices with CRED, healing, extra max HP and gear.
- **Three-act runs** — each act uses a parchment route map with **four lanes**: **red** (three elites, no safehouses or shops), **orange** (two elites, one safehouse, one shop), **green** (one elite, two safehouses, one shop), and **yellow** (no elites; safest). All four lanes criss-cross and connect to adjacent and opposite lanes, then converge on the act boss. Pick any node each sector. Elite fights, safehouses, Black Markets and the boss still fill the route.
- **Pixel-RPG presentation** — a low-resolution retro forest backdrop with dither-banded sky and rounded tree canopies, the classic upright noob avatar (yellow skin, red shirt, blue legs) shared by every operative, original side-view sprites for every enemy, a top-left category action palette, chunky checkered HUD panels, and pixel fonts throughout.
- **Action commands** — Ball is a one-second throw: its first hit lands for 1 damage, and a timed click bounces it back, catches it and rethrows it for a second 1-damage hit; Sword walks in and asks you to tap when the marker enters the green area for 3 damage on a perfect tap and 2 otherwise, and can only target the closest enemy; Dynamite picks up, aims, and fills a 2-second spam-click/Space bar for 1–4 base damage and pierces Defense and Block; Wraith's Launcher shoulders a rocket launcher, locks a reticle and fires a rocket with splash at the nearest enemies on both sides; Cipher's Strategies menu runs a Defense Down scan. The move cards add Linebounce (one 2-damage hit per living enemy, in sequence), Power Stab (a half-width green window for 3/2 damage, closest enemy only), Rocket Boots (puts both rocket boots on the operative's feet, flies to the target, and kicks for 1/0 damage plus 2 turns of Burn), Sword Toss (any enemy; bent hit path; 2/0), Fireball (targeted enemy only; 2 turns of Burn), Focus (trade the turn for 1 SP), and Infect (closest enemy; 2/1 plus Poison 2 on a perfect tap).
- **Enemy attacks** — enemies use three attack styles: instant rushes, stand-off rushes, and jump slams. They stay back, close in, and rush or leap before the hit. Every attack has a 1-second block window; Training Wheel shows the red `!` during that window. All enemy attack damage is multiplied by 0.7 (30% less) after the base move value is read.
- **Enemy debuffs** — several enemy moves apply Weak, Vulnerable, Frail, Burn or Toxin. Active blocking stops attack damage, but the debuff part of the move still lands.
- **Idle animations** — operatives and enemies sway, breathe, hover, pant and settle while they wait; each enemy archetype has its own idle motion.
- **Meta progression** — INTEL is banked at the end of a run (win or lose) and spent to unlock classes. Unlocks persist locally.
- **Auto-save** — the current run, gear, credits, and unlocks are saved after each action, so you can close the tab and continue later. Active runs from earlier rules versions are ignored; meta progression and settings are kept.

## Enemy roster

The roster is built from the 121 enemy entries listed in the [Block Tales Enemy Index](https://block-tales.fandom.com/wiki/Enemy_Index). Keeping every entry at 51 base HP or below leaves **115 enemies**: 85 regular enemies, 13 elites and 17 bosses. Enemy names and base HP are taken from the wiki; sprites and move patterns are original RECON interpretations designed for the action system. Combat HP adds 50% to every base value.

- **17 bosses** — every included enemy with more than 20 base HP. Each act draws one boss from its own pool, and every boss has a second phase. Act II and Act III bosses have **Defense 1**; Act III bosses also summon one low-tier Act I regular every 4th turn. `Cruel King` is the Act II boss shown in the screenshot above.
- **13 elites** — these are the official Block Tales bosses at or below 20 HP, kept as elite-rank targets rather than being demoted to regular enemies: Spiky Killbot (2), Blue Noob (6), Red Noob (7), Supreme Ant (10), Banished Knight (12), Purple Noob (14), Sentient Statue (14), The Left Hand (15), The Right Hand (15), Temple Guardian (15), Green Noob (16), Turkey (20) and Komodo Dragon (20). The hands are indexed separately from the 15 HP Temple Guardian head.
- **85 regular enemies** — every other included entry, distributed through the normal encounter tables.

Boss pools:

| Act | Boss pool (base HP) |
| --- | --- |
| I — The Perimeter | Robur (25), Slasher (30), Azuri (30), Bigfoot (30), The Great Flocci (30), Noobador (30) |
| II — The Interior | Cruel King (30), Greed (34), Reginald (40), Griefer (40), Solitude (40), Captain Trotter (40) |
| III — The Core | Bubonic Plant (40), Toothy Deer (40), Fear (50), Blackrock King (50), Hatred (50) |

Ignored because they are over 51 HP: Mutant (100), Supreme Mosquito (60), The Ancients (60), Frostmaw (80), Finn McCool (100) and Opticus the Magnificent (600). Entries that are not among the Enemy Index's 121 entries — for example Devious Dude, Shedletsky, Tutorial Terry, Test Dummy and Call allies — are not part of this roster.

Enemy base HP is exact to the Enemy Index, but every combat encounter applies a global **1.5× HP multiplier**. Per-act HP/damage scaling stays at 1. All 115 enemies and all 17 bosses appear in the encounter tables; the old RECON enemy IDs were removed. Some normal encounters field three enemies, so the Launcher can hit a target with a living enemy on either side.

## Class kits

The original Bulwark/Predator/Scan/Siphon passives were replaced by these class abilities. All four classes start at **15 HP**. Doctrines and gear still add their own bonuses; there is no weapon slot.

| Class | HP | Class ability |
| --- | --- | --- |
| **Vanguard** | 15 | **Bulwark — Defense 1.** Every enemy attack hit deals 1 less damage (minimum 0). Defense applies to attack hits, not Burn/Toxin/Poison ticks. |
| **Ghost** | 15 | **Predator — first hit +2.** The first damaging hit of each fight deals +2 damage. It applies once per fight, not each turn or to every hit of a multi-hit action. |
| **Cipher** | 15 | **Defense Down.** Cipher's **Strategies** menu spends 1 SP on Defense Down, applying it to all living enemies for 2 turns. Each hit against an affected enemy deals +1 damage. The status drops by 1 at the end of that enemy's turn. |
| **Wraith** | 15 | **Launcher.** The Ball action is replaced by the free Launcher (0 SP). It deals 2 damage to the chosen target and 1 splash damage to the nearest living enemy on each side. The rocket fires immediately rather than using a click-timing command. |

All four abilities are implemented in the pure engine and covered by tests. Strategies is now a menu for every class: Cipher has Defense Down, and any class with an affinity move or an owned Focus card has a Strategy. Without any of those, the Strategies button is unavailable.

<p align="center">
  <img src="docs/screenshots/launcher.webp" alt="Wraith aiming a shoulder-mounted rocket launcher at Mummy, with F'Ella and Skeleton as the two flanking splash targets; the top-left Launcher button shows the supplied rocket card icon" width="49%">
  <img src="docs/screenshots/cipher.webp" alt="Cipher's Strategies ability has applied Defense Down to F'Ella, Mummy and Skeleton" width="49%">
</p>

### Affinities

Weapons are removed; the affinity slot replaces them. All four affinities are available from the start and are permanent for the run.

| Affinity | Effect |
| --- | --- |
| **No Affinity** | Adds 1% to all INTEL earned from fights and act clears. The game tracks the bonus to two decimals. |
| **Fire Affinity** | Adds **Extra Fire** to Strategies: 1 SP, does not use a move, targets any unit. Its next attack inflicts Burn for 3 turns. |
| **Poison Affinity** | Adds **Venom** to Strategies: 1 SP, uses a move, inflicts Poison 2 on every enemy. Poison ignores Defense and Block. |
| **Wind Affinity** | Adds **Dodge** to Strategies: 1 SP, uses a move, targets any unit. It is invincible to all damage until the end of the enemy phase, with a guard/dodge animation. |

### Starting doctrines

| Doctrine | Effect |
| --- | --- |
| **Training Wheel** | Shows a red `!` above the hero only while an enemy attack can be blocked. The prompt is hidden while Dodge 1 is active because the attack will be dodged automatically. Blocking still works without the doctrine. |
| **HP+** | Gain 10 additional max HP. With the 15 base HP, the operative starts at 25 HP. |
| **Card Choice** | Choose one of four starting cards: Sword Toss, Fireball, Focus or Infect. The chosen card is owned for that run; the other three remain in the elite move-card pool. |

The old Assault, Bastion and Phantom doctrines are removed. Weapons are removed too. Starting SP now comes from saved SP or the Power Cell gear, and acts as a minimum for each battle rather than being added to saved SP.

## Move cards

If your class still has an unowned move card it can use, an elite victory drops one at random, in addition to the normal gear choice; the card is learned when you claim the reward. Bosses drop gear and INTEL but not move cards. Move cards last for the run and are used from their category menu. Card Choice also starts you with one of the four starter cards. All seven cards are in the elite drop pool; Wraith cannot get Linebounce because the Launcher replaces Ball.

| Move card | Menu | SP | Effect |
| --- | --- | --- | --- |
| **Linebounce** | Ball | 1 | Bounces through every living enemy, dealing one 2-damage hit to each in sequence. A lone enemy only takes 2 damage once. |
| **Power Stab** | Sword | 1 | Deals 3 damage on a successful tap and 2 otherwise. Its green window is half the width of Sword's. Only targets the closest enemy. |
| **Rocket Boots** | Other | 1 | The operative wears both rocket boots, flies to the target, then kicks with them. Uses Sword's green window. On a successful tap it deals 1 damage and inflicts 2 turns of Burn; on a miss it deals 0 and inflicts nothing. |
| **Sword Toss** | Sword | 0 | Choose any enemy, including one behind others, then use the Sword timing. A successful tap travels in a bent line to the target and deals 2 damage; a miss flies straight past for 0. |
| **Fireball** | Ball | 1 | Hits and ignites only the targeted enemy with 2 turns of Burn. It deals no direct damage. |
| **Focus** | Strategies | 0 | Trades the rest of your turn for 1 SP (capped at 3) and ends your turn immediately. |
| **Infect** | Sword | 1 | Closest enemy only. Uses the Sword timing. A successful tap deals 2 damage and inflicts 2 turns of Poison; a miss deals 1 and applies no Poison. |

There are still no decks, hands, draw piles, or card shops. Move cards are simply extra buttons inside their category menu; Card Choice adds one as a starting card. The elite drop pool always includes all four starter-card options: with Card Choice only the chosen one is excluded because it is already owned, while Training Wheel and HP+ can find all four.

## How a run works

1. **Build your loadout.** All classes start at 15 HP, carry one revive per run that they can choose to use when downed, and have a unique class ability. Choose an affinity: No Affinity (+1% INTEL), Fire (Extra Fire), Poison (Venom) or Wind (Dodge). Then choose a doctrine (Training Wheel, HP+ or Card Choice), and — with Card Choice — one of four starting cards. Every operative can use free Sword and Ball basic attacks; Wraith replaces Ball with the free Launcher, Cipher's Strategies menu includes Defense Down, and Fire/Poison/Wind add their Strategy move to every class.
2. **Choose a route.** Each act is a parchment map of seven sectors with four lanes — red, orange, green and yellow — all leading to the boss. Red has three elites and no resting stops; yellow has no elites and is the safest; orange and green sit between them. The lanes criss-cross with intersections, and you can pick any node at each sector. Elite rooms contain either one lone elite or four regular enemies, and guarantee a gear choice and a move card when one is available. Safehouses heal or let you move on. Black Markets sell gear and healing.
3. **Fight with 2 moves per turn.** Open Ball/Launcher, Sword, Other or Strategies to choose a move. After your second move, the enemies act automatically. Sword, Ball and Launcher are free; most other special moves cost 1 SP; Dynamite costs 2 SP. **End Turn** or `E` still passes early.
4. **Block the incoming attacks.** When an enemy attacks, press SPACE or click/tap anywhere during its 1-second block window. Training Wheel reveals the window with a red `!`; without it the timing is hidden. A block avoids that action's attack damage, but not its non-damage debuffs.
5. **Get stronger.** Elite and boss fights offer gear choices; elites also drop move cards. Black Markets and events provide more gear, CRED, healing, or max HP. There are no decks or hands, and move cards are used directly from their category menu.
6. **Kill the boss and descend.** Bosses offer gear and INTEL. Clearing an act restores 20% of max HP and grants +5 INTEL. Survive all three acts to complete the run.

### Combat details

- **Moves and turns:** you get 2 moves each player turn, then the enemies act automatically. End Turn or `E` can pass early. Every move, including free basic attacks, uses one of those two moves.
- **Revive:** each run includes one revive, shown as a `REVIVE 1` badge on the player card. When HP reaches 0, combat pauses with a **Bleeding Out** choice: **SELF REVIVE** spends the revive, restores 50% of maximum HP and keeps the run going; **BLEED OUT** ends the run immediately and banks the INTEL earned so far. A lethal start-of-turn damage tick resumes the same player turn after reviving, while lethal enemy-phase damage ends that enemy phase and starts your next turn. The Emergency Beacon gear still triggers automatically first when owned, leaving the run revive choice available afterward.
- **Victory recovery:** winning any combat — skirmish, elite or boss — restores 1 HP automatically, up to max HP, before the reward screen appears. Ration Pack then adds its 4 HP on top; act-clear healing and safehouse healing still apply at their usual moments.
- **Route map:** the map is a parchment chart with a START flag, four colored lanes (red, orange, green and yellow), dense criss-cross links between lanes and a final boss seal. Red has three elites and no safehouses or shops; orange has two elites, one safehouse and one shop; green has one elite, two safehouses and one shop; yellow has no elites, two safehouses, two Black Markets and two anomalies. Nodes show their type, visited nodes turn green and available choices pulse gold; every lane converges on the boss.
- **SP:** max 3. Unspent SP is saved between battles. Each battle starts with your saved SP, or with the `startSp` from your gear if that is higher (Power Cell grants 1). SP also carries over turns, and you gain 1 SP at the start of turns 3, 5, 7… Sword, Ball, Launcher, Sword Toss and Focus cost 0 SP; Power Stab, Linebounce, Rocket Boots, Fireball, Infect, Extra Fire, Venom, Dodge and Defense Down cost 1 SP; Dynamite costs 2 SP. Focus ends your turn and grants 1 SP immediately.
- **Move menus:** Ball/Launcher, Sword, Other and Strategies each open a menu containing only the moves in that category. Selecting a targeted move then asks for a target when more than one enemy is alive; when only the closest enemy is eligible, only that enemy is highlighted and selectable. Starting and newly found move cards appear in their category menu, and affinity moves appear in Strategies. Extra Fire and Dodge can target yourself: click the glowing TARGET-marked hero.
- **Active blocking:** an enemy action that includes an attack shows a 1-second timed block window. Press SPACE or click/tap anywhere during the window to prevent all attack damage from that enemy action. Debuffs and other non-attack effects still apply. Instant-rush, stand-off rush and jump-slam enemies all use the same 1-second window. Training Wheel shows a red `!` above the hero only while the window is open; without the doctrine you can still block but must read the attack animation.
- **Ball:** deals 1 base damage on its first hit after a 1-second flight. Click during that flight to bounce it back, catch it, and throw it again; the second hit also deals 1 base damage. Vanguard, Ghost and Cipher use Ball; Wraith replaces it with the Launcher.
- **Launcher (Wraith):** shoulders the launcher, locks a reticle on the chosen target, then fires a rocket. The target takes 2 base damage; the nearest living enemy on each side takes 1 splash damage. Strength, Weak, Vulnerable, Defense Down and each target's Block apply to the hits. Costs 0 SP.
- **Sword:** the operative walks in with a sword, then a bar appears under them. Tap or click while the marker is in the green area for 3 base damage; otherwise the Sword deals 2. If you do not tap before the bar finishes, it resolves as a miss. Sword can only target the closest living enemy. Costs 0 SP.
- **Other (Dynamite):** the operative picks up a dynamite stick and aims. Spam left click or Space for 2 seconds. Each click or Space press adds 10% to the bar. Below 25% deals 1 base damage; 25–74% deals 2, 75–99% deals 3, and 100% deals 4. **Dynamite pierces Defense and Block**, so neither reduces its damage. Costs 2 SP.
- **Linebounce (move card):** hits every living enemy once, one after another, for 2 damage each. With one enemy left it only hits once. Costs 1 SP.
- **Power Stab (move card):** a Sword move whose green window is half as wide. It deals 3 on a successful tap and 2 otherwise, and can only target the closest living enemy. Costs 1 SP.
- **Rocket Boots (move card):** the operative wears both rocket boots, flies to the target, then kicks with the right boot for the attack. Uses Sword's green window. A successful tap deals 1 damage and inflicts 2 turns of Burn; a miss deals 0 and inflicts no Burn. Costs 1 SP.
- **Sword Toss (move card):** choose any enemy, including one behind others, then play the Sword timing minigame. A perfect tap sends the sword in a bent line through the air to the target for 2 damage; a miss sends it straight past the target for 0. Costs 0 SP.
- **Fireball (move card):** targets any enemy and hits and ignites only that target with 2 turns of Burn. It deals no direct damage. Costs 1 SP.
- **Focus (move card):** trade the rest of your turn for 1 SP (capped at 3). Focus ends your turn immediately. Costs 0 SP.
- **Affinities:** there are no weapons. **No Affinity** gives +1% INTEL, applied to combat INTEL and act-clear INTEL (internally tracked to two decimals). **Fire** adds Extra Fire, **Poison** adds Venom, and **Wind** adds Dodge to Strategies. Affinity moves are permanent for the run and available to every class.
- **Extra Fire (Fire affinity):** costs 1 SP and does **not** use one of your two moves. Choose any unit. It gains Extra Fire 1; that unit's next attack inflicts Burn for 3 turns on surviving targets. One stack is consumed when the attack triggers.
- **Venom (Poison affinity):** costs 1 SP and uses a move. It inflicts Poison for 2 turns on every living enemy. Poison deals 1 damage at the start of its turn and ignores Defense and Block.
- **Dodge (Wind affinity):** costs 1 SP and uses a move. Choose any unit. It gains Dodge 1 and is invincible to all damage until the end of the enemy phase. The hero plays a guard/dodge animation both when casting Dodge and when an enemy attack is dodged. Dodge expires at the end of that enemy phase.
- **Infect (move card):** closest enemy only. It uses the Sword timing. A perfect tap deals 2 damage and inflicts 2 turns of Poison; a miss deals 1 and applies no Poison. Costs 1 SP.
- **Strategies:** a menu for Cipher's Defense Down, your affinity move (Extra Fire, Venom or Dodge), and any owned Strategy cards such as Focus. Defense Down costs 1 SP and applies to every living enemy for 2 turns: each hit against an affected enemy deals +1 damage, and the status drops by 1 at the end of that enemy's turn. Other classes can use Strategies only when they own an affinity move or a Strategy card.
- **Defense:** Vanguard has 1 Defense, reducing each enemy attack hit by 1. Act II and Act III bosses also have 1 permanent Defense, reducing each incoming player attack hit by 1. Neither Defense stat reduces Burn, Poison, Toxin or Thorns ticks, and Dynamite and Poison pierce enemy Defense. **Defense Down** is the opposite effect for enemies: +1 damage per attack hit while active.
- **Strength** adds damage per action hit. **Dexterity** adds Block. **Weak** reduces attack damage; **Frail** reduces Block gained; **Vulnerable** increases damage taken; **Defense Down** adds +1 per hit. Base action damage is modified by these statuses.
- **Burn** deals exactly 1 damage at the end of the afflicted unit's turn, ignoring Block; its value is the remaining number of turns. **Poison** deals 1 damage at the start of the afflicted unit's turn, ignoring Defense and Block, for its remaining turns. Their status badges show damage per turn and remaining turns separately (for example, `Burn 1/turn · 3t`). **Toxin** deals its stacks at the start of the turn, ignoring Block.
- **Thorns** deals damage back when you take attack damage that gets through Block.
- Enemy base HP comes from the Enemy Index, then combat applies a global 1.5× HP multiplier. Enemy attack damage is multiplied by 0.7 (30% less); enemy Block gains and healing are not reduced. Enemy attack styles are instant rush, rush, and jump slam; all three have the same 1-second block window. Some enemy attacks also apply debuffs.
- **Boss reinforcements:** Act III bosses (Fear, Blackrock King, Hatred, Bubonic Plant and Toothy Deer) summon one random low-tier Act I regular every 4th combat turn. The summon happens after the boss's turn and appears in combat immediately, but it cannot attack until the next enemy phase. There is no summon cap; kill the boss to stop the reinforcements.
- Enemy intent is always visible in a speech bubble above each hostile. Hover or tap statuses, intents, and gear for full descriptions.
- Enemy attacks animate according to their style: instant rushers dash in immediately; standard rushers close part of the distance, pause at a stand-off, then rush; jump slammers leap up and crash down. Training Wheel shows the red `!` for the block window; a successful block shows a guard flash and floats `BLOCKED`.
- Full rules, status explanations, and tips are in the in-game **Field Manual**.

### Controls

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Start, continue or begin a new run | Title-screen **Play** / **New** tiles | — |
| Open a move menu | Click **Ball**/**Launcher**, **Sword**, **Other**, or **Strategies** in the top-left palette | — |
| Use a move | Pick a move inside that category's menu | — |
| Cipher's Defense Down / Focus / affinity move | Open **Strategies** and pick Defense Down, Focus, Extra Fire, Venom or Dodge | — |
| Target yourself | After choosing Extra Fire or Dodge, click the glowing **TARGET**-marked hero | — |
| **Block an enemy attack** | Click/tap anywhere during the block window | `Space` |
| Ball action command | Click while the ball is in flight to bounce it back for a second hit | — |
| Launcher | Pick **Launcher** from the Launcher menu, then choose a target; the rocket fires automatically | — |
| Sword / Power Stab / Infect command | Tap/click when the marker is in the green area | — |
| Sword Toss command | Tap/click when the marker is in the green area; the sword is thrown at the selected enemy | — |
| Rocket Boots command | Tap/click when the marker is in the green area | — |
| Linebounce | Pick **Linebounce** from the Ball menu; it hits every living enemy in sequence | — |
| Fireball | Pick **Fireball** from the Ball menu, then choose any enemy; it ignites only that target | — |
| Focus | Pick **Focus** from the Strategies menu; it ends the turn and grants 1 SP | — |
| Dynamite action command | Spam left click or Space while the bar is active | `Space` |
| Choose a target | Click an enemy after choosing a targeted move (when more than one enemy is alive). Sword, Power Stab and Infect only allow the closest living enemy; Sword Toss can choose any enemy. | — |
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
# Engine test suite (146 tests)
node tests/run-tests.js

# Heuristic bot smoke run: 1,000 full runs across classes/affinities/doctrines
node tests/sim.js 1000
```

The engine tests cover map generation constraints, four-lane guarantees, deterministic seeds, the 115-enemy roster and its HP/boss filter, every enemy move and boss phase, boss pools, enemy HP and attack balance multipliers, act-based boss Defense, Dynamite Defense/Block piercing, Act III boss summons and low-tier pools, elite rooms containing either one elite or four normals, the four affinities and their Strategies moves, Extra Fire attack triggers, Venom/Poison Defense piercing, Dodge invincibility and expiry, the self-revive/bleed-out choice, start-of-turn revive resumption and Emergency Beacon ordering, the 1 HP post-battle recovery, any-unit/self targeting, INTEL scaling for No Affinity, class action palettes and restrictions, class 15 HP, Vanguard Defense, Ghost's first-hit bonus, Cipher's Defense Down, Wraith's Launcher and splash geometry, staged Ball first-hit/bounce resolution (including the 1-damage second hit), Sword and Power Stab closest-target rules, Sword Toss and Fireball any-target rules, Fireball single-target Burn, SP saving between battles, starting values/regen/action costs, the two-move cap, SP category menus and move-card ownership, the Strategies menu, Linebounce/Power Stab/Rocket Boots/Sword Toss/Fireball/Focus/Infect, elite move drops and claims, starter-card elite pools after every doctrine choice, starting cards, the three doctrines, the Burn rework and new Poison timing, staged enemy turns, block windows and blocked attack semantics, enemy attack styles and previews, extra enemy debuffs, action outcomes and damage rules, targeting, status timing, affinity/doctrine/gear bonuses, gear rewards, the shop, safehouses, events, act transitions, win/loss endings, meta progression, sprite generation, and the attack events used by the combat animation layer.

The simulation bot plays complete runs using base actions, affinity moves and unlocked move cards, with perfect action-command execution and perfect blocking. In a 1,000-run sample it won 999 runs (99.9%) with zero crashes and unlocked 6,750 move cards; it is maintained as a crash/smoke check rather than a balance benchmark. Because it blocks every attack, the win rate is not a human difficulty estimate. A human player still has to time the commands and blocks, manage SP, and choose when to use affinity moves and move cards.

A GitHub Actions workflow runs both checks on every push and pull request.

### Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | Static shell; loads the game scripts, theme, and bundled fonts. |
| `js/util.js` | Deterministic seeded RNG and shared helpers. |
| `js/actions.js` | Base actions, SP costs, starting and elite move cards, class restrictions, and category-menu lookup. |
| `js/enemies.js` | The filtered Block Tales enemy roster (names/HP), original move patterns, boss phases, pools, and encounter tables. |
| `js/content.js` | Classes, affinities, doctrines, gear, events, acts, and UI metadata. |
| `js/engine.js` | Pure game engine: run creation, four-lane route maps, the self-revive/bleed-out choice, SP combat, staged enemy turns and blocking, new cards and Poison, move-card drops, timed action resolution, rewards, shop, events, meta. |
| `js/sprites.js` | Original blocky side-view enemy sprites generated as inline SVG, plus the shared inline-SVG frame for the reference player avatar. |
| `js/audio.js` | Procedural Web Audio sound effects (no audio files). |
| `js/ui.js` | Rendering, input handling, action animations and command bars, modals, feedback, and save/continue flow. |
| `js/main.js` | Boot. |
| `css/style.css` | Base page structure and component layout. |
| `css/pixel.css` | Pixel-adventure theme: bright forest chrome, action palette, command bars, character HUD, stage, sprites, and responsive rules. |
| `assets/cards/` | Supplied reference card icons for Power Stab, Sword Toss, Infect, Fireball, Focus, Extra Fire / Fire Affinity, Poison Affinity, Venom, Dodge and Wraith's Launcher. |
| `assets/player-noob.png` | Cropped, transparent-background reference noob avatar used for every operative. |
| `assets/retro-forest.png` | Original 360×225 retro pixel forest backdrop with round trees; the CSS upscales it with crisp pixels and adds subtle scanlines. |
| `assets/fonts/` | Bundled Press Start 2P and Pixelify Sans fonts plus their OFL licenses. |
| `tests/` | Node test suite and run simulator. |
| `tools/serve.js` | Tiny zero-dependency local static server. |
| `docs/screenshots/` | Images used in this README. |

## Inspiration, originality, and credits

- **Inspiration:** RECON is inspired by RENPŌ's structure — choosing a class, an affinity, and a doctrine; spending a combat resource; building DEF; and fighting through roguelike acts. Its enemy roster draws on the [Block Tales Enemy Index](https://block-tales.fandom.com/wiki/Enemy_Index). This is a fan-made project and is **not affiliated with, endorsed by, or connected to** Igblu Studio, Roblox, or the creators of Block Tales.
- **Enemy data:** Enemy names and base HP values are sourced from the Block Tales Enemy Index; the page lists 121 entries, from which this project keeps the 115 at 51 base HP or below. Combat applies the 1.5× HP and 0.7× attack-damage balance multipliers. Entries above 51 HP are omitted. The filtered names/base HP and the index-source labels used for matching are recorded in `js/enemies.js`.
- **Visual direction:** The bright, blocky pixel-RPG look and the classic noob player avatar draw on classic Roblox adventures such as Block Tales. The top-left category palette is based on a layout reference supplied by the project owner and redrawn with original icons. Beyond the card icons supplied by the project owner, no official Block Tales sprites, logos, textures, fonts, or audio are included; all enemy sprites and move patterns are original RECON interpretations.
- **Original content:** All action mechanics, gear, events, UI, icons, enemy and boss sprites, move patterns, terrain, sound effects, and code in this repository are original to this project, apart from the enemy names/HP noted above, the player avatar, and the card icons supplied as reference images by the project owner.
- **Fonts:** [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) and [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) are bundled under the [SIL Open Font License 1.1](assets/fonts/OFL-PressStart2P.txt). The license files are [OFL-PressStart2P.txt](assets/fonts/OFL-PressStart2P.txt) and [OFL-PixelifySans.txt](assets/fonts/OFL-PixelifySans.txt).
- **Engine/art:** The interface uses CSS and inline SVG. Enemy sprites are generated by `js/sprites.js`; the player avatar is a cropped reference image in `assets/player-noob.png`; the forest backdrop is an original low-resolution pixel illustration in `assets/retro-forest.png`; the ten supplied card icons live in `assets/cards/`. Sound effects are generated procedurally at runtime.

## License

Code and original content are released under the [MIT License](LICENSE). The bundled fonts remain under the SIL Open Font License 1.1.
