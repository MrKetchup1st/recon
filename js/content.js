/* RECON — run content: classes, weapons, doctrines, gear, events, acts. */
(function (global) {
  'use strict';
  const R = (global.Recon = global.Recon || {});

  R.acts = [
    { name: 'The Perimeter', tag: 'ACT I', blurb: 'Outer docks and patrol corridors. The gate is ahead.', hue: '#58e6d9' },
    { name: 'The Interior', tag: 'ACT II', blurb: 'Habitation decks and security hubs. Trust nothing that hums.', hue: '#f5b642' },
    { name: 'The Core', tag: 'ACT III', blurb: 'The control spire. End this.', hue: '#ff5d6c' }
  ];

  /* Later acts harden every hostile: HP and damage/Block scale on top of
   * their own stat blocks, keeping the relative feel of each enemy. */
  R.actScaling = [
    { hp: 1.0, dmg: 1.0 },
    { hp: 1.14, dmg: 1.14 },
    { hp: 1.28, dmg: 1.28 }
  ];

  R.classes = {
    vanguard: {
      id: 'vanguard', name: 'Vanguard', role: 'The wall', glyph: 'V', color: '#f5b642', hp: 80, unlockCost: 0,
      blurb: 'Hold the corridor. Let them break on you.',
      passive: { name: 'Bulwark', desc: 'Start each combat with 3 Block.' },
      startBlock: 3,
      deck: { strike: 4, guard: 4, shield_bash: 1, bulwark_protocol: 1 }
    },
    ghost: {
      id: 'ghost', name: 'Ghost', role: 'The knife', glyph: 'G', color: '#4fe3d0', hp: 72, unlockCost: 0,
      blurb: 'Be somewhere else when the shooting starts.',
      passive: { name: 'Predator', desc: 'The first Attack you play each turn deals +3 damage.' },
      firstAttackBonus: 3,
      deck: { strike: 4, guard: 3, evade: 2, backstab: 1 }
    },
    cipher: {
      id: 'cipher', name: 'Cipher', role: 'The amplifier', glyph: 'C', color: '#7dd3fc', hp: 58, unlockCost: 25,
      blurb: 'Every system has a seam. Find it.',
      passive: { name: 'Scan', desc: 'At the start of combat, apply 1 Vulnerable to all enemies.' },
      startVulnerableAll: 1,
      deck: { strike: 3, guard: 3, fault_line: 2, firewall: 1, overclock: 1 }
    },
    wraith: {
      id: 'wraith', name: 'Wraith', role: 'The long rot', glyph: 'W', color: '#a78bfa', hp: 64, unlockCost: 50,
      blurb: 'Patience is a weapon. So is time.',
      passive: { name: 'Siphon', desc: 'Whenever one of your cards applies a debuff, gain 1 Block.' },
      siphonBlock: 1,
      deck: { strike: 3, guard: 3, toxin_dart: 2, ember: 1, ashen_veil: 1 }
    }
  };

  R.weapons = {
    knife: {
      id: 'knife', name: 'Vibroknife', glyph: '◢', color: '#4fe3d0',
      bonus: 'Draw 1 extra card on your first turn each combat.',
      card: 'quickdraw', firstTurnDraw: 1
    },
    rifle: {
      id: 'rifle', name: 'Rail Rifle', glyph: '⌖', color: '#f5b642',
      bonus: 'Start each combat with 1 Strength.',
      card: 'burst_fire', startStrength: 1
    },
    breacher: {
      id: 'breacher', name: 'Breach Shotgun', glyph: '▰', color: '#ff8f5a',
      bonus: 'Gain 8 additional max HP.',
      card: 'point_blank', maxHp: 8
    }
  };

  R.doctrines = {
    breach: {
      id: 'breach', name: 'Assault Doctrine', glyph: '✦', color: '#ff8f5a',
      bonus: 'Start each combat with 1 Strength.',
      card: 'breach_charge', startStrength: 1
    },
    bastion: {
      id: 'bastion', name: 'Bastion Doctrine', glyph: '✚', color: '#f5b642',
      bonus: 'Start each combat with 4 Block.',
      card: 'bastion_field', startBlock: 4
    },
    phantom: {
      id: 'phantom', name: 'Phantom Doctrine', glyph: '◌', color: '#4fe3d0',
      bonus: 'Draw 1 extra card on your first turn each combat.',
      card: 'ghost_round', firstTurnDraw: 1
    }
  };

  R.gear = [
    { id: 'visor', name: 'Tactical Visor', rarity: 'common', firstTurnDraw: 1, desc: 'Draw 1 extra card on your first turn each combat.' },
    { id: 'ration', name: 'Ration Pack', rarity: 'common', postCombatHeal: 4, desc: 'Heal 4 HP after each combat.' },
    { id: 'plating', name: 'Reinforced Plating', rarity: 'common', startBlock: 3, desc: 'Start each combat with 3 Block.' },
    { id: 'powercell', name: 'Power Cell', rarity: 'common', firstTurnEnergy: 1, desc: 'Gain 1 additional NRG on the first turn of each combat.' },
    { id: 'ledger', name: 'Lucky Ledger', rarity: 'common', shopDiscount: 0.2, desc: 'Shop prices are 20% lower.' },
    { id: 'cache', name: 'Munitions Cache', rarity: 'common', creditMult: 1.25, desc: 'Gain 25% more CRED from combat.' },
    { id: 'stim', name: 'Stim Injector', rarity: 'uncommon', startStrength: 1, desc: 'Start each combat with 1 Strength.' },
    { id: 'dampener', name: 'Kinetic Dampener', rarity: 'uncommon', startDexterity: 1, desc: 'Start each combat with 1 Dexterity.' },
    { id: 'grenade', name: 'Frag Grenade', rarity: 'uncommon', startDamage: 6, desc: 'Start each combat by dealing 6 damage to all enemies.' },
    { id: 'manual', name: 'Field Manual', rarity: 'uncommon', extraCardChoice: 1, desc: 'Card rewards offer 1 additional choice.' },
    { id: 'thorn', name: 'Thorn Weave', rarity: 'uncommon', startThorns: 2, desc: 'Start each combat with 2 Thorns.' },
    { id: 'stims', name: 'Combat Stims', rarity: 'uncommon', startRegen: 1, desc: 'Start each combat with 1 Regen.' },
    { id: 'neural', name: 'Neural Link', rarity: 'rare', firstTurnDraw: 2, desc: 'Draw 2 extra cards on your first turn each combat.' },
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
        { label: 'Search the cockpit', effects: [{ op: 'addRandomCard', rarity: 'uncommon', count: 1 }], text: 'A field manual survives the crash. You take what you can use.' },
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
        { label: 'Buy the data core (35 CRED)', requireCredits: 35, effects: [{ op: 'credits', value: -35 }, { op: 'upgradeRandom', count: 2 }], text: 'Two of your cards hum as their firmware rewrites itself.' },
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
        { label: 'Pull the memory core', effects: [{ op: 'addRandomCard', rarity: 'rare', count: 1 }], text: 'One rare technique was still intact in its final packet.' },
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
  R.weaponIds = Object.keys(R.weapons);
  R.classIds = Object.keys(R.classes);

  R.statusInfo = {
    strength: { name: 'Strength', debuff: false, desc: 'Attacks deal +N damage per hit.' },
    dexterity: { name: 'Dexterity', debuff: false, desc: 'Gain +N Block whenever you gain Block.' },
    vulnerable: { name: 'Vulnerable', debuff: true, desc: 'Takes 50% more damage. Drops by 1 at the end of its turn.' },
    weak: { name: 'Weak', debuff: true, desc: 'Deals 25% less attack damage. Drops by 1 at the end of its turn.' },
    frail: { name: 'Frail', debuff: true, desc: 'Gains 25% less Block. Drops by 1 at the end of its turn.' },
    burn: { name: 'Burn', debuff: true, desc: 'At the end of its turn, takes N damage (ignores Block), then drops by 1.' },
    toxin: { name: 'Toxin', debuff: true, desc: 'At the start of its turn, takes N damage (ignores Block), then drops by 1.' },
    regen: { name: 'Regen', debuff: false, desc: 'At the end of its turn, heals N HP, then drops by 1.' },
    thorns: { name: 'Thorns', debuff: false, desc: 'When hit by an attack that deals HP damage, deals N damage back, ignoring Block.' }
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
    attack: { label: 'Attack', desc: 'An Attack card. Effects that trigger when you play an Attack only count these cards.' },
    block: { label: 'Block', desc: 'Absorbs incoming attack damage. Removed at the start of your next turn.' },
    damage: { label: 'Damage', desc: 'Reduces HP. Block absorbs damage before HP unless an effect ignores Block.' },
    exhaust: { label: 'Exhaust', desc: 'Removed from play for the rest of combat.' },
    burn: { label: 'Burn', desc: 'At the end of its turn, takes damage equal to its stacks, ignoring Block, then drops by 1.' },
    toxin: { label: 'Toxin', desc: 'At the start of its turn, takes damage equal to its stacks, ignoring Block, then drops by 1.' },
    vulnerable: { label: 'Vulnerable', desc: 'Takes 50% more damage. Drops by 1 at the end of its turn.' },
    weak: { label: 'Weak', desc: 'Deals 25% less attack damage. Drops by 1 at the end of its turn.' },
    frail: { label: 'Frail', desc: 'Gains 25% less Block. Drops by 1 at the end of its turn.' },
    strength: { label: 'Strength', desc: 'Attacks deal +1 damage per hit for each stack.' },
    dexterity: { label: 'Dexterity', desc: 'Each stack adds +1 Block whenever you gain Block.' },
    thorns: { label: 'Thorns', desc: 'When hit by an attack that deals HP damage, deals damage back equal to its stacks, ignoring Block.' },
    regen: { label: 'Regen', desc: 'At the end of its turn, heals HP equal to its stacks, then drops by 1.' },
    draw: { label: 'Draw', desc: 'Draw cards from your draw pile into your hand.' },
    nrg: { label: 'NRG', desc: 'The energy used to play cards. Refills to 3 at the start of your turn.' },
    heal: { label: 'Heal', desc: 'Restores HP, up to your maximum HP.' },
    hp: { label: 'HP', desc: 'Health points. A unit is defeated when its HP reaches 0.' },
    unplayable: { label: 'Unplayable', desc: 'This card cannot be played. It still clogs your hand.' },
    debuff: { label: 'Debuff', desc: 'A negative status such as Weak, Vulnerable, Frail, Burn or Toxin.' }
  };

  R.nodeInfo = {
    combat: { label: 'Skirmish', code: 'SKM', glyph: '⚔', desc: 'A hostile patrol blocks the route.' },
    elite: { label: 'Elite', code: 'ELT', glyph: '☠', desc: 'A dangerous target. Guaranteed gear.' },
    rest: { label: 'Safehouse', code: 'SAF', glyph: '✚', desc: 'Heal or upgrade a card.' },
    shop: { label: 'Black Market', code: 'MKT', glyph: '$', desc: 'Spend CRED on cards, gear and services.' },
    event: { label: 'Anomaly', code: 'ANM', glyph: '?', desc: 'Something unexpected.' },
    boss: { label: 'Boss', code: 'BOS', glyph: '♛', desc: 'The act guardian.' }
  };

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
