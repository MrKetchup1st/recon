/* RECON — run content: classes, affinities, doctrines, gear, events, acts. */
(function (global) {
  'use strict';
  const R = (global.Recon = global.Recon || {});

  R.acts = [
    { name: 'The Perimeter', tag: 'ACT I', blurb: 'Outer docks and patrol corridors. The gate is ahead.', hue: '#58e6d9' },
    { name: 'The Interior', tag: 'ACT II', blurb: 'Habitation decks and security hubs. Trust nothing that hums.', hue: '#f5b642' },
    { name: 'The Core', tag: 'ACT III', blurb: 'The control spire. End this.', hue: '#ff5d6c' }
  ];

  /* Enemy base HP and attack values come from the Block Tales Enemy Index.
   * Combat applies one global enemy balance multiplier on top: every enemy
   * gets 50% more HP and deals 30% less attack damage. The per-act scaffold is
   * left at 1 so later acts do not stack extra scaling on this baseline. */
  R.actScaling = [
    { hp: 1, dmg: 1 },
    { hp: 1, dmg: 1 },
    { hp: 1, dmg: 1 }
  ];
  R.enemyBalance = {
    hpMult: 1.5,
    damageMult: 0.7
  };

  R.classes = {
    vanguard: {
      id: 'vanguard', name: 'Vanguard', role: 'The wall', glyph: 'V', color: '#f5b642', hp: 15, unlockCost: 0,
      blurb: 'Hold the corridor. Let them break on you.',
      passive: { name: 'Bulwark', desc: 'Defense 1 — every incoming hit deals 1 less damage.' },
      defense: 1
    },
    ghost: {
      id: 'ghost', name: 'Ghost', role: 'The opening', glyph: 'G', color: '#4fe3d0', hp: 15, unlockCost: 0,
      blurb: 'Be somewhere else when the shooting starts.',
      passive: { name: 'Predator', desc: 'The first hit of each fight deals +2 damage.' },
      firstHitBonus: 2
    },
    cipher: {
      id: 'cipher', name: 'Cipher', role: 'The amplifier', glyph: 'C', color: '#7dd3fc', hp: 15, unlockCost: 25,
      blurb: 'Every system has a seam. Find it.',
      passive: { name: 'Defense Down', desc: 'Strategies: apply Defense Down to all enemies for 2 turns. They take +1 damage per hit.' },
      strategyAction: 'defense_down'
    },
    wraith: {
      id: 'wraith', name: 'Wraith', role: 'The long rot', glyph: 'W', color: '#a78bfa', hp: 15, unlockCost: 50,
      blurb: 'Patience is a tool. So is time.',
      passive: { name: 'Launcher', desc: 'Ball is replaced by the free Launcher: 2 damage to the target, 1 damage to the closest enemy on each side.' },
      ballAction: 'launcher'
    }
  };

  /* The four affinities replace weapons. None is deliberately small: it
   * grants +1% INTEL on every completed run. The elemental affinities each
   * add a permanent Strategy move for the whole run. */
  R.affinities = {
    none: {
      id: 'none', name: 'No Affinity', glyph: '∅', color: '#9aa7b4',
      bonus: 'No elemental power. Every completed run banks 1% more INTEL.',
      intelMult: 1.01
    },
    fire: {
      id: 'fire', name: 'Fire Affinity', glyph: '♨', color: '#ff8f5a',
      art: 'assets/cards/extra-fire.png',
      bonus: 'Strategies: Extra Fire (1 SP). Give any unit Extra Fire 1; its next attack inflicts Burn for 3 turns. Extra Fire does not use a move.',
      strategyAction: 'extra_fire'
    },
    poison: {
      id: 'poison', name: 'Poison Affinity', glyph: '☣', color: '#7bc96f',
      art: 'assets/cards/poison-affinity.png',
      bonus: 'Strategies: Venom (1 SP). Inflict 2 turns of Poison on every enemy. Poison ignores Defense and Block.',
      strategyAction: 'venom'
    },
    wind: {
      id: 'wind', name: 'Wind Affinity', glyph: '≋', color: '#7dd3fc',
      bonus: 'Strategies: Dodge (1 SP). Give any unit Dodge 1 for one turn, making it invincible to damage until the end of the enemy phase.',
      strategyAction: 'dodge'
    }
  };
  R.affinityIds = Object.keys(R.affinities);

  R.doctrines = {
    training_wheel: {
      id: 'training_wheel', name: 'Training Wheel', glyph: '!', color: '#ff6b5a',
      bonus: 'Shows a red ! above you during each block window. The prompt hides while Dodge 1 already protects you. Blocking also works without it, but the timing is hidden.',
      blockIndicator: true
    },
    hp_plus: {
      id: 'hp_plus', name: 'HP+', glyph: '♥', color: '#f5b642',
      bonus: 'Gain 10 additional max HP.',
      maxHp: 10
    },
    card_choice: {
      id: 'card_choice', name: 'Card Choice', glyph: '✦', color: '#4fe3d0',
      bonus: 'Choose 1 of 4 starting move cards: Sword Toss, Fireball, Focus, or Infect. The other three remain in the elite move-card pool.',
      startingCard: true
    }
  };
  R.starterCardIds = ['sword_toss', 'fireball', 'focus', 'infect'];

  R.gear = [
    { id: 'ration', name: 'Ration Pack', rarity: 'common', postCombatHeal: 4, desc: 'Heal 4 extra HP after each combat; every victory also restores the standard 1 HP.' },
    { id: 'plating', name: 'Reinforced Plating', rarity: 'common', startBlock: 3, desc: 'Start each combat with 3 Block.' },
    { id: 'powercell', name: 'Power Cell', rarity: 'common', startSp: 1, desc: 'Start each combat with 1 additional SP.' },
    { id: 'ledger', name: 'Lucky Ledger', rarity: 'common', shopDiscount: 0.2, desc: 'Shop prices are 20% lower.' },
    { id: 'cache', name: 'Munitions Cache', rarity: 'common', creditMult: 1.25, desc: 'Gain 25% more CRED from combat.' },
    { id: 'stim', name: 'Stim Injector', rarity: 'uncommon', startStrength: 1, desc: 'Start each combat with 1 Strength.' },
    { id: 'dampener', name: 'Kinetic Dampener', rarity: 'uncommon', startDexterity: 1, desc: 'Start each combat with 1 Dexterity.' },
    { id: 'thorn', name: 'Thorn Weave', rarity: 'uncommon', startThorns: 2, desc: 'Start each combat with 2 Thorns.' },
    { id: 'stims', name: 'Combat Stims', rarity: 'uncommon', startRegen: 1, desc: 'Start each combat with 1 Regen.' },
    { id: 'beacon', name: 'Emergency Beacon', rarity: 'rare', beacon: true, desc: 'Once per run, survive a killing blow with 25% HP.' }
  ];
  R.gearById = {};
  R.gear.forEach(function (g) { R.gearById[g.id] = g; });

  R.events = [
    {
      id: 'wreck', title: 'Wreckage',
      body: 'A courier skiff lies split open across the deck. Its cargo manifest is still blinking.',
      choices: [
        { label: 'Strip the cargo bay', effects: [{ op: 'credits', value: 30 }], text: 'You load a crate of requisition chips.' },
        { label: 'Search the cockpit', effects: [{ op: 'addRandomGear', count: 1 }], text: 'A salvageable module survives the crash. You take what you can use.' },
        { label: 'Leave it', effects: [], text: 'You fade back into the dark.' }
      ]
    },
    {
      id: 'beacon', title: 'Distress Beacon',
      body: 'A cracked distress beacon chirps from a service duct. Someone is either very lost or very patient.',
      choices: [
        { label: 'Trace the signal', effects: [{ op: 'credits', value: 30 }, { op: 'loseHp', value: 4 }], text: 'You follow the chirp to a supply drop and pay for it in scrapes.' },
        { label: 'Answer the call', effects: [{ op: 'heal', value: 12 }], text: 'A relay drone patches you up before dissolving into static.' },
        { label: 'Break it', effects: [], text: 'Silence.' }
      ]
    },
    {
      id: 'broker', title: 'The Broker',
      body: 'A faceless fixer waits in a dead-end corridor, surrounded by crates that hum faintly.',
      choices: [
        { label: 'Buy the sealed case (60 CRED)', requireCredits: 60, effects: [{ op: 'credits', value: -60 }, { op: 'addRandomGear', count: 1 }], text: 'The fixer slides a humming case across the floor, then is simply gone.' },
        { label: 'Buy the data core (35 CRED)', requireCredits: 35, effects: [{ op: 'credits', value: -35 }, { op: 'maxHp', value: 4 }], text: 'The data core rewrites your suit firmware. You feel tougher.' },
        { label: 'Walk away', effects: [], text: 'You keep your credits. The fixer keeps their smile.' }
      ]
    },
    {
      id: 'reactor', title: 'Unstable Reactor',
      body: 'A maintenance reactor is venting heat. The readouts are... optimistic.',
      choices: [
        { label: 'Harvest the core', effects: [{ op: 'loseHp', value: 8 }, { op: 'addRandomGear', count: 1 }], text: 'You wrench a scorched module free. It still works.' },
        { label: 'Vent the coolant', effects: [{ op: 'heal', value: 10 }], text: 'Coolant floods the corridor. You breathe easier.' },
        { label: 'Leave it', effects: [], text: 'You leave the reactor to its slow catastrophe.' }
      ]
    },
    {
      id: 'probe', title: 'Fallen Probe',
      body: 'A survey probe lies half-buried in the bulkhead, its memory core still warm.',
      choices: [
        { label: 'Pull the memory core', effects: [{ op: 'addRandomGear', count: 1 }], text: 'One rare module was still intact in its final packet.' },
        { label: 'Strip it for parts', effects: [{ op: 'credits', value: 40 }], text: 'The armor plates fetch a good price.' },
        { label: 'Leave it', effects: [], text: 'You mark the position and move on.' }
      ]
    },
    {
      id: 'shrine', title: 'Signal Shrine',
      body: 'A tangle of antennae thrums with a rhythm that feels almost like breathing.',
      choices: [
        { label: 'Listen', effects: [{ op: 'maxHp', value: 4 }, { op: 'heal', value: 4 }], text: 'The rhythm settles behind your ribs.' },
        { label: 'Take the power cell', effects: [{ op: 'credits', value: 25 }], text: 'You pocket a still-warm cell.' },
        { label: 'Pass by', effects: [], text: 'You have heard enough strange signals for one day.' }
      ]
    },
    {
      id: 'scout', title: 'Wounded Scout',
      body: 'A recon scout slumps against a bulkhead, suit leaking oxygen. They wink at you.',
      choices: [
        { label: 'Patch them up (15 CRED)', requireCredits: 15, effects: [{ op: 'credits', value: -15 }, { op: 'maxHp', value: 3 }, { op: 'heal', value: 6 }], text: 'The scout repays you with a steadying dose and a spare ration.' },
        { label: 'Take their supplies', effects: [{ op: 'credits', value: 25 }, { op: 'loseHp', value: 4 }], text: 'You walk away heavier. They do not.' },
        { label: 'Keep moving', effects: [], text: 'You leave them their choices.' }
      ]
    }
  ];

  R.doctrineIds = Object.keys(R.doctrines);
  R.classIds = Object.keys(R.classes);

  R.statusInfo = {
    strength: { name: 'Strength', debuff: false, desc: 'Attacks deal +N damage per hit.' },
    dexterity: { name: 'Dexterity', debuff: false, desc: 'Gain +N Block whenever you gain Block.' },
    vulnerable: { name: 'Vulnerable', debuff: true, desc: 'Takes 50% more damage. Drops by 1 at the end of its turn.' },
    defenseDown: { name: 'Defense Down', debuff: true, desc: 'Takes +1 damage per hit. Drops by 1 at the end of its turn.' },
    weak: { name: 'Weak', debuff: true, desc: 'Deals 25% less attack damage. Drops by 1 at the end of its turn.' },
    frail: { name: 'Frail', debuff: true, desc: 'Gains 25% less Block. Drops by 1 at the end of its turn.' },
    burn: { name: 'Burn', debuff: true, desc: 'At the end of its turn, takes 1 damage (ignores Block), then drops by 1. The number is its remaining turns.' },
    poison: { name: 'Poison', debuff: true, desc: 'At the start of its turn, takes 1 damage (ignores Block), then drops by 1. The number is its remaining turns.' },
    toxin: { name: 'Toxin', debuff: true, desc: 'At the start of its turn, takes N damage (ignores Block), then drops by 1.' },
    regen: { name: 'Regen', debuff: false, desc: 'At the end of its turn, heals N HP, then drops by 1.' },
    thorns: { name: 'Thorns', debuff: false, desc: 'When hit by an attack that deals HP damage, deals N damage back, ignoring Block.' },
    extraFire: { name: 'Extra Fire', debuff: false, desc: 'The next attack made by this unit inflicts Burn for 3 turns. One stack is consumed when it triggers.' },
    dodge: { name: 'Dodge', debuff: false, desc: 'Invincible to all damage until the end of the enemy phase.' }
  };

  R.powerInfo = {
    bulwark: { name: 'Bulwark Protocol', desc: 'Start of turn: gain N Block.' },
    shadowStep: { name: 'Shadow Step', desc: 'When you play an Attack: gain N Block.' },
    cuts: { name: 'Thousand Cuts', desc: 'When you play an Attack: deal N damage to a random enemy.' },
    drones: { name: 'Drones', desc: 'Start of turn: deal N damage to a random enemy.' },
    overwatch: { name: 'Overwatch', desc: 'End of turn: deal N damage to a random enemy.' },
    plague: { name: 'Plague Bearer', desc: 'Start of turn: apply N Toxin to all enemies.' }
  };

  R.keywordInfo = {
    block: { label: 'Block', desc: 'Absorbs incoming attack damage. Removed at the start of your next turn.' },
    damage: { label: 'Damage', desc: 'Reduces HP. Block absorbs damage before HP unless an effect ignores Block.' },
    burn: { label: 'Burn', desc: 'At the end of its turn, takes 1 damage, ignoring Block, then drops by 1. The number is its remaining turns.' },
    poison: { label: 'Poison', desc: 'At the start of its turn, takes 1 damage, ignoring Block, then drops by 1. The number is its remaining turns.' },
    toxin: { label: 'Toxin', desc: 'At the start of its turn, takes damage equal to its stacks, ignoring Block, then drops by 1.' },
    vulnerable: { label: 'Vulnerable', desc: 'Takes 50% more damage. Drops by 1 at the end of its turn.' },
    defenseDown: { label: 'Defense Down', desc: 'Takes +1 damage per hit. Drops by 1 at the end of its turn.' },
    weak: { label: 'Weak', desc: 'Deals 25% less attack damage. Drops by 1 at the end of its turn.' },
    frail: { label: 'Frail', desc: 'Gains 25% less Block. Drops by 1 at the end of its turn.' },
    strength: { label: 'Strength', desc: 'Attacks deal +1 damage per hit for each stack.' },
    dexterity: { label: 'Dexterity', desc: 'Each stack adds +1 Block whenever you gain Block.' },
    thorns: { label: 'Thorns', desc: 'When hit by an attack that deals HP damage, deals damage back equal to its stacks, ignoring Block.' },
    regen: { label: 'Regen', desc: 'At the end of its turn, heals HP equal to its stacks, then drops by 1.' },
    extraFire: { label: 'Extra Fire', desc: 'The next attack made by this unit inflicts Burn for 3 turns. One stack is consumed when it triggers.' },
    dodge: { label: 'Dodge', desc: 'Invincible to all damage until the end of the enemy phase.' },
    sp: { label: 'SP', desc: 'Special points spent on moves. Max 3. SP carries over between turns and battles: each battle starts with your saved SP, or your gear starting SP if higher. Sword, Ball, Sword Toss and Focus cost 0; most special moves cost 1; Dynamite costs 2. Gain 1 SP at the start of every second turn after the first.' },
    heal: { label: 'Heal', desc: 'Restores HP, up to your maximum HP.' },
    hp: { label: 'HP', desc: 'Health points. A unit is defeated when its HP reaches 0.' },
    revive: { label: 'Revive', desc: 'Each run includes one revive. When your HP reaches 0, choose to self revive at 50% maximum HP or bleed out and end the run. Emergency Beacon still triggers first if owned.' },
    debuff: { label: 'Debuff', desc: 'A negative status such as Weak, Vulnerable, Frail, Defense Down, Burn, Poison or Toxin.' }
  };

  R.nodeInfo = {
    combat: { label: 'Skirmish', code: 'SKM', glyph: '⚔', desc: 'A hostile patrol blocks the route.' },
    elite: { label: 'Elite', code: 'ELT', glyph: '☠', desc: 'A dangerous elite-rank target. Elite rooms contain either one elite or four regular enemies, never a mixed group. Guarantees gear and, when possible, an unowned move card, including the four starter-card options.' },
    rest: { label: 'Safehouse', code: 'SAF', glyph: '✚', desc: 'Heal or move on.' },
    shop: { label: 'Black Market', code: 'MKT', glyph: '$', desc: 'Spend CRED on gear and healing.' },
    event: { label: 'Anomaly', code: 'ANM', glyph: '?', desc: 'Something unexpected.' },
    boss: { label: 'Boss', code: 'BOS', glyph: '♛', desc: 'The act guardian.' }
  };

  R.mapLanes = [
    {
      id: 'danger', label: 'Red Route', color: '#c84335', risk: 'Danger',
      blurb: 'Three elites and no safehouses or shops.'
    },
    {
      id: 'orange', label: 'Orange Route', color: '#d9862e', risk: 'Contested',
      blurb: 'Two elites, one safehouse, one shop and one anomaly.'
    },
    {
      id: 'green', label: 'Green Route', color: '#4f9a45', risk: 'Balanced',
      blurb: 'One elite, two safehouses, one shop and one anomaly.'
    },
    {
      id: 'safe', label: 'Yellow Route', color: '#e4b23f', risk: 'Safest',
      blurb: 'No elites, with two safehouses, two shops and two anomalies.'
    }
  ];

  R.rarityInfo = {
    basic: { label: 'Basic', color: '#8a98ad' },
    common: { label: 'Common', color: '#b9c4d6' },
    uncommon: { label: 'Uncommon', color: '#4fe3d0' },
    rare: { label: 'Rare', color: '#ffb84d' },
    status: { label: 'Status', color: '#8a98ad' }
  };

  R.defaultMeta = function () {
    return { intel: 0, unlocked: ['vanguard', 'ghost'], runs: 0, wins: 0, bestAct: 0 };
  };
})(typeof window !== 'undefined' ? window : globalThis);
