/* RECON — combat actions. No cards, decks or hands.
 *
 * Every action is always available from the top-left category panel. Actions
 * cost NRG, target one enemy and use their own action-command timing.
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
})(typeof window !== 'undefined' ? window : globalThis);
