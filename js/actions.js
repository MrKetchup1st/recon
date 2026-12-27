/* RECON — combat actions. No cards, decks or hands.
 *
 * The top-left category panel has four slots. Ball, Sword and Other are the
 * shared combat actions; Wraith replaces Ball with Launcher and Cipher turns
 * the Strategies slot into the Defense Down ability.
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
      cost: 1,
      target: 'enemy',
      tone: 'purple',
      classes: ['vanguard', 'ghost', 'cipher'],
      desc: 'Throw a ball for 1 damage. Click during the 1-second flight to bounce it back, catch it and throw it again for another 1 damage.'
    },
    sword: {
      id: 'sword',
      category: 'sword',
      label: 'Sword',
      name: 'Sword',
      cost: 1,
      target: 'enemy',
      tone: 'magenta',
      desc: 'Walk in with the sword and hold the attack bar. Release while the marker is in the green area for 2 damage; otherwise deal 1.'
    },
    other: {
      id: 'other',
      category: 'other',
      label: 'Other',
      name: 'Dynamite',
      cost: 1,
      target: 'enemy',
      tone: 'orange',
      desc: 'Pick up a dynamite stick and aim. Spam clicks for 2 seconds to fill the bar by 10% per click. 25% deals 1, 75% deals 2, 100% deals 3.'
    },
    launcher: {
      id: 'launcher',
      category: 'ball',
      label: 'Launcher',
      name: 'Launcher',
      cost: 1,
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
      cost: 1,
      target: 'all',
      tone: 'cyan',
      classes: ['cipher'],
      statusTurns: 2,
      desc: 'Apply Defense Down to all enemies for 2 turns. Defense Down makes each hit against them deal +1 damage.'
    }
  };

  /* The reference category layout, with Special and Items removed. */
  R.actionCategories = [
    { id: 'ball', label: 'Ball', actionId: 'ball', tone: 'purple' },
    { id: 'sword', label: 'Sword', actionId: 'sword', tone: 'magenta' },
    { id: 'other', label: 'Other', actionId: 'other', tone: 'orange' },
    { id: 'strategies', label: 'Strategies', actionId: null, tone: 'cyan', empty: true }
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
      if (copy.id === 'strategies' && cls.strategyAction === 'defense_down') {
        copy.actionId = 'defense_down';
        delete copy.empty;
      }
      return copy;
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
