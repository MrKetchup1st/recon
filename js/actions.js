/* RECON — combat actions and move cards. No decks or hands.
 *
 * The top-left category panel has four menu slots. Ball/Launcher, Sword,
 * Other and Strategies each open a menu of the moves in that category. Move
 * cards can be starting cards or elite unlocks, and are owned for the run.
 */
(function (global) {
  'use strict';
  const R = (global.Recon = global.Recon || {});

  R.actions = {
    ball: {
      id: 'ball',
      category: 'ball',
      label: 'Ball',
      name: 'Ball',
      spCost: 0,
      target: 'enemy',
      tone: 'purple',
      classes: ['vanguard', 'ghost', 'cipher'],
      desc: 'Throw a ball for 1 damage on the first hit. Click during the 1-second flight to bounce it back, catch it and throw it again. The second hit also deals 1 damage.'
    },
    sword: {
      id: 'sword',
      category: 'sword',
      label: 'Sword',
      name: 'Sword',
      spCost: 0,
      target: 'enemy',
      tone: 'magenta',
      timing: 'tap',
      windowScale: 1,
      closestOnly: true,
      desc: 'Walk in with the sword and tap when the marker is in the green area for 3 damage; otherwise deal 2. Only targets the closest enemy.'
    },
    other: {
      id: 'other',
      category: 'other',
      label: 'Other',
      name: 'Dynamite',
      spCost: 2,
      target: 'enemy',
      tone: 'orange',
      pierceBlock: true,
      pierceDefense: true,
      desc: 'Pick up a dynamite stick and aim. Spam clicks or Space for 2 seconds; each click or Space press adds 10% to the bar. Below 25% deals 1 base damage. 25–74% deals 2, 75–99% deals 3, and 100% deals 4. Pierces Defense and Block.'
    },
    launcher: {
      id: 'launcher',
      category: 'ball',
      label: 'Launcher',
      name: 'Launcher',
      spCost: 0,
      target: 'enemy',
      tone: 'purple',
      classes: ['wraith'],
      desc: 'Fire a rocket launcher. Deals 2 damage to the targeted enemy and 1 damage to the closest enemy on each side.'
    },
    defense_down: {
      id: 'defense_down',
      category: 'strategies',
      label: 'Strategies',
      name: 'Defense Down',
      spCost: 1,
      target: 'all',
      tone: 'cyan',
      classes: ['cipher'],
      statusTurns: 2,
      desc: 'Apply Defense Down to all enemies for 2 turns. Defense Down makes each hit against them deal +1 damage.'
    },
    extra_fire: {
      id: 'extra_fire',
      category: 'strategies',
      label: 'Strategies',
      name: 'Extra Fire',
      spCost: 1,
      target: 'any',
      tone: 'orange',
      affinity: 'fire',
      usesMove: false,
      desc: 'Give any unit Extra Fire 1. Its next attack inflicts Burn for 3 turns. This move costs 1 SP and does not use one of your two moves.'
    },
    venom: {
      id: 'venom',
      category: 'strategies',
      label: 'Strategies',
      name: 'Venom',
      spCost: 1,
      target: 'all',
      tone: 'cyan',
      affinity: 'poison',
      statusTurns: 2,
      desc: 'Inflict Poison for 2 turns on every enemy. Poison deals 1 damage at the start of its turn and pierces Defense and Block.'
    },
    dodge: {
      id: 'dodge',
      category: 'strategies',
      label: 'Strategies',
      name: 'Dodge',
      spCost: 1,
      target: 'any',
      tone: 'cyan',
      affinity: 'wind',
      desc: 'Give any unit Dodge 1 until the end of the enemy phase. A unit with Dodge is invincible to all damage.'
    },
    linebounce: {
      id: 'linebounce',
      category: 'ball',
      label: 'Linebounce',
      name: 'Linebounce',
      spCost: 1,
      target: 'all',
      tone: 'purple',
      classes: ['vanguard', 'ghost', 'cipher'],
      moveCard: true,
      desc: 'Bounce through every living enemy, dealing 2 damage to each one in turn. A lone enemy only takes 2 damage once.'
    },
    power_stab: {
      id: 'power_stab',
      category: 'sword',
      label: 'Power Stab',
      name: 'Power Stab',
      spCost: 1,
      target: 'enemy',
      tone: 'magenta',
      timing: 'tap',
      windowScale: 0.5,
      closestOnly: true,
      moveCard: true,
      desc: 'A stab with half the Sword’s green window. Tap in the green for 3 damage; otherwise deal 2. Only targets the closest enemy.'
    },
    rocket_boots: {
      id: 'rocket_boots',
      category: 'other',
      label: 'Rocket Boots',
      name: 'Rocket Boots',
      spCost: 1,
      target: 'enemy',
      tone: 'orange',
      timing: 'tap',
      windowScale: 1,
      moveCard: true,
      burnTurns: 2,
      desc: 'Kick with rocket boots. Tap in the green for 1 damage and 2 turns of Burn; otherwise deal 0. Uses the same green window as the Sword.'
    },
    sword_toss: {
      id: 'sword_toss',
      category: 'sword',
      label: 'Sword Toss',
      name: 'Sword Toss',
      spCost: 0,
      target: 'enemy',
      tone: 'magenta',
      timing: 'tap',
      windowScale: 1,
      moveCard: true,
      desc: 'Throw the sword at any enemy, even one behind others. Tap in the green for 2 damage, 1 less than a perfect Sword hit; if the tap misses, the sword misses and deals 0. A hit travels in a bent line to the target; a miss flies straight past.'
    },
    fireball: {
      id: 'fireball',
      category: 'ball',
      label: 'Fireball',
      name: 'Fireball',
      spCost: 1,
      target: 'enemy',
      tone: 'purple',
      moveCard: true,
      burnTurns: 2,
      desc: 'Hurl a fireball at one enemy. Only the targeted enemy is hit and ignited, taking 2 turns of Burn. The fireball deals no direct damage.'
    },
    focus: {
      id: 'focus',
      category: 'strategies',
      label: 'Focus',
      name: 'Focus',
      spCost: 0,
      target: 'self',
      tone: 'cyan',
      moveCard: true,
      desc: 'Trade the rest of your turn for 1 SP. Focus ends your turn immediately.'
    },
    infect: {
      id: 'infect',
      category: 'sword',
      label: 'Infect',
      name: 'Infect',
      spCost: 1,
      target: 'enemy',
      tone: 'magenta',
      timing: 'tap',
      windowScale: 1,
      closestOnly: true,
      moveCard: true,
      poisonTurns: 2,
      desc: 'Tap in the green for 2 damage and 2 turns of Poison; otherwise deal 1. Deals 1 less than Sword and only targets the closest enemy.'
    }
  };

  /* Cards can be elite unlocks or starting cards. They are selected through
   * their category menus, not from a deck or hand. */
  R.moveCardIds = ['linebounce', 'power_stab', 'rocket_boots', 'sword_toss', 'fireball', 'focus', 'infect'];
  R.moveCardsById = {};
  R.moveCardIds.forEach(function (id) { R.moveCardsById[id] = R.actions[id]; });

  /* The reference category layout, with Special and Items removed. */
  R.actionCategories = [
    { id: 'ball', label: 'Ball', actionId: 'ball', tone: 'purple', menu: true },
    { id: 'sword', label: 'Sword', actionId: 'sword', tone: 'magenta', menu: true },
    { id: 'other', label: 'Other', actionId: 'other', tone: 'orange', menu: true },
    { id: 'strategies', label: 'Strategies', tone: 'cyan', menu: true }
  ];

  R.actionCategoriesById = {};
  R.actionCategories.forEach(function (c) { R.actionCategoriesById[c.id] = c; });

  /* Resolve the four palette slots for a class. Wraith's first slot is the
   * Launcher; Cipher's Strategies slot holds Defense Down. */
  R.actionCategoriesFor = function (classId) {
    const cls = (R.classes && R.classes[classId]) || {};
    return R.actionCategories.map(function (cat) {
      const copy = Object.assign({}, cat);
      if (copy.id === 'ball' && cls.ballAction === 'launcher') {
        copy.label = 'Launcher';
        copy.actionId = 'launcher';
      }
      return copy;
    });
  };

  R.actionAllowedForClass = function (action, classId) {
    if (!action || !action.classes) return true;
    return action.classes.indexOf(classId) !== -1;
  };

  /* Base actions are always available. Move cards join their category only
   * once an elite has dropped them during this run. */
  R.actionsInCategory = function (run, categoryId) {
    if (!run) return [];
    const moves = Array.isArray(run.moves) ? run.moves : [];
    return Object.keys(R.actions).map(function (id) { return R.actions[id]; }).filter(function (action) {
      if (action.category !== categoryId) return false;
      if (!R.actionAllowedForClass(action, run.classId)) return false;
      if (action.affinity && action.affinity !== (run.affinityId || 'none')) return false;
      return !action.moveCard || moves.indexOf(action.id) !== -1;
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
