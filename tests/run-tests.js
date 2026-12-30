'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { R, E, freshCombat, quietCombat, resetTurn, setEnemyTough } = require('./load');

let passed = 0;
let failed = 0;
const queue = [];
function test(name, fn) { queue.push({ name: name, fn: fn }); }

function runAll() {
  for (const t of queue) {
    try {
      t.fn();
      passed++;
      console.log('ok   ' + t.name);
    } catch (err) {
      failed++;
      console.error('FAIL ' + t.name);
      console.error(err && err.stack ? err.stack : err);
    }
  }
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  if (failed) process.exitCode = 1;
}

/* Build a run and jump straight to a node type without card services. */
function prepareRun(seed, type, opts) {
  opts = opts || {};
  const run = E.createRun({
    classId: opts.classId || 'vanguard',
    affinityId: opts.affinityId || 'none',
    doctrineId: opts.doctrineId || 'training_wheel',
    seed: seed == null ? 7 : seed,
    now: 0
  });
  if (type) {
    run.map = {
      act: run.act,
      stages: Array.from({ length: E.STAGES }, function () { return [null, null]; }),
      boss: { type: 'boss' },
      stageIndex: 0,
      path: []
    };
    run.map.stages[0] = [type, type];
    run.phase = 'map';
    run.combat = null;
    run.node = null;
    E.enterNode(run, 0);
  }
  return run;
}

/* Same as load.js freshCombat, but with an explicit act for act-specific setup. */
function freshCombatAtAct(act, opts) {
  opts = opts || {};
  const run = E.createRun({
    classId: opts.classId || 'vanguard',
    affinityId: opts.affinityId || 'none',
    doctrineId: opts.doctrineId || 'training_wheel',
    seed: opts.seed != null ? opts.seed : 1234,
    now: 0
  });
  run.act = act;
  run.gear = (opts.gear || []).slice();
  run.gearState = {};
  run.node = { type: opts.kind || 'combat' };
  E.startCombat(run, opts.kind || 'combat', opts.enemies || ['nooblet']);
  return run;
}

/* ------------------------------------------------------------------ */
/* Data integrity and no-deck shape                                    */
/* ------------------------------------------------------------------ */
test('action definitions, SP costs and move cards match the current rules', function () {
  assert.deepEqual(
    Object.keys(R.actions).sort(),
    ['ball', 'defense_down', 'dodge', 'extra_fire', 'fireball', 'focus', 'infect', 'launcher', 'linebounce', 'other', 'power_stab', 'rocket_boots', 'sword', 'sword_toss', 'venom']
  );
  const expectedClasses = {
    ball: ['vanguard', 'ghost', 'cipher'],
    launcher: ['wraith'],
    defense_down: ['cipher'],
    linebounce: ['vanguard', 'ghost', 'cipher']
  };
  const expectedCosts = {
    ball: 0, sword: 0, other: 2, launcher: 0, defense_down: 1,
    linebounce: 1, power_stab: 1, rocket_boots: 1,
    sword_toss: 0, fireball: 1, focus: 0, infect: 1,
    extra_fire: 1, venom: 1, dodge: 1
  };
  const expectedTargets = {
    ball: 'enemy', sword: 'enemy', other: 'enemy', launcher: 'enemy',
    defense_down: 'all', linebounce: 'all', power_stab: 'enemy', rocket_boots: 'enemy',
    sword_toss: 'enemy', fireball: 'enemy', focus: 'self', infect: 'enemy',
    extra_fire: 'any', venom: 'all', dodge: 'any'
  };
  const expectedAffinities = { extra_fire: 'fire', venom: 'poison', dodge: 'wind' };
  assert.deepEqual(R.moveCardIds, ['linebounce', 'power_stab', 'rocket_boots', 'sword_toss', 'fireball', 'focus', 'infect']);
  assert.deepEqual(R.starterCardIds, ['sword_toss', 'fireball', 'focus', 'infect']);
  for (const id of R.starterCardIds) {
    assert.ok(R.moveCardIds.includes(id), id + ' starter card should be a move card');
  }
  for (const id of ['extra_fire', 'venom', 'dodge']) {
    assert.ok(!R.moveCardIds.includes(id), id + ' must not be a move card');
    assert.equal(R.moveCardsById[id], undefined, id + ' must not appear in moveCardsById');
  }
  assert.equal(R.actions.extra_fire.usesMove, false);
  assert.equal(R.actions.extra_fire.statusTurns, undefined);
  assert.equal(R.actions.extra_fire.name, 'Extra Fire');
  assert.equal(R.actions.extra_fire.label, 'Strategies');
  assert.equal(R.actions.venom.name, 'Venom');
  assert.equal(R.actions.venom.label, 'Strategies');
  assert.equal(R.actions.venom.statusTurns, 2);
  assert.equal(R.actions.dodge.name, 'Dodge');
  assert.equal(R.actions.dodge.label, 'Strategies');
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets/cards/dodge.png')), 'Dodge icon asset exists');
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets/cards/launcher.png')), 'Launcher icon asset exists');
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets/cards/venom.png')), 'Venom icon asset exists');
  assert.match(R.actions.extra_fire.desc, /Burn for 3 turns/);
  assert.match(R.actions.extra_fire.desc, /does not use one of your two moves/);
  assert.match(R.actions.venom.desc, /Poison for 2 turns/);
  assert.match(R.actions.venom.desc, /pierces Defense and Block/);
  assert.match(R.actions.dodge.desc, /invincible/i);
  assert.deepEqual(Object.keys(R.moveCardsById).sort(), R.moveCardIds.slice().sort());
  for (const [id, action] of Object.entries(R.actions)) {
    assert.equal(action.id, id);
    assert.equal(action.spCost, expectedCosts[id], id + ' spCost');
    assert.ok(!('cost' in action), id + ' still has the removed cost field');
    assert.ok(!('nrgCost' in action), id + ' still has an NRG cost field');
    assert.equal(action.target, expectedTargets[id], id + ' target');
    assert.equal(!!action.moveCard, R.moveCardIds.includes(id), id + ' moveCard flag');
    assert.equal(action.affinity, expectedAffinities[id], id + ' affinity');
    assert.ok(action.name && action.label && action.desc && action.tone);
    if (id === 'extra_fire') {
      assert.equal(action.usesMove, false, 'Extra Fire does not use a move');
    } else {
      assert.ok(action.usesMove !== false, id + ' should use a move');
    }
    if (action.moveCard) {
      assert.equal(action.affinity, undefined, id + ' move card should not be affinity-locked');
    }
    if (expectedClasses[id]) {
      assert.deepEqual(action.classes, expectedClasses[id], id + ' class restrictions');
      for (const classId of action.classes) {
        assert.ok(R.classIds.includes(classId), id + ' names an unknown class: ' + classId);
      }
    } else {
      assert.equal(action.classes, undefined, id + ' should be available to every class');
    }
  }
  assert.equal(R.actions.other.pierceBlock, true, 'Dynamite pierces Block');
  assert.equal(R.actions.other.pierceDefense, true, 'Dynamite pierces Defense');
  for (const [id, action] of Object.entries(R.actions)) {
    if (id === 'other') continue;
    assert.ok(!action.pierceBlock, id + ' should not pierce Block');
    assert.ok(!action.pierceDefense, id + ' should not pierce Defense');
  }
  for (const id of R.moveCardIds) {
    assert.equal(R.moveCardsById[id], R.actions[id], id + ' moveCardsById identity');
    assert.equal(R.actions[id].moveCard, true, id + ' moveCard flag');
  }
  assert.equal(R.actions.linebounce.category, 'ball');
  assert.equal(R.actions.power_stab.category, 'sword');
  assert.equal(R.actions.rocket_boots.category, 'other');
  assert.equal(R.actions.sword_toss.category, 'sword');
  assert.equal(R.actions.fireball.category, 'ball');
  assert.equal(R.actions.focus.category, 'strategies');
  assert.equal(R.actions.extra_fire.category, 'strategies');
  assert.equal(R.actions.venom.category, 'strategies');
  assert.equal(R.actions.dodge.category, 'strategies');
  assert.equal(R.actions.infect.category, 'sword');
  for (const id of ['power_stab', 'rocket_boots', 'sword', 'sword_toss', 'infect']) {
    assert.equal(R.actions[id].timing, 'tap', id + ' timing');
  }
  for (const id of ['rocket_boots', 'sword', 'sword_toss', 'infect']) {
    assert.equal(R.actions[id].windowScale, 1, id + ' windowScale');
  }
  assert.equal(R.actions.power_stab.windowScale, 0.5);
  assert.equal(R.actions.rocket_boots.burnTurns, 2);
  assert.equal(R.actions.fireball.burnTurns, 2);
  assert.equal(R.actions.infect.poisonTurns, 2);
  assert.equal(R.actions.fireball.timing, undefined, 'Fireball has no timing mini-game');
  assert.equal(R.actions.focus.timing, undefined, 'Focus has no timing mini-game');
  assert.equal(R.actions.other.pierceBlock, true, 'Dynamite pierces Block');
  assert.equal(R.actions.sword.closestOnly, true);
  assert.equal(R.actions.power_stab.closestOnly, true);
  assert.equal(R.actions.infect.closestOnly, true);
  assert.equal(R.actions.sword_toss.closestOnly, undefined, 'Sword Toss can hit any enemy');
  assert.equal(R.actions.ball.closestOnly, undefined);
  assert.equal(R.actions.launcher.closestOnly, undefined);
  assert.equal(R.actions.rocket_boots.closestOnly, undefined);
  assert.equal(R.actions.fireball.closestOnly, undefined);
  assert.equal(R.actions.focus.closestOnly, undefined);
  assert.equal(R.actions.defense_down.statusTurns, 2);
  assert.equal(R.actions.fireball.target, 'enemy');
  assert.equal(R.actions.focus.target, 'self');
  assert.equal(R.actions.extra_fire.target, 'any');
  assert.equal(R.actions.venom.target, 'all');
  assert.equal(R.actions.dodge.target, 'any');

  assert.deepEqual(R.actionCategories.map(function (c) { return c.id; }), ['ball', 'sword', 'other', 'strategies']);
  assert.deepEqual(Object.keys(R.actionCategoriesById).sort(), ['ball', 'other', 'strategies', 'sword']);
  for (const category of R.actionCategories) {
    assert.equal(R.actionCategoriesById[category.id], category);
    assert.equal(category.menu, true, category.id + ' should open a menu');
    assert.ok(!('empty' in category), category.id + ' should not carry an empty flag');
    if (category.id === 'strategies') {
      assert.equal(category.actionId, undefined, 'Strategies is no longer tied to one action');
    } else {
      assert.ok(R.actions[category.actionId], 'category action missing: ' + category.id);
      assert.equal(R.actions[category.actionId].category, category.id);
    }
  }
  assert.equal(R.actions.strategies, undefined);
  assert.equal(typeof R.actionCategoriesFor, 'function');
  assert.equal(typeof R.actionsInCategory, 'function');
});

test('class action palettes and restrictions follow the reworked classes', function () {
  const base = R.actionCategories.map(function (c) {
    return { id: c.id, label: c.label, actionId: c.actionId, empty: !!c.empty, menu: c.menu, tone: c.tone };
  });

  for (const classId of R.classIds) {
    const cats = R.actionCategoriesFor(classId);
    const isWraith = classId === 'wraith';
    assert.deepEqual(cats.map(function (c) { return c.id; }), ['ball', 'sword', 'other', 'strategies']);
    assert.deepEqual(
      cats.map(function (c) { return c.actionId; }),
      [isWraith ? 'launcher' : 'ball', 'sword', 'other', undefined]
    );
    assert.deepEqual(
      cats.map(function (c) { return c.label; }),
      [isWraith ? 'Launcher' : 'Ball', 'Sword', 'Other', 'Strategies']
    );
    assert.deepEqual(cats.map(function (c) { return c.menu; }), [true, true, true, true]);
    assert.equal(cats[3].label, 'Strategies');
    assert.equal(cats[3].tone, 'cyan');
    assert.equal(cats[3].empty, undefined, classId + ' strategies slot should not be marked empty');
    assert.equal(cats[3].actionId, undefined, classId + ' strategies slot should not bind an action');
    for (let i = 0; i < cats.length; i++) {
      assert.notEqual(cats[i], R.actionCategories[i], classId + ' palette should contain copies');
    }
  }

  let cats = R.actionCategoriesFor('cipher');
  assert.deepEqual(cats.map(function (c) { return c.actionId; }), ['ball', 'sword', 'other', undefined],
    'Cipher no longer has Defense Down injected into its Strategies slot');
  assert.equal(cats[3].label, 'Strategies');
  assert.equal(cats[3].tone, 'cyan');

  cats = R.actionCategoriesFor('wraith');
  assert.deepEqual(cats.map(function (c) { return c.actionId; }), ['launcher', 'sword', 'other', undefined]);
  assert.equal(cats[0].label, 'Launcher');
  assert.equal(cats[0].tone, 'purple');
  assert.equal(R.actions[cats[0].actionId].category, cats[0].id);

  assert.deepEqual(R.actionCategories.map(function (c) {
    return { id: c.id, label: c.label, actionId: c.actionId, empty: !!c.empty, menu: c.menu, tone: c.tone };
  }), base, 'the base categories must not be mutated');
  assert.equal(R.actionCategoriesById.ball.actionId, 'ball');
  assert.equal(R.actionCategoriesById.strategies.actionId, undefined);
  assert.ok(!('empty' in R.actionCategoriesById.strategies));

  for (const classId of R.classIds) {
    for (const actionId of Object.keys(R.actions)) {
      const action = R.actions[actionId];
      const allowed = !action.classes || action.classes.includes(classId);
      const run = freshCombat({
        classId: classId, affinityId: action.affinity || 'none', enemies: ['nooblet']
      });
      run.moves = R.moveCardIds.slice();
      quietCombat(run);
      const can = E.canUseAction(run, actionId);
      assert.equal(can.ok, allowed, classId + ' can use ' + actionId + ': ' + JSON.stringify(can));
      if (!allowed) {
        assert.equal(can.error, 'That action is not available to this class.');
        const snapshot = JSON.stringify(run);
        const res = E.useAction(run, actionId, run.combat.enemies[0].uid, {});
        assert.equal(res.ok, false, classId + ' should not use ' + actionId);
        assert.equal(res.error, 'That action is not available to this class.');
        assert.equal(JSON.stringify(run), snapshot, classId + '/' + actionId + ' rejection had side effects');
      }
    }
  }
});

test('no deck, hand, card or card-service APIs remain', function () {
  assert.equal(R.cards, undefined);
  assert.equal(R.cardIds, undefined);
  assert.equal(R.cardsById, undefined);
  for (const fn of ['playCard', 'canPlayCard', 'setHand', 'drawCards', 'shopBuyCard', 'shopBuyRemove', 'shopBuyUpgrade', 'restUpgrade']) {
    assert.equal(E[fn], undefined, 'obsolete engine API: ' + fn);
  }

  /* Move cards are run unlocks selected through the action menus, not a deck,
   * hand or card service. */
  assert.deepEqual(R.moveCardIds, ['linebounce', 'power_stab', 'rocket_boots', 'sword_toss', 'fireball', 'focus', 'infect']);
  assert.equal(typeof R.moveCardsById, 'object');
  assert.equal(typeof R.actionsInCategory, 'function');
  assert.ok(!('cards' in R.moveCardsById));

  for (const cls of Object.values(R.classes)) {
    for (const key of ['deck', 'cards', 'card', 'signature']) assert.ok(!(key in cls), 'class still has ' + key);
  }
  assert.equal(R.weapons, undefined, 'the weapon table is removed');
  assert.equal(R.weaponIds, undefined, 'the weapon id list is removed');
  for (const affinity of Object.values(R.affinities)) {
    for (const key of ['deck', 'cards', 'card', 'signature']) assert.ok(!(key in affinity), 'affinity still has ' + key);
  }
  for (const doctrine of Object.values(R.doctrines)) {
    for (const key of ['deck', 'cards', 'card', 'signature']) assert.ok(!(key in doctrine), 'doctrine still has ' + key);
  }

  const run = E.createRun({ classId: 'ghost', doctrineId: 'training_wheel', seed: 1234, now: 0 });
  for (const key of ['deck', 'hand', 'drawPile', 'discard', 'exhaust', 'cards', 'weaponId']) {
    assert.ok(!(key in run), 'run still has ' + key);
  }
  assert.deepEqual(run.moves, [], 'run.moves starts empty without a starting-card doctrine');
  assert.equal(run.starterCardId, null);
  assert.equal(run.affinityId, 'none', 'the default affinity is none');
  assert.equal(run.v, 5);
  assert.equal(run.stats.cardsPlayed, undefined);
  assert.equal(run.stats.actionsUsed, 0);

  const combatRun = freshCombat({ classId: 'ghost', enemies: ['nooblet'] });
  const player = combatRun.combat.player;
  for (const key of ['hand', 'drawPile', 'discard', 'exhaust', 'deck', 'cards', 'nrg', 'maxNrg', 'energy', 'maxEnergy']) {
    assert.ok(!(key in player), 'player still has ' + key);
  }
  assert.equal(player.sp, 0, 'no weapon and no starting-SP doctrine or gear means 0 SP');
  assert.equal(player.maxSp, E.MAX_SP);
  assert.equal(combatRun.combat.movesThisTurn, 0);
  assert.equal(combatRun.combat.actionsThisTurn, undefined, 'old actionsThisTurn counter is gone');
  assert.equal(combatRun.combat.cards, undefined);
  assert.deepEqual(Object.keys(combatRun.combat.flags), ['firstHitUsed']);
  assert.equal(combatRun.combat.flags.firstHitUsed, false);
  assert.ok(!('firstTurnDraw' in combatRun.combat.flags));
  assert.ok(!('firstTurnEnergy' in combatRun.combat.flags));
  assert.ok(!('firstAttackUsed' in combatRun.combat.flags));
  assert.ok(!('attackBonus' in combatRun.combat.flags));

  assert.equal(E.MAX_SP, 3);
  assert.equal(E.MAX_MOVES, 2);
  assert.equal(E.SP_REGEN_EVERY, 2);
  assert.equal(E.START_NRG, undefined, 'old NRG constant is gone');
  assert.equal(E.START_SP, undefined, 'SP start is computed from loadout, not a constant');
});

test('class, affinity and doctrine data matches the no-deck rules', function () {
  assert.deepEqual(R.classIds, ['vanguard', 'ghost', 'cipher', 'wraith']);
  assert.deepEqual(R.affinityIds, ['none', 'fire', 'poison', 'wind']);
  assert.equal(typeof R.affinities, 'object');
  assert.equal(R.weaponIds, undefined);
  assert.equal(R.weapons, undefined);
  assert.deepEqual(R.doctrineIds, ['training_wheel', 'hp_plus', 'card_choice']);
  assert.deepEqual(R.starterCardIds, ['sword_toss', 'fireball', 'focus', 'infect']);

  const expectedClasses = {
    vanguard: { hp: 15, unlockCost: 0, defense: 1 },
    ghost: { hp: 15, unlockCost: 0, firstHitBonus: 2 },
    cipher: { hp: 15, unlockCost: 25, strategyAction: 'defense_down' },
    wraith: { hp: 15, unlockCost: 50, ballAction: 'launcher' }
  };
  for (const [id, expected] of Object.entries(expectedClasses)) {
    const cls = R.classes[id];
    assert.equal(cls.id, id);
    assert.equal(cls.hp, expected.hp);
    assert.equal(cls.unlockCost, expected.unlockCost);
    assert.ok(cls.name && cls.role && cls.glyph && cls.color && cls.blurb);
    assert.ok(cls.passive && cls.passive.name && cls.passive.desc);
    if (expected.defense != null) assert.equal(cls.defense, expected.defense);
    if (expected.firstHitBonus != null) assert.equal(cls.firstHitBonus, expected.firstHitBonus);
    if (expected.strategyAction != null) assert.equal(cls.strategyAction, expected.strategyAction);
    if (expected.ballAction != null) assert.equal(cls.ballAction, expected.ballAction);
    for (const removed of ['startBlock', 'firstAttackBonus', 'startVulnerableAll', 'siphonBlock']) {
      assert.equal(cls[removed], undefined, id + ' still has removed field ' + removed);
    }
  }

  const expectedAffinityMoves = { fire: 'extra_fire', poison: 'venom', wind: 'dodge' };
  for (const affinityId of R.affinityIds) {
    const affinity = R.affinities[affinityId];
    assert.equal(affinity.id, affinityId);
    assert.ok(affinity.name && affinity.glyph && affinity.color && affinity.bonus, affinityId + ' fields');
    for (const removed of ['firstTurnEnergy', 'nrg', 'weaponId', 'maxHp', 'startSp', 'startStrength']) {
      assert.equal(affinity[removed], undefined, affinityId + ' still has legacy field ' + removed);
    }
    if (affinityId === 'none') {
      assert.equal(affinity.intelMult, 1.01, 'None grants +1% INTEL');
      assert.equal(affinity.strategyAction, undefined, 'None grants no strategy move');
    } else {
      assert.equal(affinity.intelMult, undefined, affinityId + ' has no INTEL multiplier');
      assert.equal(affinity.strategyAction, expectedAffinityMoves[affinityId], affinityId + ' strategy move');
      const action = R.actions[affinity.strategyAction];
      assert.ok(action, affinityId + ' strategy action exists');
      assert.equal(action.affinity, affinityId);
      assert.equal(action.category, 'strategies');
      assert.equal(action.moveCard, undefined, affinityId + ' strategy move is never a move card');
    }
  }
  assert.equal(R.affinities.fire.strategyAction, 'extra_fire');
  assert.equal(R.affinities.poison.strategyAction, 'venom');
  assert.equal(R.affinities.wind.strategyAction, 'dodge');
  assert.equal(R.affinities.fire.art, 'assets/cards/extra-fire.png', 'Fire affinity uses the supplied flame card');
  assert.equal(R.affinities.poison.art, 'assets/cards/poison-affinity.png', 'Poison affinity uses the supplied bubble card');
  assert.ok(fs.existsSync(path.join(__dirname, '..', R.affinities.fire.art)), 'Fire affinity icon asset exists');
  assert.ok(fs.existsSync(path.join(__dirname, '..', R.affinities.poison.art)), 'Poison affinity icon asset exists');
  assert.equal(R.affinities.wind.art, undefined, 'Wind uses its glyph on the affinity card');

  for (const removed of ['breach', 'bastion', 'phantom']) {
    assert.equal(R.doctrines[removed], undefined, removed + ' doctrine should be removed');
  }
  assert.equal(R.doctrines.training_wheel.blockIndicator, true);
  assert.equal(R.doctrines.training_wheel.maxHp, undefined);
  assert.equal(R.doctrines.hp_plus.maxHp, 10);
  assert.equal(R.doctrines.hp_plus.blockIndicator, undefined);
  assert.equal(R.doctrines.card_choice.startingCard, true);
  assert.equal(R.doctrines.card_choice.maxHp, undefined);
  for (const id of R.starterCardIds) {
    assert.ok(R.moveCardIds.includes(id), 'starter card ' + id + ' must be an elite move card');
    assert.ok(R.actions[id], 'starter card ' + id + ' has no action');
  }
  for (const doctrine of Object.values(R.doctrines)) {
    assert.ok(doctrine.id && doctrine.name && doctrine.glyph && doctrine.color && doctrine.bonus);
    assert.ok(!('firstTurnEnergy' in doctrine), doctrine.id + ' still has firstTurnEnergy');
    assert.ok(!('nrg' in doctrine), doctrine.id + ' still has nrg');
    for (const legacy of ['startStrength', 'startSp', 'startBlock']) {
      assert.ok(!(legacy in doctrine), doctrine.id + ' still has legacy bonus ' + legacy);
    }
  }

  assert.equal(R.gearById.powercell.startSp, 1);
  for (const gear of R.gear) {
    assert.ok(!('firstTurnEnergy' in gear), gear.id + ' still has firstTurnEnergy');
    assert.ok(!('nrg' in gear), gear.id + ' still has nrg');
  }
});

test('removed class passives and legacy combat flags are gone', function () {
  for (const cls of Object.values(R.classes)) {
    for (const removed of ['startBlock', 'firstAttackBonus', 'startVulnerableAll', 'siphonBlock']) {
      assert.ok(!(removed in cls), cls.id + ' still has removed field ' + removed);
    }
  }
  for (const classId of R.classIds) {
    const flags = freshCombat({ classId: classId, enemies: ['nooblet'] }).combat.flags;
    assert.equal(flags.firstHitUsed, false, classId + ' starts with firstHitUsed false');
    assert.ok(!('firstAttackUsed' in flags), classId + ' still has firstAttackUsed');
    assert.ok(!('attackBonus' in flags), classId + ' still has attackBonus');
  }
  assert.deepEqual(
    Object.keys(freshCombat({ classId: 'ghost', enemies: ['nooblet'] }).combat.flags).sort(),
    ['firstHitUsed']
  );
});

test('enemy moves, phase-two patterns and encounters are internally valid', function () {
  const validOps = ['atk', 'blk', 'buff', 'debuff', 'heal'];
  const statusKeys = Object.keys(R.statusInfo);
  const reachable = new Set();
  const bossReachable = new Map();

  for (const [id, def] of Object.entries(R.enemies)) {
    assert.equal(def.id, id);
    assert.ok(def.name && def.glyph && def.color);
    assert.equal(def.hp.length, 2);
    assert.ok(Number.isInteger(def.hp[0]) && Number.isInteger(def.hp[1]), id + ' HP is not an integer');
    assert.equal(def.hp[0], def.hp[1], id + ' HP must be exact [hp, hp]');
    assert.ok(def.hp[0] >= 1 && def.hp[0] <= R.enemyRoster.hpCap, id + ' HP outside 1..' + R.enemyRoster.hpCap);
    assert.ok(def.act >= 0 && def.act < E.ACTS);
    assert.ok(['normal', 'elite', 'boss'].includes(def.tag));
    assert.ok(def.moves && Object.keys(def.moves).length > 0, 'enemy has no moves: ' + id);

    for (const [moveId, move] of Object.entries(def.moves)) {
      assert.ok(move.name, id + '.' + moveId + ' has no name');
      assert.ok(Array.isArray(move.effects) && move.effects.length > 0, id + '.' + moveId + ' has no effects');
      for (const eff of move.effects) {
        assert.ok(validOps.includes(eff.op), id + '.' + moveId + ' has bad op ' + eff.op);
        if (eff.op === 'atk' || eff.op === 'blk' || eff.op === 'heal') {
          assert.ok(typeof eff.value === 'number' && eff.value > 0, id + '.' + moveId + ' bad value');
        }
        if (eff.op === 'atk' && eff.hits != null) assert.ok(Number.isInteger(eff.hits) && eff.hits >= 1);
        if (eff.op === 'buff' || eff.op === 'debuff') {
          assert.ok(statusKeys.includes(eff.status), id + '.' + moveId + ' unknown status ' + eff.status);
          assert.ok(eff.value > 0);
        }
      }
    }

    assert.ok(Array.isArray(def.pattern) && def.pattern.length > 0, id + ' has no pattern');
    for (const moveId of def.pattern) assert.ok(def.moves[moveId], 'pattern move missing: ' + id + '.' + moveId);

    if (def.tag === 'boss') assert.ok(def.phase2, 'boss missing phase two: ' + id);
    if (def.phase2) {
      assert.ok(def.phase2.threshold > 0 && def.phase2.threshold < 1, id + ' bad phase threshold');
      assert.ok(Array.isArray(def.phase2.pattern) && def.phase2.pattern.length > 0);
      for (const moveId of def.phase2.pattern) assert.ok(def.moves[moveId], 'phase-two move missing: ' + id + '.' + moveId);
      if (def.phase2.buff) {
        assert.ok(statusKeys.includes(def.phase2.buff.status));
        assert.ok(def.phase2.buff.value > 0);
      }
      assert.ok(typeof def.phase2.announce === 'string' && def.phase2.announce.length > 0);
    }
  }

  assert.equal(R.encounters.normal.length, E.ACTS);
  assert.equal(R.encounters.elite.length, E.ACTS);
  assert.equal(R.encounters.boss.length, E.ACTS);

  for (let act = 0; act < E.ACTS; act++) {
    for (const kind of ['normal', 'elite']) {
      const tables = R.encounters[kind][act];
      assert.ok(Array.isArray(tables) && tables.length > 0, 'no ' + kind + ' encounters for act ' + act);
      for (const group of tables) {
        assert.ok(Array.isArray(group) && group.length > 0);
        for (const enemyId of group) {
          assert.equal(typeof enemyId, 'string', kind + ' act ' + act + ' groups must hold enemy IDs');
          const def = R.enemies[enemyId];
          assert.ok(def, 'encounter enemy missing: ' + enemyId);
          assert.equal(def.act, act, enemyId + ' is in the wrong act for a ' + kind + ' group');
          assert.equal(def.tag, kind, enemyId + ' has the wrong tag for ' + kind);
          reachable.add(enemyId);
        }
      }
    }

    const bossPool = R.encounters.boss[act];
    assert.ok(Array.isArray(bossPool) && bossPool.length > 0, 'no boss pool for act ' + act);
    for (const enemyId of bossPool) {
      assert.equal(typeof enemyId, 'string', 'act ' + act + ' boss pool entries must be boss IDs');
      const def = R.enemies[enemyId];
      assert.ok(def, 'boss missing: ' + enemyId);
      assert.equal(def.act, act, enemyId + ' is in the wrong act boss pool');
      assert.equal(def.tag, 'boss', enemyId + ' is not tagged boss');
      bossReachable.set(enemyId, (bossReachable.get(enemyId) || 0) + 1);
      reachable.add(enemyId);
    }
  }

  for (const [enemyId, count] of bossReachable) {
    assert.equal(count, 1, enemyId + ' appears in more than one act boss pool');
  }
  for (const [id, def] of Object.entries(R.enemies)) {
    if (def.tag === 'boss') assert.equal(bossReachable.get(id), 1, id + ' must appear in exactly one boss pool');
  }

  /* The engine draws exactly one boss from the act's pool. */
  for (let act = 0; act < E.ACTS; act++) {
    const pool = R.encounters.boss[act];
    for (let seed = 1; seed <= 10; seed++) {
      const run = E.createRun({ classId: 'vanguard', doctrineId: 'training_wheel', seed: seed, now: 0 });
      run.act = act;
      run.phase = 'map';
      run.map.stageIndex = E.STAGES;
      const res = E.enterNode(run, 0);
      assert.ok(res.ok, 'act ' + act + ' boss entry failed');
      assert.equal(run.phase, 'combat');
      assert.equal(run.combat.kind, 'boss');
      assert.equal(run.combat.enemies.length, 1, 'boss pool must start exactly one enemy');
      const boss = run.combat.enemies[0];
      assert.ok(pool.includes(boss.defId), boss.defId + ' is not in act ' + act + ' boss pool');
      assert.equal(R.enemies[boss.defId].tag, 'boss');
      assert.equal(R.enemies[boss.defId].act, act);
    }
  }

  for (const id of Object.keys(R.enemies)) {
    assert.ok(reachable.has(id), 'enemy does not appear in any encounter: ' + id);
  }
});

test('normal encounter tables add three-enemy groups in every act', function () {
  for (let act = 0; act < E.ACTS; act++) {
    const table = R.encounters.normal[act];
    assert.equal(table.length, 21, 'act ' + act + ' normal encounter count');
    const trios = table.filter(function (group) { return group.length === 3; });
    assert.equal(trios.length, 4, 'act ' + act + ' three-enemy groups');
    for (const group of table) {
      assert.ok(group.length >= 1 && group.length <= 3, 'act ' + act + ' group size');
      assert.equal(new Set(group).size, group.length, 'act ' + act + ' group repeats an enemy');
      for (const enemyId of group) {
        assert.ok(R.enemies[enemyId], 'unknown encounter enemy ' + enemyId);
        assert.equal(R.enemies[enemyId].act, act);
        assert.equal(R.enemies[enemyId].tag, 'normal');
      }
    }
    const run = freshCombatAtAct(act, { classId: 'vanguard', enemies: trios[0] });
    assert.equal(run.phase, 'combat');
    assert.equal(run.combat.enemies.length, 3);
    assert.deepEqual(run.combat.enemies.map(function (e) { return e.defId; }), trios[0]);
    assert.equal(new Set(run.combat.enemies.map(function (e) { return e.uid; })).size, 3);
    for (const enemy of run.combat.enemies) {
      assert.equal(enemy.alive, true);
      const def = R.enemies[enemy.defId];
      const expectedHp = Math.max(1, Math.round(
        def.hp[0] * R.actScaling[act].hp * R.enemyBalance.hpMult
      ));
      assert.equal(enemy.maxHp, expectedHp, 'act ' + act + ' ' + enemy.defId + ' effective max HP');
      assert.equal(enemy.hp, expectedHp, 'act ' + act + ' ' + enemy.defId + ' effective HP');
    }
  }
});

test('roster is the filtered Enemy Index with exact HP and no legacy IDs', function () {
  const roster = R.enemyRoster;
  assert.ok(roster, 'R.enemyRoster is present');
  assert.equal(roster.indexEntries, 121);
  assert.equal(roster.included, 115);
  assert.equal(roster.hpCap, 51);
  assert.equal(roster.bossThreshold, 20);
  assert.deepEqual(roster.counts, { normal: 85, elite: 13, boss: 17 });
  assert.equal(typeof roster.source, 'string');
  assert.ok(roster.source.length > 0);

  const entries = Object.entries(R.enemies);
  assert.equal(entries.length, 115, 'R.enemies must contain 115 entries');
  assert.equal(roster.included, entries.length, 'included count must match R.enemies');
  assert.ok(Array.isArray(roster.excluded), 'excluded list is present');
  assert.equal(roster.included + roster.excluded.length, roster.indexEntries);

  const computed = { normal: 0, elite: 0, boss: 0 };
  for (const [id, def] of entries) {
    assert.equal(def.hp.length, 2, id + ' HP must be [hp, hp]');
    assert.ok(Number.isInteger(def.hp[0]) && Number.isInteger(def.hp[1]), id + ' HP must be integers');
    assert.equal(def.hp[0], def.hp[1], id + ' HP must be exact');
    assert.ok(def.hp[0] >= 1 && def.hp[0] <= roster.hpCap, id + ' HP outside 1..' + roster.hpCap);
    assert.ok(def.hp[0] <= 51, id + ' HP above the 51 cap');
    assert.ok(['normal', 'elite', 'boss'].includes(def.tag), id + ' has bad tag ' + def.tag);
    assert.equal(def.tag === 'boss', def.hp[0] > roster.bossThreshold, id + ' boss tag must match HP > ' + roster.bossThreshold);
    computed[def.tag]++;
  }
  assert.deepEqual(computed, roster.counts);
  assert.equal(computed.normal, 85);
  assert.equal(computed.elite, 13);
  assert.equal(computed.boss, 17);

  assert.equal(roster.excluded.length, 6);
  const includedNames = new Set(entries.map(function (entry) { return entry[1].name; }));
  const includedSources = new Set(entries.map(function (entry) { return entry[1].sourceLabel; }));
  for (const excluded of roster.excluded) {
    assert.ok(excluded.name && excluded.sourceLabel, 'excluded entries need a name and source label');
    assert.ok(Number.isInteger(excluded.hp), excluded.name + ' HP must be an integer');
    assert.ok(excluded.hp > roster.hpCap, excluded.name + ' HP should be above ' + roster.hpCap);
    assert.ok(!includedNames.has(excluded.name), 'excluded enemy name is in the roster: ' + excluded.name);
    assert.ok(!includedSources.has(excluded.sourceLabel), 'excluded enemy source is in the roster: ' + excluded.sourceLabel);
  }

  const legacyIds = [
    'drone', 'trooper', 'hound', 'riot', 'warden', 'captain', 'gatekeeper', 'overseer',
    'director', 'shock', 'skirmisher', 'vent', 'cryo', 'sentry', 'bulwark', 'cinder',
    'blackout', 'titan', 'praetorian', 'leech', 'shade', 'prime'
  ];
  for (const id of legacyIds) {
    assert.equal(R.enemies[id], undefined, 'legacy enemy ID still exists: ' + id);
    assert.ok(!(id in R.enemies), 'legacy enemy ID key still exists: ' + id);
  }
});

test('gear and event data contain no removed card items or effects', function () {
  const allowedGearFields = new Set([
    'id', 'name', 'rarity', 'desc', 'postCombatHeal', 'startBlock', 'startSp',
    'shopDiscount', 'creditMult', 'startStrength', 'startDexterity', 'startDamage',
    'startThorns', 'startRegen', 'beacon'
  ]);
  const requiredGear = ['ration', 'plating', 'powercell', 'ledger', 'cache', 'stim', 'dampener', 'thorn', 'stims', 'beacon'];
  assert.equal(R.gear.length, requiredGear.length, 'gear pool count');
  for (const id of requiredGear) assert.ok(R.gearById[id], 'missing gear: ' + id);
  for (const id of ['visor', 'manual', 'neural', 'grenade']) {
    assert.equal(R.gearById[id], undefined, 'removed gear still exists: ' + id);
    assert.ok(!R.gear.some(function (g) { return g.id === id; }));
  }
  for (const gear of R.gear) {
    assert.ok(gear.id && gear.name && gear.desc);
    assert.ok(['common', 'uncommon', 'rare'].includes(gear.rarity));
    assert.equal(R.gearById[gear.id], gear);
    for (const key of Object.keys(gear)) {
      assert.ok(allowedGearFields.has(key), 'unexpected gear field ' + gear.id + '.' + key);
    }
  }

  const allowedEventOps = new Set(['credits', 'heal', 'loseHp', 'maxHp', 'addRandomGear']);
  for (const ev of R.events) {
    assert.ok(ev.id && ev.title && ev.body);
    assert.ok(Array.isArray(ev.choices) && ev.choices.length > 0);
    for (const choice of ev.choices) {
      assert.ok(choice.label && typeof choice.text === 'string');
      assert.ok(Array.isArray(choice.effects));
      if (choice.requireCredits != null) assert.ok(choice.requireCredits > 0);
      assert.ok(!('requireCard' in choice) && !('cardId' in choice) && !('card' in choice));
      for (const eff of choice.effects) {
        assert.ok(allowedEventOps.has(eff.op), ev.id + ' has card-era event op ' + eff.op);
        if (eff.op === 'credits') assert.equal(typeof eff.value, 'number');
        if (eff.op === 'heal' || eff.op === 'loseHp' || eff.op === 'maxHp') assert.ok(eff.value > 0);
        if (eff.op === 'addRandomGear') assert.ok(eff.count == null || eff.count >= 1);
      }
    }
  }
});

test('keyword info is trimmed to the non-card rules and describes SP, Burn and Poison', function () {
  const expectedKeys = [
    'block', 'burn', 'damage', 'debuff', 'defenseDown', 'dexterity', 'dodge', 'extraFire', 'frail', 'heal', 'hp',
    'poison', 'regen', 'revive', 'sp', 'strength', 'thorns', 'toxin', 'vulnerable', 'weak'
  ].sort();
  assert.deepEqual(Object.keys(R.keywordInfo).sort(), expectedKeys);
  for (const key of Object.keys(R.keywordInfo)) {
    assert.ok(R.keywordInfo[key].label, 'keyword missing label: ' + key);
    assert.ok(R.keywordInfo[key].desc, 'keyword missing desc: ' + key);
  }
  for (const status of Object.keys(R.statusInfo)) {
    assert.ok(R.keywordInfo[status], 'status has no keyword entry: ' + status);
  }
  assert.equal(R.keywordInfo.nrg, undefined, 'NRG keyword is gone');
  assert.match(R.keywordInfo.revive.desc, /one revive/i);
  assert.match(R.keywordInfo.revive.desc, /self revive/i);
  assert.match(R.keywordInfo.revive.desc, /bleed out/i);
  assert.match(R.keywordInfo.revive.desc, /50% maximum HP/i);
  assert.equal(R.keywordInfo.sp.label, 'SP');
  assert.match(R.keywordInfo.sp.desc, /max 3/i);
  assert.match(R.keywordInfo.sp.desc, /every second turn/i);
  assert.match(R.keywordInfo.burn.desc, /1 damage/i);
  assert.match(R.keywordInfo.burn.desc, /remaining turns/i);
  assert.match(R.statusInfo.burn.desc, /1 damage/i);
  assert.match(R.statusInfo.burn.desc, /remaining turns/i);
  assert.equal(R.statusInfo.poison.debuff, true);
  assert.match(R.statusInfo.poison.desc, /start of its turn/i);
  assert.match(R.statusInfo.poison.desc, /remaining turns/i);
  assert.match(R.keywordInfo.poison.desc, /start of its turn/i);
  assert.match(R.keywordInfo.poison.desc, /1 damage/i);
  assert.equal(E.emptyStatuses().poison, 0, 'Poison is tracked in emptyStatuses');
  const poisonStatuses = E.emptyStatuses();
  poisonStatuses.poison = 2;
  assert.deepEqual(E.getStatuses({ statuses: poisonStatuses }), [{ key: 'poison', value: 2 }]);

  /* Extra Fire and Dodge are tracked buffs with status and keyword entries. */
  assert.equal(E.emptyStatuses().extraFire, 0, 'Extra Fire is tracked in emptyStatuses');
  assert.equal(E.emptyStatuses().dodge, 0, 'Dodge is tracked in emptyStatuses');
  assert.equal(R.statusInfo.extraFire.debuff, false, 'Extra Fire is a buff');
  assert.equal(R.statusInfo.dodge.debuff, false, 'Dodge is a buff');
  assert.ok(R.statusInfo.extraFire.name && R.statusInfo.extraFire.desc);
  assert.ok(R.statusInfo.dodge.name && R.statusInfo.dodge.desc);
  assert.match(R.statusInfo.extraFire.desc, /next attack/i);
  assert.match(R.statusInfo.extraFire.desc, /Burn for 3 turns/);
  assert.match(R.statusInfo.dodge.desc, /invincible/i);
  assert.match(R.statusInfo.dodge.desc, /end of the enemy phase/i);
  assert.equal(R.keywordInfo.extraFire.label, 'Extra Fire');
  assert.equal(R.keywordInfo.dodge.label, 'Dodge');
  const buffStatuses = E.emptyStatuses();
  buffStatuses.extraFire = 1;
  buffStatuses.dodge = 1;
  assert.deepEqual(
    E.getStatuses({ statuses: buffStatuses }),
    [{ key: 'extraFire', value: 1 }, { key: 'dodge', value: 1 }]
  );
  for (const cardOnly of ['attack', 'exhaust', 'draw', 'unplayable', 'upgrade', 'card']) {
    assert.equal(R.keywordInfo[cardOnly], undefined, 'card keyword still present: ' + cardOnly);
  }
});

/* ------------------------------------------------------------------ */
/* Run creation and map                                                */
/* ------------------------------------------------------------------ */
test('createRun builds no-deck runs for every class, affinity and doctrine', function () {
  for (const classId of R.classIds) {
    for (const affinityId of R.affinityIds) {
      for (const doctrineId of R.doctrineIds) {
        const run = E.createRun({ classId: classId, affinityId: affinityId, doctrineId: doctrineId, seed: 5, now: 0 });
        const label = classId + '/' + affinityId + '/' + doctrineId;
        const doctrine = R.doctrines[doctrineId];
        const starterCardId = doctrine.startingCard ? 'sword_toss' : null;
        assert.equal(run.v, 5, label);
        assert.equal(run.classId, classId, label);
        assert.equal(run.affinityId, affinityId, label);
        assert.ok(!('weaponId' in run), label + ' still has weaponId');
        assert.equal(run.doctrineId, doctrineId, label);
        assert.equal(run.starterCardId, starterCardId, label + ' starterCardId');
        assert.equal(
          run.maxHp,
          R.classes[classId].hp + (doctrine.maxHp || 0),
          label + ' maxHp'
        );
        assert.equal(run.hp, run.maxHp, label + ' hp');
        assert.equal(run.phase, 'map', label);
        assert.equal(run.act, 0, label);
        assert.equal(run.credits, E.START_CREDITS, label);
        assert.deepEqual(run.gear, [], label);
        assert.deepEqual(run.moves, starterCardId ? [starterCardId] : [], label + ' moves');
        assert.deepEqual(run.gearState, {}, label);
        assert.equal(run.combat, null, label);
        assert.equal(run.rewards, null, label);
        assert.equal(run.shop, null, label);
        assert.equal(run.event, null, label);
        assert.equal(run.eventResult, null, label);
        assert.equal(run.finished, false, label);
        assert.equal(run.completed, false, label);
        assert.equal(run.map.stages.length, E.STAGES, label);
        assert.equal(run.map.stageIndex, 0, label);
        assert.deepEqual(run.map.path, [], label);
        assert.equal(run.map.boss.type, 'boss', label);
        assert.equal(run.stats.actionsUsed, 0, label);
        assert.equal(run.stats.cardsPlayed, undefined, label);
        for (const key of ['actionsUsed', 'damageDealt', 'damageTaken', 'elites', 'bosses', 'actsCleared', 'roomsCleared', 'enemiesKilled']) {
          assert.equal(typeof run.stats[key], 'number', label + ' stat ' + key);
        }
        assert.ok(!('deck' in run), label + ' has a deck');
        assert.ok(!('cards' in run), label + ' has cards');
      }
    }
  }
  const hpPlus = E.createRun({ classId: 'ghost', doctrineId: 'hp_plus', seed: 1, now: 0 });
  assert.equal(hpPlus.maxHp, 15 + 10, 'HP+ adds 10 max HP');
});

test('createRun validates affinityId, ignores legacy weapons and keeps the run shape', function () {
  for (const affinityId of R.affinityIds) {
    const run = E.createRun({ classId: 'ghost', affinityId: affinityId, doctrineId: 'training_wheel', seed: 1, now: 0 });
    assert.equal(run.affinityId, affinityId);
    assert.equal(run.v, 5);
    assert.equal(run.maxHp, 15, 'affinity does not change max HP');
    assert.equal(run.hp, 15);
    assert.equal(run.sp, 0, 'affinity does not grant starting SP');
    assert.ok(!('weaponId' in run));
  }
  const defaulted = E.createRun({ classId: 'ghost', doctrineId: 'training_wheel', seed: 1, now: 0 });
  assert.equal(defaulted.affinityId, 'none', 'omitted affinity defaults to none');
  const legacy = E.createRun({
    classId: 'ghost', weaponId: 'knife', doctrineId: 'training_wheel', seed: 1, now: 0
  });
  assert.equal(legacy.affinityId, 'none', 'an old weaponId does not choose an affinity');
  assert.ok(!('weaponId' in legacy), 'the run does not store a legacy weaponId');
  assert.equal(legacy.maxHp, 15, 'an old weaponId does not add max HP');
  assert.throws(function () {
    E.createRun({ classId: 'ghost', affinityId: 'not-an-affinity', doctrineId: 'training_wheel', seed: 1, now: 0 });
  }, function (err) { return err && err.message === 'Unknown affinity: not-an-affinity'; });
  assert.throws(function () {
    E.createRun({ classId: 'ghost', affinityId: 'knife', doctrineId: 'training_wheel', seed: 1, now: 0 });
  }, function (err) { return err && err.message === 'Unknown affinity: knife'; });
});

test('map generation respects act structure and guarantees', function () {
  assert.deepEqual(R.mapLanes.map(function (lane) { return lane.id; }), ['danger', 'orange', 'green', 'safe']);
  const allowed = ['combat', 'elite', 'event', 'rest', 'shop'];
  for (let seed = 1; seed <= 100; seed++) {
    for (let act = 0; act < 3; act++) {
      const run = E.createRun({ classId: 'vanguard', doctrineId: 'training_wheel', seed: seed, now: 0 });
      run.act = act;
      const map = E.generateActMap(run);
      const counts = { combat: 0, elite: 0, event: 0, rest: 0, shop: 0 };
      assert.equal(map, run.map);
      assert.equal(map.act, act);
      assert.equal(map.stages.length, E.STAGES);
      assert.equal(map.boss.type, 'boss');
      assert.equal(map.stageIndex, 0);
      assert.deepEqual(map.path, []);
      map.stages.forEach(function (stage, si) {
        assert.equal(stage.length, 4, 'four route choices per sector');
        stage.forEach(function (type) {
          assert.ok(allowed.includes(type), 'bad node type ' + type);
          counts[type]++;
        });
        assert.equal(new Set(stage).size, 4, 'duplicate node type in stage ' + si + ' seed ' + seed + ' act ' + act);
        if (si === 0) {
          assert.ok(!stage.includes('elite'), 'the opening sector should not start with an elite');
          assert.ok(stage.includes('combat'), 'the opening sector should offer a skirmish');
        }
      });
      assert.ok(counts.elite >= 1, 'elite count ' + counts.elite + ' seed ' + seed + ' act ' + act);
      assert.ok(counts.shop >= 1, 'shop count ' + counts.shop + ' seed ' + seed + ' act ' + act);
      assert.ok(counts.rest >= 1, 'rest count ' + counts.rest + ' seed ' + seed + ' act ' + act);
      assert.ok(counts.event >= 1, 'event count ' + counts.event + ' seed ' + seed + ' act ' + act);
      assert.ok(counts.combat >= 1, 'combat count ' + counts.combat + ' seed ' + seed + ' act ' + act);
      /* Lanes, top to bottom: red danger, orange contested, green balanced,
       * yellow safest. */
      const laneCount = function (lane, type) {
        return map.stages.filter(function (stage) { return stage[lane] === type; }).length;
      };
      assert.equal(laneCount(0, 'elite'), 3, 'red route should have three elites');
      assert.equal(laneCount(0, 'rest'), 0, 'red route has no safehouses');
      assert.equal(laneCount(0, 'shop'), 0, 'red route has no shops');
      assert.equal(laneCount(1, 'elite'), 2, 'orange route should have two elites');
      assert.equal(laneCount(1, 'rest'), 1, 'orange route should have one safehouse');
      assert.equal(laneCount(1, 'shop'), 1, 'orange route should have one shop');
      assert.equal(laneCount(2, 'elite'), 1, 'green route should have one elite');
      assert.equal(laneCount(2, 'rest'), 2, 'green route should have two safehouses');
      assert.equal(laneCount(2, 'shop'), 1, 'green route should have one shop');
      assert.equal(laneCount(3, 'elite'), 0, 'yellow route should have no elites');
      assert.equal(laneCount(3, 'rest'), 2, 'yellow route should have two safehouses');
      assert.equal(laneCount(3, 'shop'), 2, 'yellow route should have two shops');
      assert.ok(laneCount(0, 'elite') > laneCount(1, 'elite'), 'red must be more dangerous than orange');
      assert.ok(laneCount(1, 'elite') > laneCount(2, 'elite'), 'orange must be more dangerous than green');
      assert.ok(laneCount(2, 'elite') > laneCount(3, 'elite'), 'green must be more dangerous than yellow');

      /* All four route slots are valid choices, while a fifth is rejected. */
      for (let idx = 0; idx < 4; idx++) {
        const pick = E.createRun({ classId: 'vanguard', doctrineId: 'training_wheel', seed: seed, now: 0 });
        const entered = E.enterNode(pick, idx);
        assert.ok(entered.ok, 'route index ' + idx + ' should be valid');
        assert.equal(pick.map.path[0].index, idx, 'route index recorded');
      }
      const tooMany = E.createRun({ classId: 'vanguard', doctrineId: 'training_wheel', seed: seed, now: 0 });
      assert.equal(E.enterNode(tooMany, 4).ok, false, 'a fifth route should be rejected');
    }
  }
});

test('same seed produces identical maps, encounters and action results', function () {
  const a = E.createRun({ classId: 'cipher', affinityId: 'fire', doctrineId: 'training_wheel', seed: 987654321, now: 0 });
  const b = E.createRun({ classId: 'cipher', affinityId: 'fire', doctrineId: 'training_wheel', seed: 987654321, now: 0 });
  assert.deepEqual(a.map, b.map);
  assert.equal(a.rngState, b.rngState);

  let stage = -1;
  let branch = 0;
  for (let si = 0; si < a.map.stages.length && stage < 0; si++) {
    for (let k = 0; k < 2; k++) {
      if (a.map.stages[si][k] === 'combat') { stage = si; branch = k; break; }
    }
  }
  assert.ok(stage >= 0, 'seed should offer at least one combat stage');
  a.map.stageIndex = stage;
  b.map.stageIndex = stage;
  const enterA = E.enterNode(a, branch);
  const enterB = E.enterNode(b, branch);
  assert.ok(enterA.ok && enterB.ok);
  assert.equal(a.phase, 'combat');
  assert.deepEqual(a.combat, b.combat);
  assert.deepEqual(a.node, b.node);

  quietCombat(a);
  quietCombat(b);
  const targetA = a.combat.enemies[0];
  const targetB = b.combat.enemies[0];
  const resA = E.useAction(a, 'ball', targetA.uid, { bounced: true });
  const resB = E.useAction(b, 'ball', targetB.uid, { bounced: true });
  assert.ok(resA.ok && resB.ok);
  assert.deepEqual(resA, resB);
  assert.equal(targetA.hp, targetB.hp);
  assert.deepEqual(targetA.statuses, targetB.statuses);
  assert.equal(a.rngState, b.rngState);
  assert.deepEqual(a.stats, b.stats);
});

test('run state stays JSON-serialisable after actions', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet', 'sharp_nooblet'] });
  const e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  const res = E.useAction(run, 'ball', e.uid, { bounced: true });
  assert.ok(res.ok);
  const json = JSON.stringify(run);
  const clone = JSON.parse(json);
  assert.deepEqual(clone, run);
  assert.ok(!('__run' in run.combat), 'transient __run leaked');
  assert.ok(json.length < 200000);
  assert.ok(json.indexOf('"deck"') === -1);
  assert.ok(json.indexOf('"cards"') === -1);
  assert.equal(run.stats.actionsUsed, 1);
});

/* ------------------------------------------------------------------ */
/* Action timing, targets, SP                                          */
/* ------------------------------------------------------------------ */
test('action timing table follows thresholds and rounding', function () {
  assert.deepEqual(E.actionOutcomeDamage(R.actions.ball, { bounced: false }), [1]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.ball, { bounced: true }), [1, 1]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.sword, { perfect: false }), [2]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.sword, { perfect: true }), [3]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.sword, {}), [2]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.launcher, {}), [2]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.defense_down, {}), []);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.linebounce, {}), [2], 'linebounce primary representation');
  assert.deepEqual(E.actionOutcomeDamage(R.actions.power_stab, { perfect: true }), [3]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.power_stab, { perfect: false }), [2]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.power_stab, {}), [2]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.rocket_boots, { perfect: true }), [1]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.rocket_boots, { perfect: false }), [0]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.rocket_boots, {}), [0]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.sword_toss, { perfect: true }), [2]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.sword_toss, { perfect: false }), [0]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.sword_toss, {}), [0]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.infect, { perfect: true }), [2]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.infect, { perfect: false }), [1]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.infect, {}), [1]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.fireball, {}), []);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.focus, {}), []);
  const otherCases = [
    [-50, 1], [0, 1], [24, 1], [24.4, 1], [24.5, 2], [25, 2],
    [49.9, 2], [74, 2], [74.9, 3], [75, 3], [99, 3], [99.9, 4],
    [100, 4], [150, 4], [NaN, 1], [undefined, 1]
  ];
  for (const [percent, expected] of otherCases) {
    assert.deepEqual(
      E.actionOutcomeDamage(R.actions.other, percent === undefined ? {} : { percent: percent }),
      [expected],
      'Dynamite percent ' + percent
    );
  }
});

test('actions spend their SP cost and reject invalid use without side effects', function () {
  assert.equal(E.MAX_SP, 3);
  assert.equal(E.START_NRG, undefined);
  for (const actionId of Object.keys(R.actions)) {
    const action = R.actions[actionId];
    const classId = action.classes ? action.classes[0] : 'vanguard';
    const run = freshCombat({
      classId: classId, affinityId: action.affinity || 'none', enemies: ['nooblet']
    });
    run.moves = R.moveCardIds.slice();
    const e = setEnemyTough(run, 0, 50);
    quietCombat(run, { sp: action.spCost });
    assert.equal(
      E.canUseAction(run, actionId).ok, true,
      actionId + ' should be usable by ' + classId + ' with exactly its spCost'
    );
    const outcome = { bounced: false, perfect: false, percent: 100 };
    const res = E.useAction(run, actionId, e.uid, outcome);
    assert.ok(res.ok, actionId + ' failed: ' + JSON.stringify(res));
    assert.equal(run.stats.actionsUsed, 1, actionId + ' actionsUsed');
    if (actionId === 'focus') {
      assert.equal(run.combat.player.sp, 1, 'Focus grants 1 SP even when it started at 0');
      assert.equal(run.combat.movesThisTurn, E.MAX_MOVES, 'Focus ends the turn immediately');
      assert.equal(res.endedTurn, true, 'Focus reports that it ended the turn');
      assert.equal(res.spGained, 1, 'Focus reports the SP it granted');
      continue;
    }
    assert.equal(run.combat.player.sp, 0, actionId + ' should spend its full spCost');
    assert.equal(
      run.combat.movesThisTurn, action.usesMove === false ? 0 : 1,
      actionId + ' move consumption'
    );
    if (action.spCost > 0) {
      const can = E.canUseAction(run, actionId);
      assert.equal(can.ok, false, actionId + ' should be unaffordable at 0 SP');
      assert.equal(can.error, 'Not enough SP.');
      const snapshot = JSON.stringify(run);
      const rejected = E.useAction(run, actionId, e.uid, { bounced: true, perfect: true, percent: 100 });
      assert.equal(rejected.ok, false);
      assert.equal(rejected.error, 'Not enough SP.');
      assert.equal(JSON.stringify(run), snapshot, actionId + ' rejected use had side effects');
    } else {
      assert.equal(
        E.canUseAction(run, actionId).ok, true,
        actionId + ' is free, so SP cannot block a second move'
      );
    }
  }

  /* A third move is rejected even when SP is plentiful. */
  const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  const e = setEnemyTough(run, 0, 50);
  quietCombat(run, { sp: 3 });
  assert.ok(E.useAction(run, 'sword', e.uid, { perfect: false }).ok);
  assert.ok(E.useAction(run, 'sword', e.uid, { perfect: false }).ok);
  assert.equal(run.combat.movesThisTurn, 2);
  const can = E.canUseAction(run, 'ball');
  assert.equal(can.ok, false);
  assert.equal(can.error, 'You already used both moves this turn.');
  const snapshot = JSON.stringify(run);
  const rejected = E.useAction(run, 'ball', e.uid, { bounced: false });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.error, 'You already used both moves this turn.');
  assert.equal(JSON.stringify(run), snapshot, 'third-move rejection had side effects');

  const unknown = E.canUseAction(run, 'not-an-action');
  assert.equal(unknown.ok, false);
  assert.equal(unknown.error, 'Unknown action.');
  assert.equal(E.useAction(run, 'not-an-action', run.combat.enemies[0].uid, {}).ok, false);

  const mapRun = E.createRun({ classId: 'vanguard', doctrineId: 'training_wheel', seed: 1, now: 0 });
  const notCombat = E.canUseAction(mapRun, 'ball');
  assert.equal(notCombat.ok, false);
  assert.equal(notCombat.error, 'Not in combat.');
  assert.equal(E.useAction(mapRun, 'ball').ok, false);
});

test('actions require a live target and hit the chosen enemy', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet', 'sharp_nooblet', 'cultist_noob'] });
  const e0 = setEnemyTough(run, 0, 50);
  const e1 = setEnemyTough(run, 1, 50);
  const e2 = setEnemyTough(run, 2, 50);
  quietCombat(run);
  const spBefore = run.combat.player.sp;

  let res = E.useAction(run, 'ball', null, { bounced: false });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Choose a target.');
  assert.equal(run.combat.player.sp, spBefore);
  assert.equal(run.combat.movesThisTurn, 0);
  assert.equal(run.stats.actionsUsed, 0);
  assert.equal(e0.hp, 50);
  assert.equal(e1.hp, 50);
  assert.equal(e2.hp, 50);

  res = E.useAction(run, 'ball', 'e999', { bounced: false });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Choose a target.');
  assert.equal(run.combat.player.sp, spBefore);
  assert.equal(run.combat.movesThisTurn, 0);

  e0.alive = false;
  res = E.useAction(run, 'ball', e0.uid, { bounced: false });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Choose a target.');
  assert.equal(run.combat.player.sp, spBefore);
  assert.equal(run.combat.movesThisTurn, 0);
  assert.equal(e2.hp, 50);

  res = E.useAction(run, 'ball', e2.uid, { bounced: false });
  assert.ok(res.ok);
  assert.equal(e2.hp, 49);
  assert.equal(e1.hp, 50);
  assert.equal(run.combat.player.sp, spBefore, 'Ball is free');
  assert.equal(run.combat.movesThisTurn, 1);

  const solo = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  const lone = setEnemyTough(solo, 0, 50);
  quietCombat(solo);
  res = E.useAction(solo, 'ball', null, { bounced: false });
  assert.ok(res.ok);
  assert.equal(lone.hp, 49, 'a lone living enemy is auto-targeted');
  lone.alive = false;
  const noTargets = E.canUseAction(solo, 'ball');
  assert.equal(noTargets.ok, false);
  assert.equal(noTargets.error, 'There are no targets.');
});

test('Sword, Power Stab and Infect can only target the closest living enemy; Sword Toss can target any', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet', 'sharp_nooblet', 'cultist_noob'] });
  const e0 = setEnemyTough(run, 0, 50);
  const e1 = setEnemyTough(run, 1, 50);
  const e2 = setEnemyTough(run, 2, 50);
  quietCombat(run);
  run.moves = ['power_stab', 'infect', 'sword_toss'];
  const spBefore = run.combat.player.sp;

  assert.deepEqual(E.eligibleTargets(run, 'sword').map(function (e) { return e.uid; }), [e0.uid]);
  assert.deepEqual(E.eligibleTargets(run, 'power_stab').map(function (e) { return e.uid; }), [e0.uid]);
  assert.deepEqual(E.eligibleTargets(run, 'infect').map(function (e) { return e.uid; }), [e0.uid]);
  assert.deepEqual(E.eligibleTargets(run, 'sword_toss').map(function (e) { return e.uid; }), [e0.uid, e1.uid, e2.uid]);
  assert.deepEqual(E.eligibleTargets(run, 'ball').map(function (e) { return e.uid; }), [e0.uid, e1.uid, e2.uid]);

  let res = E.useAction(run, 'sword', e1.uid, { perfect: true });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'That move can only target the closest enemy.');
  assert.equal(run.combat.player.sp, spBefore);
  assert.equal(run.combat.movesThisTurn, 0);
  assert.equal(run.stats.actionsUsed, 0);
  assert.equal(e0.hp, 50);
  assert.equal(e1.hp, 50);
  assert.equal(e2.hp, 50);

  res = E.useAction(run, 'sword', e0.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(e0.hp, 47);
  assert.equal(e1.hp, 50);
  assert.equal(e2.hp, 50);
  assert.equal(run.combat.player.sp, spBefore, 'Sword is free');
  assert.equal(run.combat.movesThisTurn, 1);

  resetTurn(run);
  res = E.useAction(run, 'power_stab', e2.uid, { perfect: true });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'That move can only target the closest enemy.');
  assert.equal(run.combat.player.sp, spBefore);
  assert.equal(run.combat.movesThisTurn, 0);

  res = E.useAction(run, 'power_stab', e0.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(e0.hp, 44);
  assert.equal(run.combat.player.sp, spBefore - 1);
  assert.equal(run.combat.movesThisTurn, 1);

  resetTurn(run, { sp: 3 });
  res = E.useAction(run, 'infect', e2.uid, { perfect: true });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'That move can only target the closest enemy.');
  assert.equal(run.combat.player.sp, 3);
  assert.equal(run.combat.movesThisTurn, 0);
  res = E.useAction(run, 'infect', e0.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(e0.hp, 42);
  assert.equal(e0.statuses.poison, 2);
  assert.equal(run.combat.player.sp, 2);
  assert.equal(run.combat.movesThisTurn, 1);

  resetTurn(run, { sp: 3 });
  res = E.useAction(run, 'sword_toss', e2.uid, { perfect: true });
  assert.ok(res.ok, 'Sword Toss can reach past the closest enemy');
  assert.equal(e2.hp, 48);
  assert.equal(e1.hp, 50);
  assert.equal(run.combat.player.sp, 3);
  assert.equal(run.combat.movesThisTurn, 1);

  e0.alive = false;
  assert.deepEqual(E.eligibleTargets(run, 'sword').map(function (e) { return e.uid; }), [e1.uid]);
  assert.deepEqual(E.eligibleTargets(run, 'infect').map(function (e) { return e.uid; }), [e1.uid]);
  assert.deepEqual(E.eligibleTargets(run, 'sword_toss').map(function (e) { return e.uid; }), [e1.uid, e2.uid]);
  resetTurn(run, { sp: 3 });
  res = E.useAction(run, 'sword', e2.uid, { perfect: true });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'That move can only target the closest enemy.');
  res = E.useAction(run, 'sword', e1.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(e1.hp, 47);
  assert.equal(e2.hp, 48);
});

test('SP carries over, regenerates on turns 3/5/7 and moves reset every turn', function () {
  const run = freshCombat({ classId: 'vanguard', doctrineId: 'training_wheel', enemies: ['helmet_noob'] });
  const e = setEnemyTough(run, 0, 50);
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run, { sp: 1 });
  assert.equal(run.combat.turn, 1);
  assert.equal(run.combat.player.sp, 1);
  assert.equal(run.combat.movesThisTurn, 0);

  /* Two free Sword moves fill the turn; the third move is rejected. SP is not
   * reset per turn and free actions leave it alone. */
  assert.ok(E.useAction(run, 'sword', e.uid, { perfect: false }).ok);
  assert.ok(E.useAction(run, 'sword', e.uid, { perfect: false }).ok);
  assert.equal(run.combat.movesThisTurn, 2);
  assert.equal(run.combat.player.sp, 1, 'SP is untouched by free actions');
  assert.equal(E.canUseAction(run, 'ball').ok, false);
  assert.equal(E.canUseAction(run, 'ball').error, 'You already used both moves this turn.');

  /* Turn 2: no regeneration, SP carries over, moves reset. */
  E.endTurn(run);
  assert.equal(run.combat.turn, 2);
  assert.equal(run.combat.player.sp, 1, 'SP does not regenerate on turn 2');
  assert.equal(run.combat.movesThisTurn, 0);
  assert.ok(E.useAction(run, 'sword', e.uid, { perfect: false }).ok);
  assert.ok(E.useAction(run, 'sword', e.uid, { perfect: false }).ok);
  assert.equal(E.canUseAction(run, 'ball').ok, false);
  run.combat.player.sp = 0;

  /* Turn 3: +1 SP after the first pair of completed turns. */
  E.endTurn(run);
  assert.equal(run.combat.turn, 3);
  assert.equal(run.combat.player.sp, 1, 'SP regenerates at the start of turn 3');
  assert.equal(run.combat.movesThisTurn, 0);
  run.combat.player.sp = 0;

  /* Turn 4: no regeneration. */
  E.endTurn(run);
  assert.equal(run.combat.turn, 4);
  assert.equal(run.combat.player.sp, 0, 'no regeneration on turn 4');
  run.combat.player.sp = 2;

  /* Turn 5: +1, capped at MAX_SP. */
  E.endTurn(run);
  assert.equal(run.combat.turn, 5);
  assert.equal(run.combat.player.sp, 3);

  /* Turn 6: no regeneration while capped. */
  E.endTurn(run);
  assert.equal(run.combat.turn, 6);
  assert.equal(run.combat.player.sp, 3);
  run.combat.player.sp = 1;

  /* Turn 7: +1 again. */
  E.endTurn(run);
  assert.equal(run.combat.turn, 7);
  assert.equal(run.combat.player.sp, 2);

  /* Turn 8: no regeneration. */
  E.endTurn(run);
  assert.equal(run.combat.turn, 8);
  assert.equal(run.combat.player.sp, 2);

  /* Turn 9: +1 again. */
  E.endTurn(run);
  assert.equal(run.combat.turn, 9);
  assert.equal(run.combat.player.sp, 3);
  assert.equal(run.phase, 'combat');
});

test('unspent SP is saved between battles, with starting SP as a floor', function () {
  assert.equal(E.bankedSp({ doctrineId: 'training_wheel', gear: [], sp: 0 }), 0);
  assert.equal(E.bankedSp({ doctrineId: 'training_wheel', gear: [], sp: 2 }), 2, 'saved SP is not added on top of starting SP');
  assert.equal(E.bankedSp({ doctrineId: 'hp_plus', gear: ['powercell'], sp: 0 }), 1, 'gear starting SP is a floor');
  assert.equal(E.bankedSp({ doctrineId: 'training_wheel', gear: ['powercell'], sp: 1 }), 1, 'saved SP is not added on top of gear SP');
  assert.equal(E.bankedSp({ doctrineId: 'training_wheel', gear: [], sp: 3 }), 3);
  assert.equal(E.bankedSp({ weaponId: 'knife', doctrineId: 'training_wheel', gear: [], sp: 0 }), 0,
    'weapons no longer contribute starting SP');

  const run = E.createRun({ classId: 'vanguard', doctrineId: 'training_wheel', seed: 4321, now: 0 });
  assert.equal(run.sp, 0, 'a new run starts with no saved SP');
  run.moves = ['linebounce'];

  E.startCombat(run, 'combat', ['borange_boy', 'borange_boy']);
  assert.equal(run.combat.player.sp, 0);
  run.combat.player.sp = 2;
  let res = E.useAction(run, 'linebounce', null, {});
  assert.ok(res.ok);
  assert.equal(run.phase, 'reward');
  assert.equal(run.combat.player.sp, 1);
  assert.equal(run.sp, 1, 'unspent SP is saved when combat ends');

  E.startCombat(run, 'combat', ['borange_boy']);
  assert.equal(run.combat.player.sp, 1, 'the next battle starts with the saved SP');
  res = E.useAction(run, 'linebounce', null, {});
  assert.ok(res.ok);
  assert.equal(run.combat.player.sp, 0);
  assert.equal(run.sp, 0);

  run.gear = ['powercell'];
  E.startCombat(run, 'combat', ['borange_boy']);
  assert.equal(run.combat.player.sp, 1, 'gear starting SP is a floor when saved SP is lower');
  run.combat.player.sp = 2;
  run.sp = 2;
  E.startCombat(run, 'combat', ['borange_boy']);
  assert.equal(run.combat.player.sp, 2, 'starting SP does not add on top of saved SP');
});

test('Ball deals 1 or 2 damage and tracks hits, SP, moves and stats', function () {
  let run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  let e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  let res = E.useAction(run, 'ball', e.uid, { bounced: false });
  assert.ok(res.ok);
  assert.equal(res.damage, 1);
  assert.equal(res.hits, 1);
  assert.equal(e.hp, 49);
  assert.equal(run.combat.player.sp, 3, 'Ball is free');
  assert.equal(run.combat.movesThisTurn, 1);
  assert.equal(run.stats.actionsUsed, 1);
  assert.equal(run.stats.damageDealt, 1);

  run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  res = E.useAction(run, 'ball', e.uid, { bounced: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 2);
  assert.equal(res.hits, 2);
  assert.equal(e.hp, 48);
  assert.equal(run.combat.player.sp, 3, 'a bounced Ball is still one free move');
  assert.equal(run.combat.movesThisTurn, 1, 'both hits belong to one move');
  assert.equal(run.stats.actionsUsed, 1);
  assert.equal(run.stats.damageDealt, 2);
});

test('staged Ball first hit lands, the second hit is 1 damage, and the bounce is free', function () {
  let run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  let e = setEnemyTough(run, 0, 50);
  quietCombat(run);

  const firstFx = [];
  let res = E.useBallFirstHit(run, e.uid, { bounced: true }, firstFx);
  assert.ok(res.ok);
  assert.equal(res.damage, 1);
  assert.equal(res.hits, 1);
  assert.equal(res.canBounce, true);
  assert.equal(e.hp, 49);
  assert.equal(run.combat.player.sp, 3);
  assert.equal(run.stats.actionsUsed, 1);
  assert.equal(run.combat.movesThisTurn, 1, 'the first hit consumes the Ball move');
  assert.equal(run.stats.damageDealt, 1);
  assert.equal(firstFx.length, 1);
  assert.equal(firstFx[0].hpAfter, 49);

  const bounceFx = [];
  res = E.useBallBounce(run, e.uid, bounceFx);
  assert.ok(res.ok);
  assert.equal(res.damage, 1);
  assert.equal(res.hits, 1);
  assert.equal(e.hp, 48);
  assert.equal(run.combat.player.sp, 3, 'the bounce follow-up does not cost SP');
  assert.equal(run.combat.movesThisTurn, 1, 'the bounce follow-up does not consume another move');
  assert.equal(run.stats.actionsUsed, 1, 'both hits belong to the same action');
  assert.equal(run.stats.damageDealt, 2);
  assert.equal(bounceFx.length, 1);
  assert.equal(bounceFx[0].hpAfter, 48);
  assert.equal(E.canUseAction(run, 'sword').ok, true, 'the second move is still available');

  run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  res = E.useBallFirstHit(run, e.uid, { bounced: false });
  assert.ok(res.ok);
  assert.equal(res.canBounce, false, 'no click means no bounce follow-up');
  assert.equal(e.hp, 49);
  assert.equal(run.combat.player.sp, 3);
  assert.equal(run.combat.movesThisTurn, 1);
});

test('staged Ball bounce respects Predator and rejects dead targets', function () {
  let run = freshCombat({ classId: 'ghost', enemies: ['helmet_noob'] });
  let e = setEnemyTough(run, 0, 50);
  quietCombat(run, { firstHitUsed: false });
  let res = E.useBallFirstHit(run, e.uid, { bounced: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 3, 'the first hit still gets Ghost Predator');
  assert.equal(res.canBounce, true);
  assert.equal(e.hp, 47);
  assert.equal(run.combat.flags.firstHitUsed, true);
  assert.equal(run.combat.movesThisTurn, 1);
  res = E.useBallBounce(run, e.uid);
  assert.ok(res.ok);
  assert.equal(res.damage, 1, 'the bounce hit does not repeat the first-hit bonus');
  assert.equal(e.hp, 46);
  assert.equal(run.combat.movesThisTurn, 1);

  run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  e = setEnemyTough(run, 0, 1);
  quietCombat(run);
  res = E.useBallFirstHit(run, e.uid, { bounced: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 1);
  assert.equal(res.canBounce, false, 'a dead target cannot be hit by the bounce');
  assert.equal(e.alive, false);
  assert.equal(run.phase, 'reward');
  assert.equal(E.useBallBounce(run, e.uid).ok, false);
});

test('Sword deals 2 or 3 damage by timing and is free', function () {
  let run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  let e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  let res = E.useAction(run, 'sword', e.uid, { perfect: false });
  assert.ok(res.ok);
  assert.equal(res.damage, 2);
  assert.equal(res.hits, 1);
  assert.equal(e.hp, 48);
  assert.equal(run.combat.player.sp, 3);
  assert.equal(run.combat.movesThisTurn, 1);

  run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 3);
  assert.equal(res.hits, 1);
  assert.equal(e.hp, 47);
  assert.equal(run.combat.player.sp, 3);
});

test('Dynamite deals 1, 2, 3 or 4 damage by charge and costs 2 SP', function () {
  const cases = [[0, 1], [25, 2], [75, 3], [100, 4]];
  for (const [percent, expected] of cases) {
    const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
    const e = setEnemyTough(run, 0, 50);
    quietCombat(run, { sp: 2 });
    const res = E.useAction(run, 'other', e.uid, { percent: percent });
    assert.ok(res.ok, 'Dynamite ' + percent + '% failed');
    assert.equal(res.damage, expected, 'Dynamite ' + percent + '% damage');
    assert.equal(res.hits, expected > 0 ? 1 : 0, 'Dynamite ' + percent + '% hits');
    assert.equal(e.hp, 50 - expected);
    assert.equal(run.combat.player.sp, 0, 'Dynamite costs 2 SP');
    assert.equal(run.combat.movesThisTurn, 1);
    assert.equal(run.stats.actionsUsed, 1);
  }
});

test('Dynamite pierces Block without consuming it', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  const e = setEnemyTough(run, 0, 50);
  quietCombat(run, { sp: 2 });
  e.block = 7;
  const res = E.useAction(run, 'other', e.uid, { percent: 100 });
  assert.ok(res.ok);
  assert.equal(res.damage, 4);
  assert.equal(e.hp, 46, 'all 4 Dynamite damage ignores Block');
  assert.equal(e.block, 7, 'pierced Block is not consumed');
});

test('Strength, Weak, Vulnerable and Block combine in action damage', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  const e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  const p = run.combat.player;
  p.statuses.strength = 2;
  p.statuses.weak = 1;
  e.statuses.vulnerable = 1;
  e.block = 1;
  const res = E.useAction(run, 'ball', e.uid, { bounced: true });
  /* Per hit: floor((1 + 2) * 0.75) = 2, then floor(2 * 1.5) = 3.
   * Enemy Block absorbs the first hit's 3, so HP loss is 2 + 3 = 5. */
  assert.ok(res.ok);
  assert.equal(res.damage, 5);
  assert.equal(res.hits, 2);
  assert.equal(e.hp, 45);
  assert.equal(e.block, 0);
  assert.equal(run.stats.damageDealt, 5);
});

test('Ghost first-hit bonus applies once per combat to the first damaging hit', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['helmet_noob'] });
  const e = setEnemyTough(run, 0, 50);
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run, { firstHitUsed: false });
  assert.equal(run.combat.player.sp, E.MAX_SP, 'the helper fills SP to the cap');
  assert.equal(run.combat.flags.firstHitUsed, false);

  let res = E.useAction(run, 'ball', e.uid, { bounced: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 4, '3 on the first hit (1 + 2) and 1 on the second');
  assert.equal(res.hits, 2);
  assert.equal(e.hp, 46);
  assert.equal(run.combat.flags.firstHitUsed, true);
  assert.equal(run.combat.movesThisTurn, 1);

  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.equal(res.damage, 3, 'later actions get no Predator bonus');
  assert.equal(e.hp, 43);
  assert.equal(run.combat.movesThisTurn, 2);

  E.endTurn(run);
  assert.equal(run.phase, 'combat');
  assert.equal(run.combat.movesThisTurn, 0, 'moves reset on the new turn');
  assert.equal(run.combat.flags.firstHitUsed, true, 'the bonus does not reset each turn');
  e.block = 0;
  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.equal(res.damage, 3, 'still no Predator bonus on later turns');
  assert.equal(e.hp, 40);
});

test('Ghost first-hit bonus skips zero-damage actions', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['helmet_noob'] });
  const e = setEnemyTough(run, 0, 50);
  quietCombat(run, { firstHitUsed: false });
  run.moves = ['rocket_boots'];

  let res = E.useAction(run, 'rocket_boots', e.uid, { perfect: false });
  assert.ok(res.ok);
  assert.equal(res.damage, 0);
  assert.equal(res.hits, 0);
  assert.equal(run.combat.flags.firstHitUsed, false, 'a zero-damage action does not consume the bonus');
  assert.equal(e.hp, 50);
  assert.equal(run.combat.player.sp, 2, 'a missed Rocket Boots costs 1 SP');
  assert.equal(run.combat.movesThisTurn, 1);

  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 5, '3 base + 2 Predator');
  assert.equal(e.hp, 45);
  assert.equal(run.combat.flags.firstHitUsed, true);
  assert.equal(run.combat.movesThisTurn, 2);
});

test('Vanguard starts with Defense and Cipher no longer starts enemies Vulnerable', function () {
  const vanguard = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  assert.equal(vanguard.combat.player.defense, 1);
  assert.equal(vanguard.combat.player.block, 0, 'Vanguard no longer starts with class Block');
  const cipher = freshCombat({ classId: 'cipher', enemies: ['nooblet', 'sharp_nooblet'] });
  for (const e of cipher.combat.enemies) {
    assert.equal(e.statuses.vulnerable, 0, 'Cipher no longer auto-applies Vulnerable');
    assert.equal(e.statuses.defenseDown, 0);
  }
  assert.equal(cipher.combat.player.block, 0);
  assert.equal(cipher.combat.player.defense, 0);
  for (const classId of ['ghost', 'wraith']) {
    const other = freshCombat({ classId: classId, enemies: ['nooblet'] });
    assert.equal(other.combat.player.defense, 0, classId + ' has no Defense');
    assert.equal(other.combat.player.block, 0);
  }
});

test('Vanguard Defense reduces enemy attack previews and per-hit damage', function () {
  let run = freshCombat({ classId: 'vanguard', enemies: ['helmet_noob'] });
  let e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  let part = E.getIntent(run, e).parts[0];
  assert.equal(part.kind, 'atk');
  assert.equal(part.value, 1, 'Slam: round(3 * 0.7) = 2, minus Defense 1 = 1');
  assert.equal(part.hits, 1);
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 49, 'the actual Slam hit deals 1');
  assert.equal(run.stats.damageTaken, 1);

  run = freshCombat({ classId: 'vanguard', enemies: ['blue_noob'] });
  e = run.combat.enemies[0];
  e.pattern = ['c'];
  e.moveIndex = 0;
  quietCombat(run);
  part = E.getIntent(run, e).parts[0];
  assert.equal(part.value, 1, 'Double Tap: round(3 * 0.7) = 2 per hit, minus Defense 1 = 1');
  assert.equal(part.hits, 2);
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 48, 'both Double Tap hits are reduced by Defense');
  assert.equal(run.stats.damageTaken, 2);
});

test('Vanguard Defense floors at zero and leaves Burn and Toxin ticks alone', function () {
  let run = freshCombat({ classId: 'vanguard', enemies: ['helmet_noob'] });
  let e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.defense = 5;
  assert.equal(E.getIntent(run, e).parts[0].value, 0, 'damage floors at zero');
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 50, 'a fully deflected attack deals nothing');
  assert.equal(run.stats.damageTaken, 0);

  run = freshCombat({ classId: 'vanguard', enemies: ['helmet_noob'] });
  e = run.combat.enemies[0];
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  run.combat.player.statuses.burn = 2;
  run.combat.player.statuses.toxin = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 47, 'Burn now deals 1 and Toxin deals 2; both ignore Defense and Block');
  assert.equal(run.combat.player.statuses.burn, 1);
  assert.equal(run.combat.player.statuses.toxin, 1);
});

test('Vanguard Defense combines with gear Block and the new doctrines grant no start Block', function () {
  const bare = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  assert.equal(bare.combat.player.defense, 1);
  assert.equal(bare.combat.player.block, 0, 'no class start Block');
  for (const doctrineId of ['training_wheel', 'hp_plus', 'card_choice']) {
    const run = freshCombat({ classId: 'vanguard', doctrineId: doctrineId, enemies: ['nooblet'] });
    assert.equal(run.combat.player.block, 0, doctrineId + ' should not grant Block');
    assert.equal(run.combat.player.defense, 1, doctrineId + ' keeps class Defense');
  }
  const plated = freshCombat({ classId: 'vanguard', gear: ['plating'], enemies: ['nooblet'] });
  assert.equal(plated.combat.player.block, 3, 'Reinforced Plating grants its 3 Block');

  const run = freshCombat({
    classId: 'vanguard',
    enemies: ['hungry_wolf'],
    gear: ['plating']
  });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  run.combat.player.hp = 15;
  assert.equal(run.combat.player.defense, 1);
  assert.equal(run.combat.player.block, 3);
  assert.equal(E.getIntent(run, e).parts[0].value, 1);
  const fx = [];
  E.endTurn(run, fx);
  assert.equal(run.combat.player.hp, 15);
  assert.equal(run.phase, 'combat');
  assert.equal(fx.length, 1);
  assert.equal(fx[0].incoming, 1);
  assert.equal(fx[0].blocked, 1);
  assert.equal(fx[0].hpLoss, 0);
  assert.equal(fx[0].blockBefore, 3);
  assert.equal(fx[0].blockAfter, 2);
});

test('Cipher Defense Down marks every living enemy for 1 SP', function () {
  const run = freshCombat({ classId: 'cipher', enemies: ['nooblet', 'sharp_nooblet', 'cultist_noob'] });
  const e0 = setEnemyTough(run, 0, 50);
  const e1 = setEnemyTough(run, 1, 50);
  const e2 = setEnemyTough(run, 2, 50);
  e2.alive = false;
  quietCombat(run);
  const strategies = R.actionCategoriesFor('cipher').find(function (c) { return c.id === 'strategies'; });
  assert.equal(strategies.actionId, undefined, 'Strategies is a menu, not a fixed action');
  assert.equal(strategies.menu, true);
  assert.equal(R.actionCategoriesById.strategies.actionId, undefined);
  assert.deepEqual(
    R.actionsInCategory(run, 'strategies').map(function (action) { return action.id; }),
    ['defense_down'],
    'Cipher finds Defense Down through the Strategies category'
  );
  const outsider = freshCombat({ classId: 'wraith', enemies: ['nooblet'] });
  assert.equal(E.canUseAction(outsider, 'defense_down').ok, false);
  assert.equal(E.useAction(outsider, 'defense_down', null, {}).error, 'That action is not available to this class.');

  const res = E.useAction(run, 'defense_down', null, {});
  assert.ok(res.ok);
  assert.equal(res.damage, 0);
  assert.equal(res.hits, 0);
  assert.equal(run.combat.player.sp, 2, 'Defense Down costs 1 SP');
  assert.equal(run.combat.movesThisTurn, 1);
  assert.equal(run.stats.actionsUsed, 1);
  for (const enemy of [e0, e1]) {
    assert.equal(enemy.statuses.defenseDown, 2);
    assert.equal(enemy.statuses.vulnerable, 0);
    assert.equal(enemy.hp, 50);
  }
  assert.equal(e2.statuses.defenseDown, 0, 'dead enemies are not marked');
  assert.equal(e2.hp, 50);
});

test('Cipher Defense Down adds +1 per hit after Vulnerable and before Block', function () {
  const run = freshCombat({ classId: 'cipher', enemies: ['nooblet'] });
  const e = setEnemyTough(run, 0, 50);
  quietCombat(run);

  assert.ok(E.useAction(run, 'defense_down', e.uid, {}).ok);
  assert.equal(e.statuses.defenseDown, 2);
  assert.equal(run.combat.player.sp, 2);
  resetTurn(run);
  let res = E.useAction(run, 'ball', e.uid, { bounced: true });
  assert.equal(res.damage, 4, 'two hits of (1 + 1)');
  assert.equal(res.hits, 2);
  assert.equal(e.hp, 46);
  assert.equal(run.combat.player.sp, 2, 'Ball is free');

  e.statuses.defenseDown = 4;
  resetTurn(run);
  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.equal(res.damage, 4, '3 base + 1 Defense Down; 4 stacks still add only +1 per hit');
  assert.equal(e.hp, 42);

  e.statuses.vulnerable = 1;
  e.statuses.defenseDown = 1;
  resetTurn(run);
  res = E.useAction(run, 'ball', e.uid, { bounced: false });
  assert.equal(res.damage, 2, 'floor(1 * 1.5) = 1, then Defense Down adds +1');
  assert.equal(e.hp, 40);

  e.statuses.vulnerable = 0;
  e.statuses.defenseDown = 1;
  e.block = 2;
  resetTurn(run);
  res = E.useAction(run, 'ball', e.uid, { bounced: false });
  assert.equal(res.damage, 0, 'Defense Down adds before Block, which absorbs all 2');
  assert.equal(e.hp, 40);
  assert.equal(e.block, 0);
  assert.equal(run.combat.player.sp, 2, 'only Defense Down cost SP');
});

test('Cipher Defense Down decays at the end of each afflicted enemy turn', function () {
  const run = freshCombat({ classId: 'cipher', enemies: ['helmet_noob', 'nooblet'] });
  const e0 = setEnemyTough(run, 0, 50);
  const e1 = setEnemyTough(run, 1, 50);
  for (const e of [e0, e1]) {
    e.pattern = ['b'];
    e.moveIndex = 0;
  }
  quietCombat(run);
  run.combat.player.hp = 50;
  assert.ok(E.useAction(run, 'defense_down', null, {}).ok);
  assert.equal(run.combat.player.sp, 2, 'Defense Down costs 1 SP');
  assert.equal(e0.statuses.defenseDown, 2);
  assert.equal(e1.statuses.defenseDown, 2);

  E.endTurn(run);
  assert.equal(run.phase, 'combat');
  assert.equal(e0.statuses.defenseDown, 1);
  assert.equal(e1.statuses.defenseDown, 1);
  E.endTurn(run);
  assert.equal(e0.statuses.defenseDown, 0);
  assert.equal(e1.statuses.defenseDown, 0);
});

test('Wraith Launcher replaces Ball and splashes nearest living neighbors', function () {
  const enemies = ['nooblet', 'sharp_nooblet', 'cultist_noob'];
  let run = freshCombat({ classId: 'wraith', enemies: enemies });
  let e0 = setEnemyTough(run, 0, 50);
  let e1 = setEnemyTough(run, 1, 50);
  let e2 = setEnemyTough(run, 2, 50);
  quietCombat(run, { sp: 0 });

  const ball = E.canUseAction(run, 'ball');
  assert.equal(ball.ok, false);
  assert.equal(ball.error, 'That action is not available to this class.');
  const ballUse = E.useAction(run, 'ball', e1.uid, { bounced: true });
  assert.equal(ballUse.ok, false);
  assert.equal(ballUse.error, 'That action is not available to this class.');
  assert.equal(run.combat.player.sp, 0, 'the rejected Ball costs no SP');
  assert.equal(run.combat.movesThisTurn, 0, 'the rejected Ball consumes no move');

  let res = E.useAction(run, 'launcher', e1.uid, {});
  assert.ok(res.ok, 'Launcher is usable at 0 SP');
  assert.equal(res.damage, 4, '2 to the target and 1 to each neighbor');
  assert.equal(res.hits, 3);
  assert.equal(e0.hp, 49);
  assert.equal(e1.hp, 48);
  assert.equal(e2.hp, 49);
  assert.equal(run.combat.player.sp, 0, 'Launcher is free, not a 1 SP ability');
  assert.equal(run.combat.movesThisTurn, 1);
  assert.equal(run.combat.player.block, 0, 'Wraith no longer gains Siphon Block');

  run = freshCombat({ classId: 'wraith', enemies: enemies });
  e0 = setEnemyTough(run, 0, 50);
  e1 = setEnemyTough(run, 1, 50);
  e2 = setEnemyTough(run, 2, 50);
  quietCombat(run);
  res = E.useAction(run, 'launcher', e0.uid, {});
  assert.equal(res.damage, 3, 'an edge target has only one neighbor');
  assert.equal(res.hits, 2);
  assert.equal(e0.hp, 48);
  assert.equal(e1.hp, 49);
  assert.equal(e2.hp, 50);

  run = freshCombat({ classId: 'wraith', enemies: enemies });
  e0 = setEnemyTough(run, 0, 50);
  e1 = setEnemyTough(run, 1, 50);
  e2 = setEnemyTough(run, 2, 50);
  e1.alive = false;
  quietCombat(run);
  res = E.useAction(run, 'launcher', e2.uid, {});
  assert.equal(res.damage, 3, 'splash skips a dead gap to the next living enemy');
  assert.equal(res.hits, 2);
  assert.equal(e0.hp, 49);
  assert.equal(e1.hp, 50);
  assert.equal(e2.hp, 48);
  assert.equal(e1.alive, false);

  run = freshCombat({ classId: 'wraith', enemies: ['nooblet'] });
  e0 = setEnemyTough(run, 0, 50);
  quietCombat(run);
  res = E.useAction(run, 'launcher', e0.uid, {});
  assert.equal(res.damage, 2, 'a lone target has no splash targets');
  assert.equal(res.hits, 1);
  assert.equal(e0.hp, 48);
});

test('Wraith Launcher splash is a real attack for Strength, Weak and Vulnerable', function () {
  const enemies = ['nooblet', 'sharp_nooblet', 'cultist_noob'];

  let run = freshCombat({ classId: 'wraith', enemies: enemies });
  let e0 = setEnemyTough(run, 0, 50);
  let e1 = setEnemyTough(run, 1, 50);
  let e2 = setEnemyTough(run, 2, 50);
  quietCombat(run);
  run.combat.player.statuses.strength = 2;
  let res = E.useAction(run, 'launcher', e1.uid, {});
  assert.equal(res.damage, 10, '4 primary + 3 on each splash');
  assert.equal(res.hits, 3);
  assert.equal(e1.hp, 46);
  assert.equal(e0.hp, 47);
  assert.equal(e2.hp, 47);

  run = freshCombat({ classId: 'wraith', enemies: enemies });
  e0 = setEnemyTough(run, 0, 50);
  e1 = setEnemyTough(run, 1, 50);
  e2 = setEnemyTough(run, 2, 50);
  quietCombat(run);
  run.combat.player.statuses.weak = 1;
  res = E.useAction(run, 'launcher', e1.uid, {});
  assert.equal(res.damage, 1, 'primary floor(2 * 0.75) = 1, each splash floor(1 * 0.75) = 0');
  assert.equal(res.hits, 3);
  assert.equal(e1.hp, 49);
  assert.equal(e0.hp, 50);
  assert.equal(e2.hp, 50);

  run = freshCombat({ classId: 'wraith', enemies: enemies });
  e0 = setEnemyTough(run, 0, 50);
  e1 = setEnemyTough(run, 1, 50);
  e2 = setEnemyTough(run, 2, 50);
  quietCombat(run);
  e1.statuses.vulnerable = 1;
  res = E.useAction(run, 'launcher', e1.uid, {});
  assert.equal(res.damage, 5, 'primary floor(2 * 1.5) = 3, each splash floor(1 * 1.5) = 1');
  assert.equal(res.hits, 3);
  assert.equal(e1.hp, 47);
  assert.equal(e0.hp, 49);
  assert.equal(e2.hp, 49);
});

test('Wraith Launcher splash uses Defense Down and per-target Block', function () {
  const enemies = ['nooblet', 'sharp_nooblet', 'cultist_noob'];

  let run = freshCombat({ classId: 'wraith', enemies: enemies });
  let e0 = setEnemyTough(run, 0, 50);
  let e1 = setEnemyTough(run, 1, 50);
  let e2 = setEnemyTough(run, 2, 50);
  quietCombat(run);
  e0.statuses.defenseDown = 2;
  e1.statuses.defenseDown = 2;
  e2.statuses.defenseDown = 2;
  let res = E.useAction(run, 'launcher', e1.uid, {});
  assert.equal(res.damage, 7, '3 primary + 2 on each splash');
  assert.equal(res.hits, 3);
  assert.equal(e1.hp, 47);
  assert.equal(e0.hp, 48);
  assert.equal(e2.hp, 48);

  run = freshCombat({ classId: 'wraith', enemies: enemies });
  e0 = setEnemyTough(run, 0, 50);
  e1 = setEnemyTough(run, 1, 50);
  e2 = setEnemyTough(run, 2, 50);
  quietCombat(run);
  e0.block = 1;
  e1.block = 2;
  e2.block = 0;
  res = E.useAction(run, 'launcher', e1.uid, {});
  assert.equal(res.damage, 1, 'only the unblocked splash reaches HP');
  assert.equal(res.hits, 3);
  assert.equal(e0.hp, 50);
  assert.equal(e1.hp, 50);
  assert.equal(e2.hp, 49);
  assert.equal(e0.block, 0);
  assert.equal(e1.block, 0);
  assert.equal(e2.block, 0);
});

/* ------------------------------------------------------------------ */
/* Loadout and gear passives                                           */
/* ------------------------------------------------------------------ */
test('doctrine and gear bonuses apply at combat start, including max HP and SP', function () {
  let run = freshCombat({ classId: 'ghost', doctrineId: 'training_wheel', enemies: ['nooblet'] });
  assert.equal(run.combat.player.statuses.strength, 0, 'the removed weapon Strength bonus is gone');
  assert.equal(run.maxHp, 15);
  assert.equal(run.combat.player.hp, 15, 'starting current HP equals max HP');
  assert.equal(run.combat.player.sp, 0, 'Training Wheel grants no starting SP');
  assert.equal(run.combat.player.maxSp, E.MAX_SP);
  assert.ok(!('firstTurnDraw' in run.combat.flags));

  run = freshCombat({ classId: 'ghost', doctrineId: 'hp_plus', enemies: ['nooblet'] });
  assert.equal(run.maxHp, 25, 'base 15 + HP+ 10');
  assert.equal(run.hp, 25);
  assert.equal(run.combat.player.hp, 25);
  assert.equal(run.combat.player.block, 0, 'HP+ does not grant Block');
  assert.equal(run.combat.player.sp, 0, 'HP+ grants no starting SP');

  run = freshCombat({ classId: 'vanguard', doctrineId: 'training_wheel', enemies: ['nooblet'] });
  assert.equal(run.combat.player.block, 0, 'Vanguard no longer starts with class Block');
  assert.equal(run.combat.player.defense, 1);
  assert.equal(run.combat.player.sp, 0);

  run = freshCombat({
    classId: 'ghost',
    doctrineId: 'card_choice',
    starterCardId: 'focus',
    enemies: ['nooblet']
  });
  assert.equal(run.starterCardId, 'focus');
  assert.deepEqual(run.moves, ['focus']);
  assert.equal(run.maxHp, 15, 'Card Choice does not change HP');
  assert.equal(run.combat.player.sp, 0, 'Card Choice grants no starting SP');
  assert.equal(E.canUseAction(run, 'focus').ok, true, 'the starting card is usable in combat');

  /* Affinity never changes HP or starting SP. */
  for (const affinityId of R.affinityIds) {
    run = freshCombat({ classId: 'ghost', affinityId: affinityId, doctrineId: 'training_wheel', enemies: ['nooblet'] });
    assert.equal(run.maxHp, 15, affinityId + ' max HP');
    assert.equal(run.combat.player.sp, 0, affinityId + ' starting SP');
  }

  /* Power Cell is the only starting-SP source in the current content. */
  run = freshCombat({ classId: 'ghost', doctrineId: 'training_wheel', gear: ['powercell'], enemies: ['nooblet'] });
  assert.equal(run.combat.player.sp, 1, 'Power Cell grants 1 starting SP');
});

test('E.startingSp sums only doctrine and gear startSp, and caps at 3', function () {
  assert.equal(E.startingSp({ doctrineId: 'training_wheel', gear: [] }), 0);
  assert.equal(E.startingSp({ doctrineId: 'hp_plus', gear: [] }), 0);
  assert.equal(E.startingSp({ doctrineId: 'card_choice', gear: [] }), 0);
  assert.equal(E.startingSp({ doctrineId: 'training_wheel', gear: ['powercell'] }), 1);
  assert.equal(E.startingSp({ doctrineId: 'training_wheel', gear: ['powercell', 'powercell'] }), 2);
  assert.equal(E.startingSp({ doctrineId: 'training_wheel', gear: ['powercell', 'powercell', 'powercell'] }), 3, 'capped at MAX_SP');
  assert.equal(E.startingSp({ doctrineId: 'hp_plus', gear: ['powercell', 'powercell'] }), 2);
  assert.equal(E.startingSp({ doctrineId: 'hp_plus', gear: ['powercell'] }), 1);
  assert.equal(E.startingSp({ weaponId: 'knife', doctrineId: 'training_wheel', gear: [] }), 0, 'weapons are ignored');
  assert.equal(E.startingSp({ weaponId: 'knife', doctrineId: 'training_wheel', gear: ['powercell'] }), 1, 'weapons are ignored next to gear');
  assert.equal(E.startingSp({ weaponId: 'rifle', doctrineId: 'hp_plus', gear: ['powercell', 'powercell'] }), 2);
  assert.equal(E.startingSp(null), 0);

  const noDoctrineSp = freshCombat({ classId: 'ghost', doctrineId: 'training_wheel', gear: ['powercell'], enemies: ['nooblet'] });
  assert.equal(noDoctrineSp.combat.player.sp, 1, 'Power Cell adds 1 to a kit with no other startSp');
  const twoSources = freshCombat({ classId: 'ghost', doctrineId: 'training_wheel', gear: ['powercell', 'powercell'], enemies: ['nooblet'] });
  assert.equal(twoSources.combat.player.sp, 2, 'gear starting SP adds up');
});

test('E.startingSp includes a doctrine startSp and caps doctrine plus gear at 3', function () {
  /* Current doctrines do not define startSp, but the engine rule still adds it.
   * Install one temporarily and restore the content table afterwards. */
  const doctrine = R.doctrines.training_wheel;
  const hadStartSp = Object.prototype.hasOwnProperty.call(doctrine, 'startSp');
  const previous = doctrine.startSp;
  doctrine.startSp = 2;
  try {
    assert.equal(E.startingSp({ doctrineId: 'training_wheel', gear: [] }), 2);
    assert.equal(E.startingSp({ doctrineId: 'training_wheel', gear: ['powercell'] }), 3);
    assert.equal(E.startingSp({ doctrineId: 'training_wheel', gear: ['powercell', 'powercell'] }), 3, 'capped at MAX_SP');
    assert.equal(E.startingSp({ weaponId: 'knife', doctrineId: 'training_wheel', gear: [] }), 2, 'weapons are ignored');
    assert.equal(E.bankedSp({ doctrineId: 'training_wheel', gear: [], sp: 0 }), 2);
    const run = E.createRun({ classId: 'ghost', doctrineId: 'training_wheel', seed: 1, now: 0 });
    E.startCombat(run, 'combat', ['nooblet']);
    assert.equal(run.combat.player.sp, 2, 'doctrine startSp reaches combat start');
  } finally {
    if (hadStartSp) doctrine.startSp = previous;
    else delete doctrine.startSp;
  }
  assert.equal(E.startingSp({ doctrineId: 'training_wheel', gear: [] }), 0, 'content was restored');
});

test('gear start hooks apply and stack with loadout bonuses', function () {
  const run = freshCombat({
    classId: 'ghost',
    doctrineId: 'hp_plus',
    enemies: ['nooblet'],
    gear: ['plating', 'powercell', 'stim', 'dampener', 'thorn', 'stims']
  });
  const p = run.combat.player;
  assert.equal(run.maxHp, 25, 'base 15 + HP+ 10');
  assert.equal(p.block, 3, 'Reinforced Plating 3');
  assert.equal(p.statuses.strength, 1);
  assert.equal(p.statuses.dexterity, 1);
  assert.equal(p.statuses.thorns, 2);
  assert.equal(p.statuses.regen, 1);
  assert.equal(p.sp, 1, 'Power Cell grants 1 starting SP');
  assert.equal(p.maxSp, E.MAX_SP);
  assert.ok(!('firstTurnEnergy' in run.combat.flags));
  assert.equal(p.statuses.vulnerable, 0);
  assert.equal(p.statuses.weak, 0);
  assert.equal(p.statuses.frail, 0);
});

test('Ration Pack heals after combat up to max HP', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet'], gear: ['ration'] });
  const e = setEnemyTough(run, 0, 1);
  quietCombat(run);
  run.combat.player.hp = 5;
  const res = E.useAction(run, 'ball', e.uid, { bounced: false });
  assert.ok(res.ok);
  assert.equal(run.phase, 'reward');
  assert.equal(run.hp, 10, '5 HP + 1 standard recovery + 4 Ration Pack');
  assert.equal(run.combat.player.hp, 10);
});

test('winning any battle restores 1 HP up to max HP', function () {
  const cases = [
    { kind: 'combat', enemy: 'nooblet' },
    { kind: 'elite', enemy: 'blue_noob' },
    { kind: 'boss', enemy: 'robur' }
  ];
  for (const spec of cases) {
    const run = freshCombat({ classId: 'ghost', kind: spec.kind, enemies: [spec.enemy] });
    const e = setEnemyTough(run, 0, 1);
    quietCombat(run);
    run.combat.player.hp = 5;
    const res = E.useAction(run, 'ball', e.uid, { bounced: false });
    assert.ok(res.ok, spec.kind + ' victory action');
    assert.equal(run.phase, 'reward', spec.kind + ' victory phase');
    assert.equal(run.combat.player.hp, 6, spec.kind + ' heals 1 HP');
    assert.equal(run.hp, 6, spec.kind + ' run HP');
    assert.match(run.combat.log.join(' '), /recover 1 HP after the battle/, spec.kind + ' recovery log');
  }

  const capped = freshCombat({ classId: 'ghost', enemies: ['nooblet'] });
  const cappedEnemy = setEnemyTough(capped, 0, 1);
  quietCombat(capped);
  capped.combat.player.hp = capped.maxHp;
  assert.ok(E.useAction(capped, 'ball', cappedEnemy.uid, { bounced: false }).ok);
  assert.equal(capped.combat.player.hp, capped.maxHp, 'post-battle healing is capped at max HP');
});

test('Munitions Cache increases combat CRED by 25%', function () {
  function creditsFor(gear) {
    const run = freshCombat({ classId: 'ghost', enemies: ['nooblet'], gear: gear, seed: 4242 });
    const e = setEnemyTough(run, 0, 1);
    quietCombat(run);
    const res = E.useAction(run, 'ball', e.uid, { bounced: false });
    assert.ok(res.ok);
    return run.rewards.credits;
  }
  const base = creditsFor([]);
  const boosted = creditsFor(['cache']);
  assert.ok(base >= 18 && base <= 26);
  assert.equal(boosted, Math.round(base * 1.25));
});

test('Lucky Ledger discounts gear and heal prices by 20%', function () {
  const normal = E.createRun({ classId: 'ghost', doctrineId: 'training_wheel', seed: 99, now: 0 });
  const cheap = E.createRun({ classId: 'ghost', doctrineId: 'training_wheel', seed: 99, now: 0 });
  cheap.gear = ['ledger'];
  const s1 = E.generateShop(normal);
  const s2 = E.generateShop(cheap);
  assert.ok(s1.gear && s2.gear);
  assert.equal(s1.gear.gearId, s2.gear.gearId, 'seed 99 picks a non-common gear, so Ledger does not change the pool');
  assert.equal(s1.services.heal.price, 35);
  assert.equal(s2.services.heal.price, 28);
  const rarity = R.gearById[s1.gear.gearId].rarity;
  assert.equal(s1.gear.price, { common: 85, uncommon: 115, rare: 145 }[rarity]);
  assert.equal(s2.gear.price, Math.round(s1.gear.price * 0.8));
});

test('atomic endTurn: Emergency Beacon saves the player once, then the run revive follows', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet'], gear: ['beacon'] });
  assert.equal(run.revivesLeft, 1, 'every run starts with one revive');
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 1;
  E.endTurn(run);
  assert.equal(run.phase, 'combat');
  assert.equal(run.gearState.beacon, true);
  assert.equal(run.revivesLeft, 1, 'the gear revive does not consume the standard revive');
  assert.equal(run.combat.player.hp, Math.max(1, Math.floor(run.maxHp * 0.25)));

  run.combat.player.hp = 1;
  E.endTurn(run);
  assert.equal(run.phase, 'combat', 'the standard revive keeps the run alive');
  assert.equal(run.revivesLeft, 0);
  assert.equal(run.combat.player.hp, Math.max(1, Math.ceil(run.maxHp * 0.5)));
  assert.equal(run.combat.player.hp, 8, 'standard revive restores 50% max HP');

  run.combat.player.hp = 1;
  E.endTurn(run);
  assert.equal(run.phase, 'defeat');
  assert.equal(run.finished, true);
});

test('atomic endTurn auto-takes the one run revive at half health', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet'] });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  assert.equal(run.revivesLeft, 1);
  run.combat.player.hp = 1;
  E.endTurn(run);
  assert.equal(run.phase, 'combat');
  assert.equal(run.revivesLeft, 0);
  assert.equal(run.combat.player.hp, 8);
  assert.match(run.combat.log.join(' '), /Second Wind/);
  assert.equal(run.reviveMode, 'ask', 'the atomic helper restores the run revive mode');

  run.combat.player.hp = 1;
  e.moveIndex = 0;
  E.endTurn(run);
  assert.equal(run.phase, 'defeat');
  assert.equal(run.finished, true);
});

test('a lethal attack pauses for a revive choice, and bleed out ends the run without spending it', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet'] });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 1;
  assert.equal(run.reviveMode, 'ask', 'the UI run asks instead of auto-reviving');

  assert.ok(E.beginEnemyTurn(run).ok);
  assert.ok(E.enemyTurnStep(run, e.uid, false).ok);
  assert.equal(run.phase, 'combat', 'the run waits for the revive decision');
  assert.equal(run.combat.player.hp, 0);
  assert.equal(run.combat.pendingRevive.source, 'enemy');
  assert.equal(run.revivesLeft, 1, 'the revive is not spent before choosing');
  assert.equal(E.resolveReviveChoice(run, true).ok, true, 'a pending choice can be answered with revive');
  assert.equal(run.phase, 'combat');
  assert.equal(run.revivesLeft, 0);
  assert.equal(run.combat.pendingRevive, null);
  assert.equal(run.combat.player.hp, 8);

  const second = freshCombat({ classId: 'ghost', enemies: ['nooblet'] });
  const e2 = second.combat.enemies[0];
  e2.pattern = ['a'];
  e2.moveIndex = 0;
  quietCombat(second);
  second.combat.player.hp = 1;
  assert.ok(E.beginEnemyTurn(second).ok);
  assert.ok(E.enemyTurnStep(second, e2.uid, false).ok);
  assert.ok(second.combat.pendingRevive);
  const bleed = E.resolveReviveChoice(second, false);
  assert.equal(bleed.ok, true);
  assert.equal(bleed.revived, false);
  assert.equal(bleed.defeated, true);
  assert.equal(second.phase, 'defeat');
  assert.equal(second.finished, true);
  assert.equal(second.revivesLeft, 1, 'bleeding out leaves the revive unspent');
  assert.equal(second.combat.pendingRevive, null);
  assert.equal(second.combat.player.hp, 0);
  assert.match(second.combat.log.join(' '), /You bleed out/);
  assert.match(second.combat.log.join(' '), /You fall/);
  assert.equal(E.resolveReviveChoice(second, true).ok, false, 'no choice remains after defeat');
});

test('choosing self revive consumes the revive and starts the next player turn', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet'] });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 1;
  assert.ok(E.beginEnemyTurn(run).ok);
  assert.ok(E.enemyTurnStep(run, e.uid, false).ok);
  assert.ok(run.combat.pendingRevive);
  const turnBefore = run.combat.turn;

  const res = E.resolveReviveChoice(run, true);
  assert.equal(res.ok, true);
  assert.equal(res.revived, true);
  assert.equal(res.source, 'enemy');
  assert.equal(run.phase, 'combat');
  assert.equal(run.revivesLeft, 0);
  assert.equal(run.combat.player.hp, 8);
  assert.equal(run.combat.player.hp, Math.max(1, Math.ceil(run.maxHp * 0.5)));
  assert.equal(run.combat.pendingRevive, null);
  assert.equal(run.combat.turn, turnBefore + 1, 'the enemy phase ends and the next player turn begins');
  assert.equal(run.combat.movesThisTurn, 0, 'the revived player has both moves available');
  assert.match(run.combat.log.join(' '), /Second Wind/);
  const act = E.useAction(run, 'sword', e.uid, { perfect: false });
  assert.equal(act.ok, true, 'the player can act after reviving');
});

test('a lethal start-of-turn damage tick pauses the revive choice and resumes the same player turn', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet'] });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 1;
  run.combat.player.statuses.poison = 2;

  assert.ok(E.beginEnemyTurn(run).ok);
  const blocked = E.enemyTurnStep(run, e.uid, true);
  assert.ok(blocked.ok);
  assert.equal(run.phase, 'combat');
  assert.equal(run.combat.pendingRevive, undefined, 'the blocked enemy action does not pause');
  assert.ok(E.finishEnemyTurn(run).ok);
  assert.equal(run.phase, 'combat');
  assert.ok(run.combat.pendingRevive, 'lethal poison at the start of the turn pauses for a decision');
  assert.equal(run.combat.pendingRevive.source, 'turnStart');
  const turnAtPause = run.combat.turn;
  assert.equal(turnAtPause, 2);
  assert.equal(run.combat.player.hp, 0);

  const res = E.resolveReviveChoice(run, true);
  assert.equal(res.ok, true);
  assert.equal(res.revived, true);
  assert.equal(res.source, 'turnStart');
  assert.equal(run.phase, 'combat');
  assert.equal(run.revivesLeft, 0);
  assert.equal(run.combat.player.hp, 8);
  assert.equal(run.combat.movesThisTurn, 0);
  assert.equal(run.combat.turn, turnAtPause, 'the interrupted player turn is resumed, not advanced again');
  assert.match(run.combat.log.join(' '), /— Turn 2 —/);
  assert.equal(E.useAction(run, 'sword', e.uid, { perfect: false }).ok, true, 'the player can act in the resumed turn');
});

test('a lethal Burn tick at the start of the enemy phase pauses for the revive choice', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet'] });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 1;
  run.combat.player.statuses.burn = 1;
  const turnBefore = run.combat.turn;

  assert.ok(E.beginEnemyTurn(run).ok);
  assert.equal(run.phase, 'combat');
  assert.equal(run.combat.player.hp, 0);
  assert.equal(run.combat.pendingRevive.source, 'enemy');
  assert.equal(run.revivesLeft, 1);
  assert.match(run.combat.log.join(' '), /Burn deals 1 to you/);

  const res = E.resolveReviveChoice(run, true);
  assert.equal(res.ok, true);
  assert.equal(res.revived, true);
  assert.equal(run.phase, 'combat');
  assert.equal(run.revivesLeft, 0);
  assert.equal(run.combat.player.hp, 8);
  assert.equal(run.combat.turn, turnBefore + 1);
  assert.equal(e.moveIndex, 0, 'the enemy did not act after the lethal Burn tick');
  assert.match(run.combat.log.join(' '), /Second Wind/);
});

test('Emergency Beacon triggers before the revive choice and leaves the revive available', function () {
  const run = freshCombat({ classId: 'ghost', gear: ['beacon'], enemies: ['nooblet'] });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 1;

  assert.ok(E.beginEnemyTurn(run).ok);
  assert.ok(E.enemyTurnStep(run, e.uid, false).ok);
  assert.equal(run.phase, 'combat');
  assert.equal(run.gearState.beacon, true);
  assert.equal(run.revivesLeft, 1, 'the beacon does not consume the run revive');
  assert.equal(run.combat.pendingRevive, undefined, 'the automatic beacon prevents a prompt');
  assert.equal(run.combat.player.hp, Math.max(1, Math.floor(run.maxHp * 0.25)));
  assert.ok(E.finishEnemyTurn(run).ok);

  run.combat.player.hp = 1;
  assert.ok(E.beginEnemyTurn(run).ok);
  assert.ok(E.enemyTurnStep(run, e.uid, false).ok);
  assert.ok(run.combat.pendingRevive, 'the next lethal hit offers the revive choice');
  assert.equal(run.revivesLeft, 1);
  assert.equal(E.resolveReviveChoice(run, true).revived, true);
  assert.equal(run.revivesLeft, 0);
  assert.equal(run.combat.player.hp, 8);
});

/* ------------------------------------------------------------------ */
/* Enemy mechanics                                                     */
/* ------------------------------------------------------------------ */
test('enemy intent previews include Strength, Weak, Vulnerable, Dexterity and Frail', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['helmet_noob', 'ancient_knight'] });
  const attacker = run.combat.enemies[0];
  attacker.pattern = ['a'];
  attacker.moveIndex = 0;
  let part = E.getIntent(run, attacker).parts[0];
  assert.equal(part.kind, 'atk');
  assert.equal(part.value, 2, 'Slam: round(3 * 0.7) = 2, no act scaling');
  assert.equal(part.hits, 1);

  run.combat.player.statuses.vulnerable = 1;
  assert.equal(E.getIntent(run, attacker).parts[0].value, 3, 'floor(2 * 1.5)');
  run.combat.player.statuses.vulnerable = 0;

  attacker.statuses.strength = 2;
  assert.equal(E.getIntent(run, attacker).parts[0].value, 4, '2 + 2 Strength');
  attacker.statuses.weak = 1;
  assert.equal(E.getIntent(run, attacker).parts[0].value, 3, 'floor((2 + 2) * 0.75)');
  run.combat.player.statuses.vulnerable = 1;
  assert.equal(E.getIntent(run, attacker).parts[0].value, 4, 'floor(3 * 1.5)');
  run.combat.player.statuses.vulnerable = 0;

  const blocker = run.combat.enemies[1];
  blocker.pattern = ['b'];
  blocker.moveIndex = 0;
  part = E.getIntent(run, blocker).parts[0];
  assert.equal(part.kind, 'blk');
  assert.equal(part.value, 3, 'Brace base 3, no act scaling');
  blocker.statuses.dexterity = 2;
  assert.equal(E.getIntent(run, blocker).parts[0].value, 5);
  blocker.statuses.frail = 1;
  assert.equal(E.getIntent(run, blocker).parts[0].value, 3, 'floor(5 * 0.75)');

  attacker.alive = false;
  assert.equal(E.getIntent(run, attacker), null);
});

test('enemy attacks apply the global damage multiplier before Strength, Weak and Vulnerable', function () {
  function bite(modify) {
    const run = freshCombat({ classId: 'ghost', enemies: ['hungry_wolf'] });
    const e = run.combat.enemies[0];
    e.pattern = ['a'];
    e.moveIndex = 0;
    quietCombat(run);
    run.combat.player.hp = 50;
    if (modify) modify(run, e);
    E.endTurn(run);
    return { run: run, enemy: e, player: run.combat.player };
  }

  let result = bite();
  assert.equal(result.player.hp, 48, 'Bite: round(3 * 0.7) = 2');
  assert.equal(result.run.stats.damageTaken, 2);

  result = bite(function (run, e) { e.statuses.strength = 2; });
  assert.equal(result.player.hp, 46, 'round(3 * 0.7) = 2, then +2 Strength');

  result = bite(function (run, e) { e.statuses.weak = 1; });
  assert.equal(result.player.hp, 49, 'floor(2 * 0.75) = 1');

  result = bite(function (run) {
    run.combat.player.statuses.vulnerable = 2;
  });
  assert.equal(result.player.hp, 47, 'floor(2 * 1.5) = 3 after Vulnerable decays to 1');

  result = bite(function (run, e) {
    e.statuses.strength = 3;
    e.statuses.weak = 1;
    run.combat.player.statuses.vulnerable = 2;
  });
  assert.equal(result.player.hp, 46,
    'order is round(2.1) + 3 Strength = 5, floor(5 * 0.75) = 3, floor(3 * 1.5) = 4');

  /* Enemy debuff moves still apply their statuses to the player. */
  const debuffRun = freshCombat({ classId: 'ghost', enemies: ['fella'] });
  const debuffer = debuffRun.combat.enemies[0];
  debuffer.pattern = ['b'];
  debuffer.moveIndex = 0;
  quietCombat(debuffRun);
  E.endTurn(debuffRun);
  assert.equal(debuffRun.combat.player.statuses.weak, 1, 'Feint applies Weak to the player');
});

test('Block absorbs damage and resets at the start of the owner turn', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['hungry_wolf'] });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  run.combat.player.block = 1;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 49, 'Bite deals 2, reduced to 1 by Block');
  assert.equal(run.combat.player.block, 0, 'Block resets at the start of the player turn');
  assert.equal(run.stats.damageTaken, 1);
});

test('enemy Block resets at the start of its turn and persists through the player turn', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['fella'] });
  const e = run.combat.enemies[0];
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  e.block = 99;
  run.combat.player.block = 10;
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 50);
  assert.equal(e.block, 5, 'old enemy Block is cleared before gaining Feint Block');
  assert.equal(run.combat.player.block, 0);
});

test('Vulnerable, Weak and Frail decay at the end of the owner turn', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['helmet_noob'] });
  const e = run.combat.enemies[0];
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  const p = run.combat.player;
  p.statuses.vulnerable = 1;
  p.statuses.weak = 1;
  p.statuses.frail = 1;
  e.statuses.vulnerable = 1;
  e.statuses.weak = 1;
  e.statuses.frail = 1;
  E.endTurn(run);
  assert.equal(p.statuses.vulnerable, 0);
  assert.equal(p.statuses.weak, 0);
  assert.equal(p.statuses.frail, 0);
  assert.equal(e.statuses.vulnerable, 0);
  assert.equal(e.statuses.weak, 0);
  assert.equal(e.statuses.frail, 0);
});

test('Burn is 1 damage per remaining turn, Toxin is stack damage; both ignore Block', function () {
  assert.equal(E.BURN_DAMAGE, 1);
  /* Player Burn at end of player turn: a large value still deals only 1. */
  let run = freshCombat({ classId: 'vanguard', enemies: ['helmet_noob'] });
  let e = run.combat.enemies[0];
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  run.combat.player.block = 5;
  run.combat.player.statuses.burn = 5;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 49, 'Burn 5 deals only 1 this turn');
  assert.equal(run.combat.player.statuses.burn, 4, 'Burn value is remaining turns');
  assert.equal(run.combat.player.block, 0, 'player Block resets at the start of the next turn');

  /* Player Toxin at the start of the player turn deals its stack value. */
  run = freshCombat({ classId: 'vanguard', enemies: ['helmet_noob'] });
  e = run.combat.enemies[0];
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  run.combat.player.statuses.toxin = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 48);
  assert.equal(run.combat.player.statuses.toxin, 1);

  /* Enemy Toxin at the start of the enemy turn. */
  run = freshCombat({ classId: 'vanguard', enemies: ['helmet_noob'] });
  e = setEnemyTough(run, 0, 50);
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  e.statuses.toxin = 2;
  E.endTurn(run);
  assert.equal(e.hp, 48);
  assert.equal(e.statuses.toxin, 1);

  /* Enemy Burn at the end of the enemy turn, despite its Feint Block. It deals
   * 1 damage for each remaining turn, then expires. */
  run = freshCombat({ classId: 'vanguard', enemies: ['fella'] });
  e = setEnemyTough(run, 0, 50);
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  e.statuses.burn = 2;
  E.endTurn(run);
  assert.equal(e.hp, 49, 'Burn deals 1, not its remaining-turn value');
  assert.equal(e.statuses.burn, 1);
  assert.equal(e.block, 5, 'Burn ignores the Feint Block');
  E.endTurn(run);
  assert.equal(e.hp, 48);
  assert.equal(e.statuses.burn, 0);
  E.endTurn(run);
  assert.equal(e.hp, 48, 'no Burn damage after its turns expire');
});

test('Temple Guardian Beam applies 2 turns of Burn that deal 1 each', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['temple_guardian'] });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 42, 'Beam: round(12 * 0.7) = 8');
  assert.equal(run.combat.player.statuses.burn, 2, 'Beam applies Burn with 2 remaining turns');
  e.pattern = ['b']; /* Focus: Block and Strength only, so burn ticks are isolated. */
  e.moveIndex = 0;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 41, 'first Burn tick deals 1');
  assert.equal(run.combat.player.statuses.burn, 1);
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 40, 'second Burn tick deals 1');
  assert.equal(run.combat.player.statuses.burn, 0);
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 40, 'no Burn damage after the 2 turns expire');
});

test('Regen heals at the end of turn and decays', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['helmet_noob'] });
  const e = run.combat.enemies[0];
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 10;
  run.combat.player.statuses.regen = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 12);
  assert.equal(run.combat.player.statuses.regen, 1);
});

test('Thorns damages attackers only when attack HP damage lands', function () {
  let run = freshCombat({ classId: 'ghost', enemies: ['fella'] });
  let e = setEnemyTough(run, 0, 50);
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  run.combat.player.statuses.thorns = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 46, 'Slash: round(6 * 0.7) = 4');
  assert.equal(e.hp, 48);

  run = freshCombat({ classId: 'ghost', enemies: ['fella'] });
  e = setEnemyTough(run, 0, 50);
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  run.combat.player.block = 50;
  run.combat.player.statuses.thorns = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 50);
  assert.equal(e.hp, 50, 'fully blocked attacks do not trigger Thorns');
});

test('enemy buffs, heals, healing caps and multi-hit attacks resolve with the damage multiplier', function () {
  let run = freshCombat({ classId: 'vanguard', enemies: ['hungry_wolf'] });
  let e = run.combat.enemies[0];
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  E.endTurn(run);
  assert.equal(e.statuses.strength, 1);
  assert.equal(e.block, 2, 'Howl grants its exact base 2 Block');

  run = freshCombatAtAct(2, { classId: 'ghost', enemies: ['temple_guardian'] });
  e = run.combat.enemies[0];
  e.hp = 10;
  e.maxHp = 30;
  e.pattern = ['c'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 43, 'Drain: round(10 * 0.7) = 7');
  assert.equal(e.hp, 12, 'Drain heals its base 2');

  run = freshCombatAtAct(2, { classId: 'ghost', enemies: ['temple_guardian'] });
  e = run.combat.enemies[0];
  e.hp = 30;
  e.maxHp = 30;
  e.pattern = ['c'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(e.hp, 30, 'healing caps at max HP');

  run = freshCombatAtAct(1, { classId: 'ghost', enemies: ['shotgun_bloke'] });
  e = run.combat.enemies[0];
  e.pattern = ['c'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 48, 'Double Tap: two hits of round(2 * 0.7) = 1');

  run = freshCombatAtAct(1, { classId: 'ghost', enemies: ['shotgun_bloke'] });
  e = run.combat.enemies[0];
  e.pattern = ['c'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  e.statuses.strength = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 44, 'Strength adds to every hit after the multiplier: (round(1.4) + 2) * 2');
});

test('combat enemy HP uses the global multiplier for every enemy in every act', function () {
  assert.deepEqual(R.enemyBalance, { hpMult: 1.5, damageMult: 0.7 });
  assert.deepEqual(R.actScaling, [
    { hp: 1, dmg: 1 },
    { hp: 1, dmg: 1 },
    { hp: 1, dmg: 1 }
  ]);

  for (const act of [0, 1, 2]) {
    for (const [id, def] of Object.entries(R.enemies)) {
      const run = E.createRun({ classId: 'vanguard', doctrineId: 'training_wheel', seed: 13579, now: 0 });
      run.act = act;
      E.startCombat(run, 'combat', [id]);
      const enemy = run.combat.enemies[0];
      const expected = Math.max(1, Math.round(
        def.hp[0] * R.actScaling[act].hp * R.enemyBalance.hpMult
      ));
      assert.equal(enemy.maxHp, expected, 'act ' + act + ' ' + id + ' max HP');
      assert.equal(enemy.hp, expected, 'act ' + act + ' ' + id + ' current HP');
    }
  }
});

test('acts keep scaling at 1 for enemy attacks, Block and healing', function () {
  assert.deepEqual(R.actScaling, [
    { hp: 1, dmg: 1 },
    { hp: 1, dmg: 1 },
    { hp: 1, dmg: 1 }
  ]);

  for (const act of [0, 1, 2]) {
    let run = freshCombatAtAct(act, { classId: 'ghost', enemies: ['helmet_noob'] });
    let e = run.combat.enemies[0];
    e.pattern = ['a'];
    e.moveIndex = 0;
    quietCombat(run);
    run.combat.player.hp = 50;
    E.endTurn(run);
    assert.equal(run.combat.player.hp, 48, 'act ' + act + ' Slam deals round(3 * 0.7) = 2');

    run = freshCombatAtAct(act, { classId: 'ghost', enemies: ['helmet_noob'] });
    e = run.combat.enemies[0];
    e.pattern = ['b'];
    e.moveIndex = 0;
    quietCombat(run);
    E.endTurn(run);
    assert.equal(e.block, 2, 'act ' + act + ' Brace grants 2 Block');

    run = freshCombatAtAct(act, { classId: 'ghost', enemies: ['temple_guardian'] });
    e = run.combat.enemies[0];
    e.hp = 10;
    e.maxHp = 30;
    e.pattern = ['c'];
    e.moveIndex = 0;
    quietCombat(run);
    run.combat.player.hp = 50;
    E.endTurn(run);
    assert.equal(run.combat.player.hp, 43, 'act ' + act + ' Drain attack deals round(10 * 0.7) = 7');
    assert.equal(e.hp, 12, 'act ' + act + ' Drain heals 2');
  }
});

test('boss phase two triggers below the HP threshold', function () {
  const run = freshCombatAtAct(1, { classId: 'vanguard', enemies: ['cruel_king'] });
  const e = setEnemyTough(run, 0, 50);
  e.phase2 = false;
  e.pattern = R.enemies.cruel_king.pattern.slice();
  e.moveIndex = 0;
  quietCombat(run);

  E.useAction(run, 'other', e.uid, { percent: 100 });
  assert.equal(e.hp, 46);
  assert.equal(e.phase2, false, 'above the threshold');

  e.hp = 20;
  resetTurn(run, { sp: 3 });
  const res = E.useAction(run, 'other', e.uid, { percent: 100 });
  assert.ok(res.ok);
  assert.equal(e.hp, 16, 'floor(50 * 0.4) = 20 is the threshold');
  assert.equal(e.phase2, true);
  assert.deepEqual(e.pattern, R.enemies.cruel_king.phase2.pattern);
  assert.equal(e.moveIndex, 0);
  assert.equal(e.statuses.strength, 1);

  const killRun = freshCombatAtAct(1, { classId: 'vanguard', enemies: ['cruel_king'] });
  const doomed = setEnemyTough(killRun, 0, 50);
  doomed.phase2 = false;
  doomed.pattern = R.enemies.cruel_king.pattern.slice();
  doomed.moveIndex = 0;
  quietCombat(killRun);
  doomed.hp = 2;
  E.useAction(killRun, 'other', doomed.uid, { percent: 100 });
  assert.equal(doomed.alive, false);
  assert.equal(doomed.hp, 0);
  assert.equal(doomed.phase2, false, 'a killing blow does not enter phase two');
  assert.equal(killRun.phase, 'reward');
});

test('boss Defense, summon cadence and the low-tier pool are configured correctly', function () {
  assert.deepEqual(R.enemyBalance, { hpMult: 1.5, damageMult: 0.7 });

  for (const [id, def] of Object.entries(R.enemies)) {
    if (def.tag === 'boss') {
      if (def.act === 0) {
        assert.equal(def.defense, undefined, id + ' Act I boss must not have Defense');
      } else {
        assert.equal(def.defense, 1, id + ' act ' + def.act + ' boss must have Defense 1');
      }
      assert.equal(def.summonEvery, def.act === 2 ? 4 : undefined, id + ' summon cadence');
    } else {
      assert.equal(def.defense, undefined, id + ' non-boss must not have Defense');
      assert.equal(def.summonEvery, undefined, id + ' non-boss must not summon');
    }
  }

  for (const act of [0, 1, 2]) {
    for (const id of R.encounters.boss[act]) {
      const run = freshCombatAtAct(act, { classId: 'ghost', enemies: [id] });
      const enemy = run.combat.enemies[0];
      assert.equal(enemy.defense, R.enemies[id].defense || 0,
        'act ' + act + ' ' + id + ' instance Defense');
    }
  }

  const expectedPool = Object.keys(R.enemies).filter(function (id) {
    const def = R.enemies[id];
    return def.tag === 'normal' && def.act === 0 && def.hp[0] <= 4;
  }).sort();
  assert.ok(expectedPool.length > 0, 'low-tier summon pool must not be empty');
  assert.deepEqual(R.lowTierEnemyIds.slice().sort(), expectedPool, 'low-tier pool composition');
  for (const id of R.lowTierEnemyIds) {
    const def = R.enemies[id];
    assert.ok(def, 'low-tier pool references an unknown enemy: ' + id);
    assert.equal(def.tag, 'normal', id + ' low-tier tag');
    assert.equal(def.act, 0, id + ' low-tier act');
    assert.ok(def.hp[0] <= 4, id + ' low-tier base HP');
  }
});

test('enemyDisplayHp reports rounded base max HP times the global multiplier', function () {
  assert.equal(E.enemyDisplayHp('nooblet'), 3, 'base 2 * 1.5');
  assert.equal(E.enemyDisplayHp('helmet_noob'), 5, 'base 3 * 1.5 rounds to 5');
  assert.equal(E.enemyDisplayHp('borange_boy'), 2, 'base 1 * 1.5 rounds to 2');
  for (const [id, def] of Object.entries(R.enemies)) {
    const expected = Math.max(1, Math.round(def.hp[1] * R.enemyBalance.hpMult));
    assert.equal(E.enemyDisplayHp(id), expected, id + ' by id');
    assert.equal(E.enemyDisplayHp(def), expected, id + ' by definition');
  }
  assert.equal(E.enemyDisplayHp('not_an_enemy'), 0);
  assert.equal(E.enemyDisplayHp(null), 0);
});

test('enemy Block and healing keep their base values under the damage multiplier', function () {
  let run = freshCombatAtAct(2, { classId: 'ghost', enemies: ['hungry_wolf'] });
  let e = setEnemyTough(run, 0, 50);
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(e.block, 2, 'Howl grants its base 2 Block, not 2 * 0.7');
  assert.equal(e.statuses.strength, 1, 'Howl still grants Strength');

  run = freshCombatAtAct(2, { classId: 'ghost', enemies: ['temple_guardian'] });
  e = setEnemyTough(run, 0, 50);
  e.hp = 10;
  e.maxHp = 30;
  e.pattern = ['c'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 43, 'Drain attack: round(10 * 0.7) = 7');
  assert.equal(e.hp, 12, 'Drain heals its base 2, not 2 * 0.7');
});

test('boss Defense reduces each player attack hit and floors at zero', function () {
  const run = freshCombatAtAct(1, { classId: 'vanguard', enemies: ['cruel_king'] });
  const e = setEnemyTough(run, 0, 50);
  assert.equal(e.defense, 1);
  quietCombat(run);

  let res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 2, 'a perfect Sword deals 3 - 1 Defense');
  assert.equal(e.hp, 48);

  run.combat.player.statuses.strength = 2;
  resetTurn(run);
  res = E.useAction(run, 'ball', e.uid, { bounced: true });
  assert.ok(res.ok);
  assert.equal(res.hits, 2);
  assert.equal(res.damage, 4, 'each of the two Ball hits loses 1 to Defense: (1 + 2 - 1) * 2');
  assert.equal(e.hp, 44);

  run.combat.player.statuses.strength = 0;
  resetTurn(run);
  res = E.useAction(run, 'ball', e.uid, { bounced: true });
  assert.ok(res.ok);
  assert.equal(res.hits, 2);
  assert.equal(res.damage, 0, 'Defense clamps each 1-damage hit at zero');
  assert.equal(e.hp, 44, 'zero-damage hits do not hurt the boss');
});

test('enemy Defense ignores DOTs, Thorns and non-attack damage', function () {
  let run = freshCombatAtAct(1, { classId: 'ghost', enemies: ['cruel_king'] });
  let e = setEnemyTough(run, 0, 50);
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  assert.equal(e.defense, 1);
  e.statuses.toxin = 2;
  e.statuses.burn = 2;
  E.endTurn(run);
  assert.equal(e.hp, 47, 'Toxin 2 then Burn 1 both ignore Defense');
  assert.equal(e.statuses.toxin, 1);
  assert.equal(e.statuses.burn, 1);

  run = freshCombatAtAct(1, { classId: 'ghost', enemies: ['cruel_king'] });
  e = setEnemyTough(run, 0, 50);
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  run.combat.player.statuses.thorns = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 41, 'Cleave: round(13 * 0.7) = 9');
  assert.equal(e.hp, 48, 'Thorns 2 ignores the boss Defense');

  run = freshCombatAtAct(1, { classId: 'ghost', enemies: ['cruel_king'] });
  e = setEnemyTough(run, 0, 50);
  e.pattern = ['c'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.powers.push({ id: 'drones', value: 3 });
  E.endTurn(run);
  assert.equal(e.hp, 47, 'Drones non-attack damage ignores Defense');
});

test('Dynamite pierces enemy Defense and Block, including a defense-1, block-7 target', function () {
  assert.equal(R.actions.other.pierceBlock, true);
  assert.equal(R.actions.other.pierceDefense, true);

  const run = freshCombatAtAct(1, { classId: 'vanguard', enemies: ['cruel_king'] });
  const e = setEnemyTough(run, 0, 50);
  assert.equal(e.defense, 1);
  e.block = 7;
  quietCombat(run, { sp: 2 });
  const res = E.useAction(run, 'other', e.uid, { percent: 100 });
  assert.ok(res.ok);
  assert.equal(res.damage, 4, 'all 4 Dynamite damage ignores Defense and Block');
  assert.equal(e.hp, 46);
  assert.equal(e.block, 7, 'pierced Block is not consumed');
  assert.equal(run.combat.player.sp, 0, 'Dynamite still costs 2 SP');
});

test('Act III bosses summon a low-tier Act I enemy every fourth turn', function () {
  function setup() {
    const run = freshCombatAtAct(2, { classId: 'ghost', enemies: ['fear'] });
    const boss = run.combat.enemies[0];
    setEnemyTough(run, 0, 999);
    boss.pattern = ['b'];
    boss.moveIndex = 0;
    quietCombat(run);
    run.combat.player.hp = 9999;
    return run;
  }

  const run = setup();
  for (let i = 0; i < 3; i++) {
    E.endTurn(run);
    assert.equal(run.combat.enemies.length, 1, 'no summon before combat turn 4');
  }
  assert.equal(run.combat.turn, 4);

  const hpBeforeSummon = run.combat.player.hp;
  E.endTurn(run);
  assert.equal(run.combat.enemies.length, 2, 'combat turn 4 summons one enemy');
  const first = run.combat.enemies[1];
  assert.ok(R.lowTierEnemyIds.includes(first.defId), first.defId + ' is not in the low-tier pool');
  assert.equal(first.uid, 'e2', 'the summon takes the next UID');
  assert.equal(first.hp, E.enemyDisplayHp(first.defId), 'the summon uses the effective HP');
  assert.equal(first.maxHp, first.hp);
  assert.equal(first.defense, 0, 'low-tier summons have no Defense');
  assert.equal(first.alive, true);
  assert.equal(run.combat.player.hp, hpBeforeSummon,
    'the newly summoned enemy does not act during the phase that summoned it');
  assert.equal(run.combat.turn, 5);

  const hpBeforeFive = run.combat.player.hp;
  E.endTurn(run);
  assert.ok(run.combat.player.hp < hpBeforeFive, 'the summon acts on the following enemy phase');
  assert.equal(run.combat.enemies.length, 2, 'turn 5 does not summon again');

  for (let turn = 6; turn <= 7; turn++) {
    E.endTurn(run);
    assert.equal(run.combat.enemies.length, 2, 'turn ' + turn + ' does not summon');
  }
  assert.equal(run.combat.turn, 8);
  E.endTurn(run);
  assert.equal(run.combat.enemies.length, 3, 'combat turn 8 summons another enemy');
  assert.equal(run.combat.enemies[2].uid, 'e3');
  assert.ok(R.lowTierEnemyIds.includes(run.combat.enemies[2].defId));
});

test('Act I and Act II bosses never summon reinforcements', function () {
  for (const act of [0, 1]) {
    for (const id of R.encounters.boss[act]) {
      const run = freshCombatAtAct(act, { classId: 'ghost', enemies: [id] });
      const boss = run.combat.enemies[0];
      setEnemyTough(run, 0, 999);
      boss.pattern = ['b'];
      boss.moveIndex = 0;
      quietCombat(run);
      run.combat.player.hp = 9999;
      for (let turn = 1; turn <= 4; turn++) {
        E.endTurn(run);
        assert.equal(run.combat.enemies.length, 1, id + ' summoned on turn ' + turn);
      }
      assert.equal(run.combat.turn, 5);
    }
  }
});

test('staged enemy turns add the Act III summon after the boss step and queue it for the next phase', function () {
  const run = freshCombatAtAct(2, { classId: 'ghost', enemies: ['fear'] });
  const boss = run.combat.enemies[0];
  setEnemyTough(run, 0, 999);
  boss.pattern = ['b'];
  boss.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 9999;

  function playStagedPhase(run) {
    assert.ok(E.beginEnemyTurn(run).ok);
    const queued = run.combat.enemies.filter(function (e) { return e.alive; })
      .map(function (e) { return e.uid; });
    for (const uid of queued) {
      if (run.phase !== 'combat' || run.combat.player.hp <= 0) break;
      const enemy = run.combat.enemies.find(function (e) { return e.uid === uid; });
      if (!enemy || !enemy.alive) continue;
      const res = E.enemyTurnStep(run, uid, false);
      assert.ok(res.ok, 'enemyTurnStep failed for ' + uid);
    }
    if (run.phase === 'combat' && run.combat.player.hp > 0) {
      assert.ok(E.finishEnemyTurn(run).ok);
    }
    return queued;
  }

  for (let i = 0; i < 3; i++) {
    playStagedPhase(run);
    assert.equal(run.combat.enemies.length, 1, 'no summon before combat turn 4');
  }
  assert.equal(run.combat.turn, 4);

  const hpBefore = run.combat.player.hp;
  const queuedAtFour = playStagedPhase(run);
  assert.deepEqual(queuedAtFour, [boss.uid], 'only the boss was queued for turn 4');
  assert.equal(run.combat.enemies.length, 2, 'the boss step adds the summon');
  const summon = run.combat.enemies[1];
  assert.ok(R.lowTierEnemyIds.includes(summon.defId));
  assert.equal(summon.uid, 'e2');
  assert.equal(run.combat.player.hp, hpBefore, 'the queued snapshot does not include the new summon');
  assert.equal(run.combat.turn, 5);

  const hpBeforeFive = run.combat.player.hp;
  const queuedAtFive = playStagedPhase(run);
  assert.deepEqual(queuedAtFive, [boss.uid, summon.uid], 'the summon joins the next phase queue');
  assert.ok(run.combat.player.hp < hpBeforeFive, 'the summon acts in the next enemy phase');
  assert.equal(run.combat.enemies.length, 2, 'turn 5 does not summon again');
  assert.equal(run.combat.turn, 6);
});

/* ------------------------------------------------------------------ */
/* Victories, rewards and completion                                   */
/* ------------------------------------------------------------------ */
test('normal victory grants CRED, INTEL and no move card or gear', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet'] });
  const e = setEnemyTough(run, 0, 1);
  quietCombat(run);
  const creditsBefore = run.credits;
  const res = E.useAction(run, 'ball', e.uid, { bounced: false });
  assert.ok(res.ok);
  assert.equal(run.phase, 'reward');
  const rew = run.rewards;
  assert.deepEqual(Object.keys(rew).sort(), ['credits', 'gears', 'intel', 'kind', 'moveId', 'turns']);
  assert.ok(!('cards' in rew));
  assert.equal(rew.cards, undefined);
  assert.equal(rew.moveId, null, 'normal combats never drop a move card');
  assert.equal(rew.kind, 'combat');
  assert.ok(rew.credits >= 18 && rew.credits <= 26);
  assert.equal(rew.intel, 1.01, 'None affinity adds 1% to the base 1 INTEL');
  assert.deepEqual(rew.gears, []);
  assert.equal(rew.turns, 1);
  assert.equal(run.credits, creditsBefore + rew.credits, 'credits are banked immediately');
  assert.equal(run.intelEarned, 1.01);
  assert.equal(run.stats.enemiesKilled, 1);
  assert.equal(run.stats.actionsUsed, 1);
  assert.equal(run.stats.damageDealt, 1);
  assert.equal(run.stats.cardsPlayed, undefined);
  assert.equal(run.combat.result, 'victory');

  const bad = E.claimRewards(run, { gearId: 'ration' });
  assert.equal(bad.ok, false, 'normal combats do not offer gear');
  assert.equal(run.phase, 'reward');
  assert.equal(run.map.stageIndex, 0);
  const stageBefore = run.map.stageIndex;
  const claimed = E.claimRewards(run, {});
  assert.ok(claimed.ok);
  assert.equal(run.phase, 'map');
  assert.equal(run.map.stageIndex, stageBefore + 1);
  assert.equal(run.rewards, null);
  assert.equal(run.stats.roomsCleared, 1);
  assert.equal(run.gear.length, 0);
  assert.deepEqual(run.moves, [], 'claiming a normal reward does not unlock a move card');
});

test('elite and boss victories offer gear choices and higher intel; only elites drop a move card', function () {
  const cases = [
    { kind: 'elite', enemy: 'blue_noob', intel: 2.02, gearCount: 2, min: 40, max: 50, move: true },
    { kind: 'boss', enemy: 'robur', intel: 5.05, gearCount: 3, min: 70, max: 85, move: false }
  ];
  for (const spec of cases) {
    const run = freshCombat({ kind: spec.kind, classId: 'ghost', enemies: [spec.enemy] });
    const e = setEnemyTough(run, 0, 1);
    quietCombat(run);
    const res = E.useAction(run, 'ball', e.uid, { bounced: false });
    assert.ok(res.ok);
    assert.equal(run.phase, 'reward');
    assert.equal(run.rewards.kind, spec.kind);
    assert.equal(run.rewards.intel, spec.intel);
    assert.equal(run.intelEarned, spec.intel);
    assert.equal(run.rewards.gears.length, spec.gearCount);
    assert.equal(new Set(run.rewards.gears).size, spec.gearCount);
    for (const gearId of run.rewards.gears) {
      assert.ok(R.gearById[gearId], 'unknown reward gear ' + gearId);
      assert.ok(!run.gear.includes(gearId));
    }
    assert.ok(run.rewards.credits >= spec.min && run.rewards.credits <= spec.max);
    assert.ok(!('cards' in run.rewards));
    assert.equal(run.rewards.cards, undefined);
    assert.ok('moveId' in run.rewards, 'reward objects always carry moveId');
    if (spec.move) {
      assert.ok(R.moveCardIds.includes(run.rewards.moveId), 'elite drops an unowned move card');
      assert.ok(!run.moves.includes(run.rewards.moveId));
      assert.equal(R.actions[run.rewards.moveId].moveCard, true);
      assert.ok(!run.rewards.gears.includes(run.rewards.moveId), 'a move card is not a gear choice');
    } else {
      assert.equal(run.rewards.moveId, null, spec.kind + ' never drops a move card');
    }
  }
});

test('elite move drops come from unowned class-legal cards and are seeded', function () {
  function eliteReward(classId, ownedMoves, seed) {
    const run = E.createRun({
      classId: classId, doctrineId: 'training_wheel',
      seed: seed == null ? 1234 : seed, now: 0
    });
    run.moves = ownedMoves.slice();
    run.node = { type: 'elite' };
    E.startCombat(run, 'elite', ['blue_noob']);
    const e = setEnemyTough(run, 0, 1);
    quietCombat(run);
    assert.ok(E.useAction(run, 'sword', e.uid, { perfect: true }).ok);
    assert.equal(run.phase, 'reward');
    return run;
  }

  for (const classId of R.classIds) {
    const classLegal = R.moveCardIds.filter(function (id) {
      return R.actions[id].classes == null || R.actions[id].classes.includes(classId);
    });
    for (let mask = 0; mask < (1 << classLegal.length); mask++) {
      const owned = classLegal.filter(function (id, i) { return (mask & (1 << i)) !== 0; });
      const run = eliteReward(classId, owned);
      const unownedLegal = classLegal.filter(function (id) { return !owned.includes(id); });
      if (unownedLegal.length) {
        assert.ok(unownedLegal.includes(run.rewards.moveId),
          classId + ' owned ' + JSON.stringify(owned) + ' got ' + run.rewards.moveId);
      } else {
        assert.equal(run.rewards.moveId, null, classId + ' has no unowned legal move cards');
      }
    }
  }

  /* The pick is driven by the run RNG, so identical states and seeds agree. */
  const a = eliteReward('ghost', []);
  const b = eliteReward('ghost', []);
  assert.equal(a.rewards.moveId, b.rewards.moveId);
  assert.equal(a.rngState, b.rngState);
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    seen.add(eliteReward('ghost', [], seed).rewards.moveId);
  }
  assert.ok(seen.size > 1, 'seeded RNG does not always pick the same move card');

  /* All seven move cards, including the four new starter cards, are in the
   * elite drop pool. Cipher is legal for every move card. */
  assert.equal(R.moveCardIds.length, 7);
  const allDrops = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    allDrops.add(eliteReward('cipher', [], seed).rewards.moveId);
  }
  assert.deepEqual(Array.from(allDrops).sort(), R.moveCardIds.slice().sort(),
    'the elite drop pool should cover all seven move cards');
});

test('starting cards remain elite drops after Card Choice and its sibling doctrines', function () {
  function eliteDrop(doctrineId, starterCardId, seed) {
    const run = E.createRun({
      classId: 'cipher', affinityId: 'none', doctrineId: doctrineId,
      starterCardId: starterCardId, seed: seed, now: 0
    });
    run.node = { type: 'elite' };
    E.startCombat(run, 'elite', ['blue_noob']);
    const e = setEnemyTough(run, 0, 1);
    quietCombat(run);
    assert.ok(E.useAction(run, 'sword', e.uid, { perfect: true }).ok);
    return run;
  }

  for (const chosen of R.starterCardIds) {
    const run = E.createRun({
      classId: 'cipher', affinityId: 'none', doctrineId: 'card_choice',
      starterCardId: chosen, seed: 1, now: 0
    });
    const pool = E.eliteMoveCardPool(run);
    for (const starterId of R.starterCardIds) {
      assert.equal(pool.includes(starterId), starterId !== chosen,
        'Card Choice ' + chosen + ' pool should include ' + starterId);
    }
    const seen = new Set();
    for (let seed = 1; seed <= 120; seed++) {
      seen.add(eliteDrop('card_choice', chosen, seed).rewards.moveId);
    }
    for (const starterId of R.starterCardIds) {
      if (starterId !== chosen) {
        assert.ok(seen.has(starterId), 'Card Choice ' + chosen + ' could not find ' + starterId);
      }
    }
    assert.ok(!seen.has(chosen), 'the owned starter should never drop again');
  }

  for (const doctrineId of ['training_wheel', 'hp_plus']) {
    const run = E.createRun({
      classId: 'cipher', affinityId: 'none', doctrineId: doctrineId, seed: 1, now: 0
    });
    const pool = E.eliteMoveCardPool(run);
    const seen = new Set();
    for (let seed = 1; seed <= 120; seed++) {
      seen.add(eliteDrop(doctrineId, undefined, seed).rewards.moveId);
    }
    for (const starterId of R.starterCardIds) {
      assert.ok(pool.includes(starterId), doctrineId + ' pool missing ' + starterId);
      assert.ok(seen.has(starterId), doctrineId + ' could not find ' + starterId);
    }
  }
});

test('claiming elite rewards adds the chosen gear and the dropped move card, then advances the map', function () {
  const run = freshCombat({ kind: 'elite', classId: 'ghost', enemies: ['blue_noob'] });
  const e = setEnemyTough(run, 0, 1);
  quietCombat(run);
  E.useAction(run, 'ball', e.uid, { bounced: false });
  const offered = run.rewards.gears.slice();
  const chosen = offered[0];
  const droppedMove = run.rewards.moveId;
  assert.ok(droppedMove, 'the elite dropped a move card');
  assert.deepEqual(run.moves, []);
  const stageBefore = run.map.stageIndex;

  const bad = E.claimRewards(run, { gearId: 'visor' });
  assert.equal(bad.ok, false);
  assert.equal(run.phase, 'reward');
  assert.equal(run.map.stageIndex, stageBefore);
  assert.deepEqual(run.rewards.gears, offered);
  assert.deepEqual(run.moves, [], 'a rejected claim unlocks nothing');
  assert.equal(run.stats.roomsCleared, 0);

  const res = E.claimRewards(run, { gearId: chosen });
  assert.ok(res.ok);
  assert.ok(run.gear.includes(chosen));
  assert.equal(run.gear.filter(function (id) { return id === chosen; }).length, 1);
  assert.deepEqual(run.moves, [droppedMove], 'the elite move drop is added to run.moves');
  assert.equal(run.phase, 'map');
  assert.equal(run.map.stageIndex, stageBefore + 1);
  assert.equal(run.rewards, null);
  assert.equal(run.node, null);
  assert.equal(run.stats.roomsCleared, 1);
  assert.equal(run.stats.elites, 1);
  assert.equal(run.stats.bosses, 0);
  assert.ok(!('deck' in run));
});

test('a boss clear leads to act clear, healing and +5 INTEL with the none bonus', function () {
  const run = prepareRun(1);
  run.act = 0;
  run.stats.actsCleared = 0;
  run.maxHp = 100;
  run.hp = 40;
  run.node = { type: 'boss' };
  run.phase = 'reward';
  run.rewards = { kind: 'boss', credits: 0, intel: 0, gears: [], moveId: null, turns: 1 };
  const res = E.claimRewards(run, {});
  assert.ok(res.ok);
  assert.equal(run.phase, 'actClear');
  assert.equal(run.hp, 60);
  assert.deepEqual(run.actClear, { fromAct: 0, healed: 20, intel: 5.05 });
  assert.equal(run.intelEarned, 5.05);
  assert.equal(run.stats.actsCleared, 1);
  assert.equal(run.stats.bosses, 1);
  assert.equal(run.stats.roomsCleared, 1);
  const mapRes = E.proceedActClear(run);
  assert.ok(mapRes.ok);
  assert.equal(run.act, 1);
  assert.equal(run.phase, 'map');
  assert.equal(run.map.act, 1);
  assert.equal(run.map.stageIndex, 0);
  assert.equal(run.map.stages.length, E.STAGES);
  assert.equal(run.actClear, null);
  assert.equal(run.combat, null);
});

test('defeating the Act III boss wins the run and completes meta once', function () {
  const run = prepareRun(2);
  run.act = 2;
  run.phase = 'reward';
  run.node = { type: 'boss' };
  run.rewards = { kind: 'boss', credits: 0, intel: 0, gears: [], moveId: null, turns: 1 };
  run.stats.actsCleared = 2;
  run.stats.actionsUsed = 7;
  run.intelEarned = 9;
  const res = E.claimRewards(run, {});
  assert.ok(res.ok);
  assert.equal(run.phase, 'victory');
  assert.equal(run.finished, true);
  assert.equal(run.stats.actsCleared, 3);
  assert.equal(run.stats.bosses, 1);

  const meta = R.defaultMeta();
  const summary = E.completeRun(run, meta);
  assert.ok(summary);
  assert.equal(summary.victory, true);
  assert.equal(summary.actionsUsed, 7);
  assert.equal(summary.actsCleared, 3);
  assert.equal(summary.intel, 9);
  assert.equal(summary.affinityId, 'none', 'the summary records the affinity');
  assert.ok(!('weaponId' in summary), 'the summary no longer records a weapon');
  assert.ok(!('cardsPlayed' in summary));
  assert.equal(meta.wins, 1);
  assert.equal(meta.runs, 1);
  assert.equal(meta.bestAct, 3);
  assert.equal(meta.intel, 9);
  const metaSnapshot = JSON.parse(JSON.stringify(meta));
  assert.equal(E.completeRun(run, meta), summary, 'completion is idempotent');
  assert.deepEqual(meta, metaSnapshot, 'a duplicate completion does not bank twice');
  assert.equal(run.completed, true);
});

test('defeat banks INTEL and counts a run without a win', function () {
  const active = E.createRun({ classId: 'ghost', doctrineId: 'training_wheel', seed: 3, now: 0 });
  const activeMeta = R.defaultMeta();
  assert.equal(E.completeRun(active, activeMeta), null, 'an unfinished run cannot complete');
  assert.equal(activeMeta.runs, 0);
  assert.equal(activeMeta.intel, 0);

  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet'] });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 1;
  run.intelEarned = 7;
  run.revivesLeft = 0;
  E.endTurn(run);
  assert.equal(run.phase, 'defeat');
  assert.equal(run.finished, true);
  assert.equal(run.combat.result, 'defeat');
  const meta = R.defaultMeta();
  const summary = E.completeRun(run, meta);
  assert.ok(summary);
  assert.equal(summary.victory, false);
  assert.equal(summary.abandoned, false);
  assert.equal(summary.intel, 7);
  assert.equal(summary.affinityId, 'none');
  assert.ok(!('weaponId' in summary));
  assert.equal(summary.actionsUsed, 0);
  assert.ok(!('cardsPlayed' in summary));
  assert.equal(meta.intel, 7);
  assert.equal(meta.runs, 1);
  assert.equal(meta.wins, 0);
  assert.equal(meta.bestAct, 0);
  assert.equal(run.completed, true);
});

/* ------------------------------------------------------------------ */
/* Shop, rest and events                                               */
/* ------------------------------------------------------------------ */
test('shop is generated with only gear and heal services', function () {
  const run = prepareRun(11, 'shop');
  assert.equal(run.phase, 'shop');
  assert.deepEqual(Object.keys(run.shop).sort(), ['gear', 'services']);
  assert.deepEqual(Object.keys(run.shop.services), ['heal']);
  assert.ok(!('cards' in run.shop));
  assert.equal(run.shop.cards, undefined);
  assert.ok(!('remove' in run.shop.services));
  assert.ok(!('upgrade' in run.shop.services));
  assert.equal(typeof E.shopBuyGear, 'function');
  assert.equal(typeof E.shopBuyHeal, 'function');
  assert.equal(typeof E.leaveShop, 'function');
  for (const fn of ['shopBuyCard', 'shopBuyRemove', 'shopBuyUpgrade']) assert.equal(E[fn], undefined);

  const gearItem = run.shop.gear;
  assert.ok(gearItem);
  assert.ok(R.gearById[gearItem.gearId]);
  assert.equal(gearItem.price, { common: 85, uncommon: 115, rare: 145 }[R.gearById[gearItem.gearId].rarity]);
  assert.equal(gearItem.sold, false);
  assert.equal(run.shop.services.heal.price, 35);
  assert.equal(run.shop.services.heal.used, false);
  assert.ok(!('deck' in run));

  const allGearRun = E.createRun({ classId: 'vanguard', doctrineId: 'training_wheel', seed: 12, now: 0 });
  allGearRun.gear = R.gear.map(function (g) { return g.id; });
  const emptyShop = E.generateShop(allGearRun);
  assert.equal(emptyShop.gear, null);
  assert.deepEqual(Object.keys(emptyShop.services), ['heal']);
});

test('shop purchases, the heal service and leaving work', function () {
  const run = prepareRun(11, 'shop');
  run.credits = 1000;
  const gearItem = run.shop.gear;
  let res = E.shopBuyGear(run);
  assert.ok(res.ok);
  assert.ok(run.gear.includes(gearItem.gearId));
  assert.equal(run.credits, 1000 - gearItem.price);
  assert.equal(gearItem.sold, true);
  res = E.shopBuyGear(run);
  assert.equal(res.ok, false);
  assert.equal(run.credits, 1000 - gearItem.price);

  assert.equal(E.shopBuyHeal(run).ok, false, 'cannot heal at full HP');
  run.hp = 5;
  const healPrice = run.shop.services.heal.price;
  const healAmount = Math.max(1, Math.floor(run.maxHp * 0.3));
  res = E.shopBuyHeal(run);
  assert.ok(res.ok);
  assert.equal(run.hp, 5 + healAmount);
  assert.equal(run.credits, 1000 - gearItem.price - healPrice);
  assert.equal(run.shop.services.heal.used, true);
  res = E.shopBuyHeal(run);
  assert.equal(res.ok, false);
  assert.equal(run.hp, 5 + healAmount);

  const stageBefore = run.map.stageIndex;
  res = E.leaveShop(run);
  assert.ok(res.ok);
  assert.equal(run.phase, 'map');
  assert.equal(run.map.stageIndex, stageBefore + 1);
  assert.equal(run.shop, null);
  assert.equal(run.node, null);
  assert.equal(run.stats.roomsCleared, 1);
});

test('shop rejects purchases without enough CRED', function () {
  const run = prepareRun(12, 'shop');
  run.credits = 0;
  run.hp = 1;
  const gearItem = run.shop.gear;
  assert.ok(gearItem);
  let res = E.shopBuyGear(run);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Not enough CRED.');
  assert.equal(gearItem.sold, false);
  assert.equal(run.credits, 0);
  assert.ok(!run.gear.includes(gearItem.gearId));

  res = E.shopBuyHeal(run);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Not enough CRED.');
  assert.equal(run.shop.services.heal.used, false);
  assert.equal(run.hp, 1);

  run.credits = gearItem.price - 1;
  assert.equal(E.shopBuyGear(run).ok, false);
  run.credits = gearItem.price;
  assert.ok(E.shopBuyGear(run).ok);
  assert.equal(run.credits, 0);
  assert.equal(run.phase, 'shop');
  assert.ok(E.leaveShop(run).ok);
  assert.equal(run.phase, 'map');
});

test('rest site heals, caps at max HP or skips, with no upgrade option', function () {
  let run = prepareRun(21, 'rest');
  run.hp = 5;
  const healAmount = Math.floor(run.maxHp * 0.3);
  let res = E.restHeal(run);
  assert.ok(res.ok);
  assert.equal(run.hp, 5 + healAmount);
  assert.equal(run.phase, 'map');
  assert.equal(run.map.stageIndex, 1);
  assert.equal(run.stats.roomsCleared, 1);

  run = prepareRun(24, 'rest');
  run.hp = run.maxHp - 2;
  res = E.restHeal(run);
  assert.ok(res.ok);
  assert.equal(run.hp, run.maxHp, 'rest healing is capped at max HP');
  assert.equal(run.phase, 'map');

  run = prepareRun(22, 'rest');
  const hpBefore = run.hp;
  res = E.restSkip(run);
  assert.ok(res.ok);
  assert.equal(run.hp, hpBefore);
  assert.equal(run.phase, 'map');
  assert.equal(run.map.stageIndex, 1);
  assert.equal(run.stats.roomsCleared, 1);
  assert.equal(run.node, null);

  run = prepareRun(23, 'rest');
  assert.equal(E.restHeal(run).ok, false, 'cannot rest-heal at full HP');
  assert.equal(run.phase, 'rest');
  assert.ok(E.restSkip(run).ok);
  assert.equal(run.phase, 'map');
  assert.equal(E.restUpgrade, undefined);
});

test('Wreckage and Fallen Probe gear choices grant gear and leave cleanly', function () {
  let run = prepareRun(31, 'event');
  run.event = { id: 'wreck' };
  assert.equal(E.chooseEvent(run, 999).ok, false, 'unknown event choice is rejected');
  assert.equal(E.leaveEvent(run).ok, false, 'cannot leave before choosing');
  const gearBefore = run.gear.length;
  const creditsBefore = run.credits;
  let res = E.chooseEvent(run, 1);
  assert.ok(res.ok);
  assert.equal(run.phase, 'eventResult');
  assert.equal(run.gear.length, gearBefore + 1);
  assert.ok(R.gearById[run.gear[run.gear.length - 1]]);
  assert.equal(run.credits, creditsBefore);
  assert.equal(run.eventResult.id, 'wreck');
  assert.equal(run.eventResult.title, 'Wreckage');
  assert.ok(run.eventResult.chosen.includes('Search the cockpit'));
  assert.ok(Array.isArray(run.eventResult.lines));
  assert.ok(run.eventResult.lines.length >= 1);
  const leave = E.leaveEvent(run);
  assert.ok(leave.ok);
  assert.equal(run.phase, 'map');
  assert.equal(run.map.stageIndex, 1);
  assert.equal(run.event, null);
  assert.equal(run.eventResult, null);
  assert.equal(run.stats.roomsCleared, 1);

  run = prepareRun(32, 'event');
  run.event = { id: 'probe' };
  const probeGearBefore = run.gear.length;
  res = E.chooseEvent(run, 0);
  assert.ok(res.ok);
  assert.equal(run.phase, 'eventResult');
  assert.equal(run.gear.length, probeGearBefore + 1);
  assert.ok(R.gearById[run.gear[run.gear.length - 1]]);
  assert.equal(run.eventResult.id, 'probe');
  assert.ok(E.leaveEvent(run).ok);
  assert.equal(run.phase, 'map');
});

test('Broker data core costs 35 CRED and adds 4 max HP', function () {
  let run = prepareRun(32, 'event');
  run.event = { id: 'broker' };
  run.credits = 100;
  run.hp = 5;
  const maxHpBefore = run.maxHp;
  let res = E.chooseEvent(run, 1);
  assert.ok(res.ok);
  assert.equal(run.phase, 'eventResult');
  assert.equal(run.credits, 65);
  assert.equal(run.maxHp, maxHpBefore + 4);
  assert.equal(run.hp, 9);
  assert.ok(run.eventResult.chosen.includes('data core'));
  assert.ok(run.eventResult.lines.includes('Max HP +4.'));

  run = prepareRun(33, 'event');
  run.event = { id: 'broker' };
  run.credits = 34;
  const gearBefore = run.gear.length;
  assert.equal(E.chooseEvent(run, 1).ok, false, 'data core requires 35 CRED');
  assert.equal(E.chooseEvent(run, 0).ok, false, 'sealed case requires 60 CRED');
  assert.equal(run.phase, 'event');
  assert.equal(run.credits, 34);
  assert.equal(run.gear.length, gearBefore);
  assert.equal(run.maxHp, maxHpBefore);
  run.credits = 35;
  res = E.chooseEvent(run, 1);
  assert.ok(res.ok);
  assert.equal(run.credits, 0);
  assert.equal(run.maxHp, maxHpBefore + 4);
  assert.equal(run.hp, run.maxHp);
});

test('event effects apply CRED, healing, damage and max HP changes', function () {
  let run = prepareRun(41, 'event');
  run.event = { id: 'wreck' };
  const creditsBefore = run.credits;
  let res = E.chooseEvent(run, 0);
  assert.ok(res.ok);
  assert.equal(run.credits, creditsBefore + 30);

  run = prepareRun(42, 'event');
  run.event = { id: 'beacon' };
  run.hp = 5;
  res = E.chooseEvent(run, 1);
  assert.ok(res.ok);
  assert.equal(run.hp, 15, 'healing caps at the 15 HP maximum');

  run = prepareRun(43, 'event');
  run.event = { id: 'reactor' };
  run.hp = 15;
  const gearBefore = run.gear.length;
  res = E.chooseEvent(run, 0);
  assert.ok(res.ok);
  assert.equal(run.hp, 7);
  assert.equal(run.gear.length, gearBefore + 1);

  run = prepareRun(44, 'event');
  run.event = { id: 'scout' };
  run.credits = 100;
  run.hp = 10;
  res = E.chooseEvent(run, 0);
  assert.ok(res.ok);
  assert.equal(run.credits, 85);
  assert.equal(run.maxHp, 18, '15 base + 3 event max HP');
  assert.equal(run.hp, 18, 'max HP gain and heal combine up to the new cap');
});

test('every event choice resolves and can be left', function () {
  for (const ev of R.events) {
    for (let i = 0; i < ev.choices.length; i++) {
      const run = prepareRun(100 + i, 'event');
      run.phase = 'event';
      run.node = { type: 'event' };
      run.event = { id: ev.id };
      run.credits = 9999;
      run.hp = Math.max(1, Math.floor(run.maxHp / 2));
      const res = E.chooseEvent(run, i);
      assert.ok(res.ok, ev.id + ' #' + i + ' failed: ' + JSON.stringify(res));
      assert.equal(run.phase, 'eventResult');
      assert.equal(run.eventResult.id, ev.id);
      assert.ok(Array.isArray(run.eventResult.lines));
      assert.ok(run.eventResult.lines.length > 0 || ev.choices[i].effects.length === 0);
      assert.ok(E.leaveEvent(run).ok, ev.id + ' #' + i + ' could not leave');
      assert.equal(run.phase, 'map');
      assert.equal(run.map.stageIndex, 1);
      assert.equal(run.event, null);
      assert.equal(run.eventResult, null);
      assert.equal(run.stats.roomsCleared, 1);
    }
  }
});

/* ------------------------------------------------------------------ */
/* Meta, sprites and FX                                                */
/* ------------------------------------------------------------------ */
test('class unlocking spends INTEL and is idempotent', function () {
  const meta = R.defaultMeta();
  assert.deepEqual(meta.unlocked, ['vanguard', 'ghost']);
  assert.equal(meta.intel, 0);
  assert.equal(meta.runs, 0);
  assert.equal(meta.wins, 0);
  assert.equal(meta.bestAct, 0);
  meta.intel = 30;
  let res = E.unlockClass(meta, 'cipher');
  assert.ok(res.ok);
  assert.equal(meta.intel, 5);
  assert.ok(meta.unlocked.includes('cipher'));
  res = E.unlockClass(meta, 'cipher');
  assert.equal(res.ok, false);
  assert.equal(meta.intel, 5);
  res = E.unlockClass(meta, 'wraith');
  assert.equal(res.ok, false);
  assert.equal(meta.intel, 5);
  res = E.unlockClass(meta, 'not-a-class');
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Unknown class.');
  meta.intel = 50;
  res = E.unlockClass(meta, 'wraith');
  assert.ok(res.ok);
  assert.equal(meta.intel, 0);
  assert.ok(meta.unlocked.includes('wraith'));
  assert.equal(meta.unlocked.length, 4);
});

test('every class and enemy renders a sprite', function () {
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets', 'player-noob.png')), 'player avatar asset exists');
  for (const id of R.classIds) {
    const svg = R.sprites.classSVG(id);
    assert.match(svg, /^<svg[\s>]/, 'class sprite ' + id);
    assert.ok(svg.indexOf('viewBox="0 0 100 112"') !== -1, 'class sprite viewbox ' + id);
    assert.ok(svg.indexOf('assets/player-noob.png') !== -1, 'class avatar uses the player asset ' + id);
  }
  for (const id of Object.keys(R.enemies)) {
    const svg = R.sprites.enemySVG(id);
    assert.match(svg, /^<svg[\s>]/, 'enemy sprite ' + id);
    assert.ok(svg.length > 400, 'enemy sprite too small ' + id);
  }
});

test('player actions emit per-hit combat FX events', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  const e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  const fx = [];
  const res = E.useAction(run, 'ball', e.uid, { bounced: true }, fx);
  assert.ok(res.ok);
  assert.equal(res.damage, 2);
  assert.equal(res.hits, 2);
  assert.equal(fx.length, 2);
  assert.equal(fx[0].attackerKind, 'player');
  assert.equal(fx[0].targetKind, 'enemy');
  assert.equal(fx[0].targetUid, e.uid);
  assert.equal(fx[0].groupId, fx[1].groupId);
  assert.equal(fx[0].incoming, 1);
  assert.equal(fx[0].blocked, 0);
  assert.equal(fx[0].hpLoss, 1);
  assert.equal(fx[0].hpBefore, 50);
  assert.equal(fx[0].hpAfter, 49);
  assert.equal(fx[1].incoming, 1);
  assert.equal(fx[1].blocked, 0);
  assert.equal(fx[1].hpLoss, 1);
  assert.equal(fx[1].hpBefore, fx[0].hpAfter);
  assert.equal(fx[1].hpAfter, 48);
  assert.equal(fx[0].hpBefore - fx[1].hpAfter, 2);
  assert.equal(fx[0].maxHp, 50);
  assert.equal(fx[0].aliveAfter, true);
  assert.equal(e.hp, 48);
});

test('enemy multi-hit attacks emit grouped FX events', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['venom_wizard'] });
  const enemy = run.combat.enemies[0];
  enemy.pattern = ['c'];
  enemy.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  const fx = [];
  const res = E.endTurn(run, fx);
  assert.ok(res.ok);
  assert.equal(fx.length, 2);
  assert.equal(fx[0].attackerKind, 'enemy');
  assert.equal(fx[0].attackerUid, enemy.uid);
  assert.equal(fx[0].targetKind, 'player');
  assert.equal(fx[0].groupId, fx[1].groupId);
  assert.equal(fx[0].incoming, 1, 'Flurry: round(2 * 0.7) = 1 per hit');
  assert.equal(fx[0].hpLoss, 1);
  assert.equal(fx[0].blocked, 0);
  assert.equal(fx[0].hpBefore, 50);
  assert.equal(fx[0].hpAfter, 49);
  assert.equal(fx[1].hpLoss, 1);
  assert.equal(fx[1].hpBefore, fx[0].hpAfter);
  assert.equal(fx[1].hpAfter, 48);
  assert.equal(run.combat.player.hp, 48);
});

test('blocked enemy hits emit FX with the absorbed Block amount', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['venom_wizard'] });
  const enemy = run.combat.enemies[0];
  enemy.pattern = ['c'];
  enemy.moveIndex = 0;
  quietCombat(run);
  run.combat.player.block = 1;
  run.combat.player.hp = 50;
  const fx = [];
  E.endTurn(run, fx);
  assert.equal(fx.length, 2);
  assert.equal(fx[0].incoming, 1);
  assert.equal(fx[0].blocked, 1);
  assert.equal(fx[0].hpLoss, 0);
  assert.equal(fx[0].blockBefore, 1);
  assert.equal(fx[0].blockAfter, 0);
  assert.equal(fx[0].hpBefore, 50);
  assert.equal(fx[0].hpAfter, 50);
  assert.equal(fx[1].blocked, 0);
  assert.equal(fx[1].hpLoss, 1);
  assert.equal(fx[1].hpBefore, 50);
  assert.equal(fx[1].hpAfter, 49);
  assert.equal(run.combat.player.hp, 49);
});

/* ------------------------------------------------------------------ */
/* Move cards and new actions                                          */
/* ------------------------------------------------------------------ */
test('move cards require an elite unlock and respect category and class rules', function () {
  const vanguard = freshCombat({ classId: 'vanguard', enemies: ['nooblet', 'sharp_nooblet'] });
  const e0 = setEnemyTough(vanguard, 0, 50);
  setEnemyTough(vanguard, 1, 50);
  quietCombat(vanguard);
  assert.deepEqual(vanguard.moves, []);
  for (const moveId of R.moveCardIds) {
    const can = E.canUseAction(vanguard, moveId);
    assert.equal(can.ok, false, moveId + ' should be locked');
    assert.equal(can.error, 'That move card has not been unlocked.');
    const snapshot = JSON.stringify(vanguard);
    const res = E.useAction(vanguard, moveId, e0.uid, {});
    assert.equal(res.ok, false, moveId + ' useAction should be locked');
    assert.equal(res.error, 'That move card has not been unlocked.');
    assert.equal(JSON.stringify(vanguard), snapshot, moveId + ' locked rejection had side effects');
  }
  assert.equal(E.canUseAction(vanguard, 'sword').ok, true, 'base actions are always available');
  assert.equal(E.canUseAction(vanguard, 'ball').ok, true);
  assert.equal(E.canUseAction(vanguard, 'other').ok, true, 'base Other remains available with 3 SP');

  /* Unlocking does not bypass class restrictions. */
  for (const classId of R.classIds) {
    for (const moveId of R.moveCardIds) {
      const action = R.actions[moveId];
      const allowed = !action.classes || action.classes.includes(classId);
      const run = freshCombat({ classId: classId, enemies: ['nooblet'] });
      run.moves = [moveId];
      quietCombat(run);
      const can = E.canUseAction(run, moveId);
      assert.equal(can.ok, allowed, classId + ' with owned ' + moveId);
      assert.equal(run.moves.length, 1);
      if (!allowed) {
        assert.equal(can.error, 'That action is not available to this class.');
        const snapshot = JSON.stringify(run);
        const res = E.useAction(run, moveId, run.combat.enemies[0].uid, {});
        assert.equal(res.ok, false);
        assert.equal(res.error, 'That action is not available to this class.');
        assert.equal(JSON.stringify(run), snapshot, classId + '/' + moveId + ' rejection had side effects');
      }
    }
  }

  /* Wraith can never use Linebounce, while the cross-class move cards are
   * usable by every class once they are owned. */
  const universalMoves = R.moveCardIds.filter(function (id) {
    const action = R.actions[id];
    return !action.classes || action.classes.length === R.classIds.length;
  });
  assert.ok(universalMoves.includes('sword_toss'));
  assert.ok(universalMoves.includes('fireball'));
  assert.ok(universalMoves.includes('focus'));
  assert.ok(universalMoves.includes('infect'));
  for (const moveId of universalMoves) {
    for (const classId of R.classIds) {
      const run = freshCombat({ classId: classId, enemies: ['nooblet'] });
      run.moves = [moveId];
      quietCombat(run);
      assert.equal(E.canUseAction(run, moveId).ok, true, classId + '/' + moveId);
    }
  }
  const wraith = freshCombat({ classId: 'wraith', enemies: ['nooblet'] });
  wraith.moves = ['linebounce'];
  quietCombat(wraith);
  assert.equal(E.canUseAction(wraith, 'linebounce').ok, false);
  assert.equal(E.canUseAction(wraith, 'linebounce').error, 'That action is not available to this class.');
});

test('actionsInCategory lists class-legal base actions plus owned move cards', function () {
  function ids(run, categoryId) {
    return R.actionsInCategory(run, categoryId).map(function (action) { return action.id; });
  }

  const vanguard = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  assert.deepEqual(ids(vanguard, 'ball'), ['ball']);
  assert.deepEqual(ids(vanguard, 'sword'), ['sword']);
  assert.deepEqual(ids(vanguard, 'other'), ['other']);
  assert.deepEqual(ids(vanguard, 'strategies'), []);
  vanguard.moves = ['rocket_boots', 'focus'];
  assert.deepEqual(ids(vanguard, 'other'), ['other', 'rocket_boots']);
  assert.deepEqual(ids(vanguard, 'ball'), ['ball'], 'owned cards only join their own category');
  assert.deepEqual(ids(vanguard, 'strategies'), ['focus'], 'Focus is an owned Strategies card');
  assert.deepEqual(ids(vanguard, 'sword'), ['sword']);
  assert.equal(ids(vanguard, 'not-a-category').length, 0);

  const ghost = freshCombat({ classId: 'ghost', enemies: ['nooblet'] });
  ghost.moves = ['linebounce', 'power_stab', 'sword_toss', 'infect'];
  assert.deepEqual(ids(ghost, 'ball'), ['ball', 'linebounce']);
  assert.deepEqual(ids(ghost, 'sword'), ['sword', 'power_stab', 'sword_toss', 'infect']);
  assert.deepEqual(ids(ghost, 'other'), ['other']);
  assert.deepEqual(ids(ghost, 'strategies'), []);

  const cipher = freshCombat({ classId: 'cipher', enemies: ['nooblet'] });
  cipher.moves = R.moveCardIds.slice();
  assert.deepEqual(ids(cipher, 'ball'), ['ball', 'linebounce', 'fireball']);
  assert.deepEqual(ids(cipher, 'sword'), ['sword', 'power_stab', 'sword_toss', 'infect']);
  assert.deepEqual(ids(cipher, 'other'), ['other', 'rocket_boots']);
  assert.deepEqual(ids(cipher, 'strategies'), ['defense_down', 'focus'], 'Cipher base strategy plus owned Focus');

  const wraith = freshCombat({ classId: 'wraith', enemies: ['nooblet'] });
  wraith.moves = R.moveCardIds.slice();
  assert.deepEqual(ids(wraith, 'ball'), ['launcher', 'fireball'], 'Wraith cannot use Linebounce');
  assert.deepEqual(ids(wraith, 'sword'), ['sword', 'power_stab', 'sword_toss', 'infect']);
  assert.deepEqual(ids(wraith, 'other'), ['other', 'rocket_boots']);
  assert.deepEqual(ids(wraith, 'strategies'), ['focus'], 'Wraith has no base strategy');

  assert.deepEqual(ids(null, 'ball'), [], 'no run means no menu actions');
});

test('Linebounce hits every living enemy once for 2 damage, in formation order', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet', 'sharp_nooblet', 'cultist_noob'] });
  const e0 = setEnemyTough(run, 0, 50);
  const e1 = setEnemyTough(run, 1, 50);
  const e2 = setEnemyTough(run, 2, 50);
  run.moves = ['linebounce'];
  quietCombat(run);
  const fx = [];
  let res = E.useAction(run, 'linebounce', null, {}, fx);
  assert.ok(res.ok);
  assert.equal(res.damage, 6);
  assert.equal(res.hits, 3);
  assert.equal(e0.hp, 48);
  assert.equal(e1.hp, 48);
  assert.equal(e2.hp, 48);
  assert.equal(run.combat.player.sp, 2, 'Linebounce costs 1 SP');
  assert.equal(run.combat.movesThisTurn, 1);
  assert.equal(fx.length, 3);
  assert.deepEqual(fx.map(function (ev) { return ev.targetUid; }), [e0.uid, e1.uid, e2.uid]);
  assert.ok(fx.every(function (ev) { return ev.groupId === fx[0].groupId; }));
  assert.deepEqual(fx.map(function (ev) { return ev.incoming; }), [2, 2, 2]);

  /* A lone enemy takes 2 damage once; no target is required. */
  let solo = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  let lone = setEnemyTough(solo, 0, 50);
  solo.moves = ['linebounce'];
  quietCombat(solo);
  res = E.useAction(solo, 'linebounce');
  assert.ok(res.ok, 'Linebounce does not need a target');
  assert.equal(res.damage, 2);
  assert.equal(res.hits, 1);
  assert.equal(lone.hp, 48);

  /* Dead enemies are skipped. */
  const group = freshCombat({ classId: 'vanguard', enemies: ['nooblet', 'sharp_nooblet', 'cultist_noob'] });
  const g0 = setEnemyTough(group, 0, 50);
  const g1 = setEnemyTough(group, 1, 50);
  const g2 = setEnemyTough(group, 2, 50);
  g1.alive = false;
  group.moves = ['linebounce'];
  quietCombat(group);
  res = E.useAction(group, 'linebounce', null, {});
  assert.ok(res.ok);
  assert.equal(res.damage, 4);
  assert.equal(res.hits, 2);
  assert.equal(g0.hp, 48);
  assert.equal(g1.hp, 50, 'the dead enemy is not hit');
  assert.equal(g2.hp, 48);

  /* With no living enemies there is nothing to bounce through. */
  lone.alive = false;
  solo.combat.movesThisTurn = 0;
  const noTargets = E.canUseAction(solo, 'linebounce');
  assert.equal(noTargets.ok, false);
  assert.equal(noTargets.error, 'There are no targets.');
});

test('Linebounce uses the attack pipeline for Strength, Weak, Vulnerable, Defense Down, Block and Predator', function () {
  /* Ghost Predator applies to the first hit only. */
  let run = freshCombat({ classId: 'ghost', enemies: ['nooblet', 'sharp_nooblet', 'cultist_noob'] });
  let e0 = setEnemyTough(run, 0, 50);
  let e1 = setEnemyTough(run, 1, 50);
  let e2 = setEnemyTough(run, 2, 50);
  run.moves = ['linebounce'];
  quietCombat(run, { firstHitUsed: false });
  const fx = [];
  let res = E.useAction(run, 'linebounce', null, {}, fx);
  assert.ok(res.ok);
  assert.equal(res.damage, 8, 'first target takes 4, later targets 2 each');
  assert.equal(res.hits, 3);
  assert.deepEqual(fx.map(function (ev) { return ev.incoming; }), [4, 2, 2]);
  assert.equal(e0.hp, 46);
  assert.equal(e1.hp, 48);
  assert.equal(e2.hp, 48);
  assert.equal(run.combat.flags.firstHitUsed, true, 'Predator is consumed by the first hit');

  /* Strength, Vulnerable, Defense Down and per-target Block. */
  run = freshCombat({ classId: 'vanguard', enemies: ['nooblet', 'sharp_nooblet', 'cultist_noob'] });
  e0 = setEnemyTough(run, 0, 50);
  e1 = setEnemyTough(run, 1, 50);
  e2 = setEnemyTough(run, 2, 50);
  run.moves = ['linebounce'];
  quietCombat(run);
  run.combat.player.statuses.strength = 1;
  e0.statuses.vulnerable = 1;
  e1.statuses.defenseDown = 1;
  e2.block = 1;
  res = E.useAction(run, 'linebounce', null, {});
  assert.ok(res.ok);
  assert.equal(res.damage, 10, '4 + 4 + 3 minus 1 Block');
  assert.equal(res.hits, 3);
  assert.equal(e0.hp, 46);
  assert.equal(e1.hp, 46);
  assert.equal(e2.hp, 48);
  assert.equal(e2.block, 0);

  /* Weak reduces every hit. */
  run = freshCombat({ classId: 'vanguard', enemies: ['nooblet', 'sharp_nooblet', 'cultist_noob'] });
  e0 = setEnemyTough(run, 0, 50);
  e1 = setEnemyTough(run, 1, 50);
  e2 = setEnemyTough(run, 2, 50);
  run.moves = ['linebounce'];
  quietCombat(run);
  run.combat.player.statuses.weak = 1;
  res = E.useAction(run, 'linebounce', null, {});
  assert.ok(res.ok);
  assert.equal(res.damage, 3, 'floor(2 * 0.75) = 1 per enemy');
  assert.equal(res.hits, 3);
  assert.equal(e0.hp, 49);
  assert.equal(e1.hp, 49);
  assert.equal(e2.hp, 49);
});

test('Power Stab uses outcome.perfect for 2 or 3 damage and costs 1 SP', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  const e = setEnemyTough(run, 0, 50);
  run.moves = ['power_stab'];
  quietCombat(run);

  let res = E.useAction(run, 'power_stab', e.uid, { perfect: false });
  assert.ok(res.ok);
  assert.equal(res.damage, 2, 'non-perfect Power Stab deals 2');
  assert.equal(res.hits, 1);
  assert.equal(e.hp, 48);
  assert.equal(run.combat.player.sp, 2, 'Power Stab costs 1 SP');
  assert.equal(run.combat.movesThisTurn, 1);

  resetTurn(run, { sp: 3 });
  res = E.useAction(run, 'power_stab', e.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 3, 'perfect Power Stab deals 3');
  assert.equal(e.hp, 45);
  assert.equal(run.combat.player.sp, 2);

  /* It is a real attack, so Strength applies to the hit. */
  run.combat.player.statuses.strength = 1;
  resetTurn(run, { sp: 3 });
  res = E.useAction(run, 'power_stab', e.uid, { perfect: true });
  assert.equal(res.damage, 4, '3 base + 1 Strength');
  assert.equal(e.hp, 41);

  /* A missing outcome object is treated as a non-perfect tap. */
  run.combat.player.statuses.strength = 0;
  resetTurn(run, { sp: 3 });
  res = E.useAction(run, 'power_stab', e.uid, {});
  assert.equal(res.damage, 2);
  assert.equal(e.hp, 39);
});

test('Rocket Boots applies 2 turns of Burn on a perfect hit, but not on a miss or a kill', function () {
  /* A perfect hit applies Burn even when Block absorbs the kick. */
  let run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  let e = setEnemyTough(run, 0, 50);
  run.moves = ['rocket_boots'];
  quietCombat(run);
  e.block = 1;
  let res = E.useAction(run, 'rocket_boots', e.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 0, 'Block absorbed the 1-damage kick');
  assert.equal(res.hits, 1, 'the hit still connected');
  assert.equal(e.hp, 50);
  assert.equal(e.block, 0);
  assert.equal(e.statuses.burn, 2, 'Burn is applied despite the blocked hit');
  assert.equal(run.combat.player.sp, 2, 'Rocket Boots costs 1 SP');
  assert.equal(run.combat.movesThisTurn, 1);
  assert.match(run.combat.log.join(' '), /is burning for 2 turns/);
  /* Burn ticks after the enemy acts, ignoring any Block it gains. */
  e.pattern = ['b'];
  e.moveIndex = 0;
  E.endTurn(run);
  assert.equal(e.hp, 49, 'Burn tick 1');
  assert.equal(e.statuses.burn, 1);
  E.endTurn(run);
  assert.equal(e.hp, 48, 'Burn tick 2');
  assert.equal(e.statuses.burn, 0);
  E.endTurn(run);
  assert.equal(e.hp, 48, 'no Burn after it expires');

  /* A miss deals 0 and applies no Burn. */
  run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  e = setEnemyTough(run, 0, 50);
  run.moves = ['rocket_boots'];
  quietCombat(run);
  res = E.useAction(run, 'rocket_boots', e.uid, { perfect: false });
  assert.ok(res.ok);
  assert.equal(res.damage, 0);
  assert.equal(res.hits, 0);
  assert.equal(e.hp, 50);
  assert.equal(e.statuses.burn, 0);
  assert.match(run.combat.log.join(' '), /does no damage/);

  /* No Burn is applied to a target that died from the kick. */
  run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  e = setEnemyTough(run, 0, 1);
  run.moves = ['rocket_boots'];
  quietCombat(run);
  res = E.useAction(run, 'rocket_boots', e.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(e.hp, 0);
  assert.equal(e.alive, false);
  assert.equal(e.statuses.burn, 0, 'no Burn on a dead target');
  assert.equal(run.phase, 'reward');
  assert.ok(!/is burning/.test(run.combat.log.join(' ')));
});

/* ------------------------------------------------------------------ */
/* Combat redesign coverage: doctrines, cards, Poison, enemy styles    */
/* ------------------------------------------------------------------ */
test('all classes share 15 base HP and only HP+ adds max HP', function () {
  for (const classId of R.classIds) {
    const run = E.createRun({ classId: classId, doctrineId: 'training_wheel', seed: 1, now: 0 });
    assert.equal(R.classes[classId].hp, 15, classId + ' data HP');
    assert.equal(run.maxHp, 15, classId + ' run maxHp');
    assert.equal(run.hp, 15, classId + ' starting current HP');
  }

  let run = freshCombat({ classId: 'ghost', doctrineId: 'training_wheel', enemies: ['nooblet'] });
  assert.equal(run.maxHp, 15, 'no weapon max HP exists');
  assert.equal(run.hp, 15);
  assert.equal(run.combat.player.hp, 15);

  run = freshCombat({ classId: 'ghost', doctrineId: 'hp_plus', enemies: ['nooblet'] });
  assert.equal(run.maxHp, 25, '15 base + 10 HP+');
  assert.equal(run.hp, 25);
  assert.equal(run.combat.player.hp, 25);
});

test('card_choice adds the selected starter card and rejects unknown starters', function () {
  for (const starterCardId of R.starterCardIds) {
    const run = E.createRun({
      classId: 'ghost', doctrineId: 'card_choice',
      starterCardId: starterCardId, seed: 11, now: 0
    });
    assert.equal(run.v, 5);
    assert.equal(run.starterCardId, starterCardId);
    assert.deepEqual(run.moves, [starterCardId], starterCardId + ' should start owned');
    assert.equal(run.maxHp, 15);
    assert.equal(run.hp, run.maxHp);
  }

  const fallback = E.createRun({
    classId: 'ghost', doctrineId: 'card_choice', seed: 11, now: 0
  });
  assert.equal(fallback.starterCardId, 'sword_toss', 'omitted starter defaults to Sword Toss');
  assert.deepEqual(fallback.moves, ['sword_toss']);

  assert.throws(function () {
    E.createRun({
      classId: 'ghost', doctrineId: 'card_choice',
      starterCardId: 'not_a_card', seed: 11, now: 0
    });
  }, /Unknown starting card: not_a_card/);

  /* A starting card is already owned, so an elite will not offer it again. */
  const rewardRun = E.createRun({
    classId: 'cipher', doctrineId: 'card_choice',
    starterCardId: 'infect', seed: 1234, now: 0
  });
  rewardRun.node = { type: 'elite' };
  E.startCombat(rewardRun, 'elite', ['blue_noob']);
  const elite = setEnemyTough(rewardRun, 0, 1);
  quietCombat(rewardRun);
  assert.ok(E.useAction(rewardRun, 'sword', elite.uid, { perfect: true }).ok);
  assert.equal(rewardRun.phase, 'reward');
  assert.notEqual(rewardRun.rewards.moveId, 'infect', 'the owned starter is not dropped again');
  assert.ok(R.moveCardIds.includes(rewardRun.rewards.moveId));
});

test('the removed breach, bastion and phantom doctrines are rejected by createRun', function () {
  for (const doctrineId of ['breach', 'bastion', 'phantom']) {
    assert.equal(R.doctrines[doctrineId], undefined);
    assert.throws(function () {
      E.createRun({ classId: 'vanguard', doctrineId: doctrineId, seed: 1, now: 0 });
    }, new RegExp('Unknown doctrine: ' + doctrineId));
  }
});

test('Sword Toss can target any enemy, dealing 2 on a perfect tap and 0 on a miss', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet', 'sharp_nooblet', 'cultist_noob'] });
  const e0 = setEnemyTough(run, 0, 50);
  const e1 = setEnemyTough(run, 1, 50);
  const e2 = setEnemyTough(run, 2, 50);
  run.moves = ['sword_toss'];
  quietCombat(run);
  const spBefore = run.combat.player.sp;

  assert.deepEqual(
    E.eligibleTargets(run, 'sword_toss').map(function (e) { return e.uid; }),
    [e0.uid, e1.uid, e2.uid],
    'Sword Toss ignores formation order'
  );

  let res = E.useAction(run, 'sword_toss', e2.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 2);
  assert.equal(res.hits, 1);
  assert.equal(e2.hp, 48);
  assert.equal(e0.hp, 50);
  assert.equal(e1.hp, 50);
  assert.equal(run.combat.player.sp, spBefore, 'Sword Toss is free');
  assert.equal(run.combat.movesThisTurn, 1);

  resetTurn(run);
  res = E.useAction(run, 'sword_toss', e0.uid, { perfect: false });
  assert.ok(res.ok);
  assert.equal(res.damage, 0);
  assert.equal(res.hits, 0);
  assert.equal(e0.hp, 50);
  assert.equal(e1.hp, 50);
  assert.equal(e2.hp, 48);
  assert.equal(run.combat.player.sp, spBefore);
  assert.equal(run.combat.movesThisTurn, 1);
  assert.match(run.combat.log.join(' '), /does no damage/);

  resetTurn(run);
  res = E.useAction(run, 'sword_toss', e1.uid, {});
  assert.ok(res.ok);
  assert.equal(res.damage, 0, 'a missing perfect flag is a miss');
  assert.equal(e1.hp, 50);
});

test('Infect targets only the closest enemy and applies Poison only on a perfect hit', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet', 'sharp_nooblet', 'cultist_noob'] });
  const e0 = setEnemyTough(run, 0, 50);
  const e1 = setEnemyTough(run, 1, 50);
  const e2 = setEnemyTough(run, 2, 50);
  run.moves = ['infect'];
  quietCombat(run);

  assert.deepEqual(E.eligibleTargets(run, 'infect').map(function (e) { return e.uid; }), [e0.uid]);
  let res = E.useAction(run, 'infect', e1.uid, { perfect: true });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'That move can only target the closest enemy.');
  assert.equal(run.combat.player.sp, 3);
  assert.equal(run.combat.movesThisTurn, 0);

  res = E.useAction(run, 'infect', e0.uid, { perfect: false });
  assert.ok(res.ok);
  assert.equal(res.damage, 1);
  assert.equal(res.hits, 1);
  assert.equal(e0.hp, 49);
  assert.equal(e0.statuses.poison, 0, 'a miss applies no Poison');
  assert.equal(e1.statuses.poison, 0);
  assert.equal(run.combat.player.sp, 2, 'Infect costs 1 SP even on a miss');
  assert.equal(run.combat.movesThisTurn, 1);

  resetTurn(run, { sp: 3 });
  res = E.useAction(run, 'infect', e0.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 2);
  assert.equal(res.hits, 1);
  assert.equal(e0.hp, 47);
  assert.equal(e0.statuses.poison, 2);
  assert.equal(e1.statuses.poison, 0, 'Poison only lands on the chosen closest target');
  assert.equal(run.combat.player.sp, 2);
  assert.equal(run.combat.movesThisTurn, 1);

  /* Killing the target prevents the Poison application. */
  const killRun = freshCombat({ classId: 'ghost', enemies: ['nooblet', 'sharp_nooblet'] });
  const killTarget = setEnemyTough(killRun, 0, 1);
  setEnemyTough(killRun, 1, 50);
  killRun.moves = ['infect'];
  quietCombat(killRun);
  res = E.useAction(killRun, 'infect', killTarget.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(killTarget.alive, false);
  assert.equal(killTarget.hp, 0);
  assert.equal(killTarget.statuses.poison, 0, 'a dead target is not poisoned');
});

test('Fireball hits and ignites only the targeted enemy for 1 SP', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet', 'sharp_nooblet', 'cultist_noob'] });
  const e0 = setEnemyTough(run, 0, 50);
  const e1 = setEnemyTough(run, 1, 50);
  const e2 = setEnemyTough(run, 2, 50);
  e2.alive = false;
  run.moves = ['fireball'];
  quietCombat(run);
  assert.deepEqual(
    E.eligibleTargets(run, 'fireball').map(function (e) { return e.uid; }),
    [e0.uid, e1.uid],
    'Fireball can target any living enemy'
  );

  const missing = E.useAction(run, 'fireball', null, {});
  assert.equal(missing.ok, false);
  assert.equal(missing.error, 'Choose a target.');
  assert.equal(run.stats.actionsUsed, 0, 'a missing target does not use the card');
  assert.equal(e0.statuses.burn, 0);
  assert.equal(e1.statuses.burn, 0);

  const res = E.useAction(run, 'fireball', e1.uid, {});
  assert.ok(res.ok);
  assert.equal(res.damage, 0, 'Fireball has no direct damage');
  assert.equal(res.hits, 0);
  assert.equal(res.burned, 1);
  assert.equal(res.targetUid, e1.uid);
  assert.equal(e0.hp, 50);
  assert.equal(e1.hp, 50);
  assert.equal(e0.statuses.burn, 0, 'Fireball does not ignite untargeted enemies');
  assert.equal(e1.statuses.burn, 2);
  assert.equal(e2.statuses.burn, 0, 'Fireball does not touch dead enemies');
  assert.equal(run.combat.player.sp, 2, 'Fireball costs 1 SP');
  assert.equal(run.combat.movesThisTurn, 1);
  assert.match(run.combat.log.join(' '), /Fireball hits and ignites Sharp Nooblet for 2 turns/);
});

test('Focus ends the turn and grants 1 SP, capped at MAX_SP', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  const e = setEnemyTough(run, 0, 50);
  run.moves = ['focus'];
  quietCombat(run, { sp: 0 });

  assert.equal(E.canUseAction(run, 'focus').ok, true, 'Focus needs no target and costs no SP');
  let res = E.useAction(run, 'focus', null, {});
  assert.ok(res.ok);
  assert.equal(res.damage, 0);
  assert.equal(res.hits, 0);
  assert.equal(res.spGained, 1);
  assert.equal(res.endedTurn, true);
  assert.equal(run.combat.player.sp, 1);
  assert.equal(run.combat.movesThisTurn, E.MAX_MOVES, 'Focus ends the turn immediately');
  assert.equal(run.stats.actionsUsed, 1);
  assert.equal(e.hp, 50, 'Focus does not damage the enemy');
  assert.equal(run.combat.turn, 1, 'Focus leaves the enemy turn to the caller');
  const blocked = E.canUseAction(run, 'focus');
  assert.equal(blocked.ok, false);
  assert.equal(blocked.error, 'You already used both moves this turn.');

  resetTurn(run, { sp: 3 });
  res = E.useAction(run, 'focus', null, {});
  assert.ok(res.ok);
  assert.equal(res.spGained, 0, 'Focus cannot exceed the SP cap');
  assert.equal(run.combat.player.sp, 3);
  assert.equal(run.combat.movesThisTurn, E.MAX_MOVES);
  assert.equal(res.endedTurn, true);
});

test('the Strategies menu exposes Cipher Defense Down and owned Focus', function () {
  const cipher = freshCombat({ classId: 'cipher', enemies: ['nooblet'] });
  const strategies = R.actionCategoriesFor('cipher').find(function (c) { return c.id === 'strategies'; });
  assert.equal(strategies.menu, true);
  assert.equal(strategies.actionId, undefined, 'Cipher binds Defense Down through the menu, not the slot');
  assert.deepEqual(
    R.actionsInCategory(cipher, 'strategies').map(function (action) { return action.id; }),
    ['defense_down']
  );
  cipher.moves = ['focus'];
  assert.deepEqual(
    R.actionsInCategory(cipher, 'strategies').map(function (action) { return action.id; }),
    ['defense_down', 'focus']
  );

  const vanguard = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  assert.deepEqual(R.actionsInCategory(vanguard, 'strategies'), []);
  vanguard.moves = ['focus'];
  assert.deepEqual(
    R.actionsInCategory(vanguard, 'strategies').map(function (action) { return action.id; }),
    ['focus']
  );

  const base = R.actionCategoriesById.strategies;
  assert.equal(base.menu, true);
  assert.equal(base.actionId, undefined);
});

test('Poison ticks at the start of the player turn and decays each turn', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['helmet_noob'] });
  const e = run.combat.enemies[0];
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  const p = run.combat.player;
  p.hp = 10;
  p.block = 5;
  p.statuses.poison = 2;

  E.endTurn(run);
  assert.equal(p.hp, 9, 'Poison deals 1 at the start of the player turn');
  assert.equal(p.statuses.poison, 1, 'Poison value is remaining turns');
  assert.equal(p.block, 0, 'Block resets at the start of the player turn and does not stop Poison');
  E.endTurn(run);
  assert.equal(p.hp, 8, 'the second Poison tick deals 1');
  assert.equal(p.statuses.poison, 0);
  E.endTurn(run);
  assert.equal(p.hp, 8, 'no Poison damage after its turns expire');
  assert.equal(run.phase, 'combat');
});

test('Poison ticks at the start of the enemy turn before its action and decays each turn', function () {
  let run = freshCombat({ classId: 'ghost', enemies: ['helmet_noob'] });
  let e = setEnemyTough(run, 0, 50);
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 15;
  e.statuses.poison = 2;

  E.endTurn(run);
  assert.equal(e.hp, 49, 'Poison deals 1 at the start of the enemy turn');
  assert.equal(e.statuses.poison, 1, 'Poison value is remaining turns');
  assert.equal(run.combat.player.hp, 15, 'the enemy action still resolves after the tick');
  E.endTurn(run);
  assert.equal(e.hp, 48);
  assert.equal(e.statuses.poison, 0);
  E.endTurn(run);
  assert.equal(e.hp, 48, 'no Poison damage after its turns expire');

  /* Poison and Toxin tick together before the action. */
  run = freshCombat({ classId: 'ghost', enemies: ['helmet_noob'] });
  e = setEnemyTough(run, 0, 50);
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 15;
  e.statuses.toxin = 2;
  e.statuses.poison = 2;
  E.endTurn(run);
  assert.equal(e.hp, 47, 'Toxin 2 then Poison 1');
  assert.equal(e.statuses.toxin, 1);
  assert.equal(e.statuses.poison, 1);

  /* A Poison tick that kills the enemy prevents its action. */
  run = freshCombat({ classId: 'ghost', enemies: ['helmet_noob'] });
  e = setEnemyTough(run, 0, 1);
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 15;
  e.statuses.poison = 1;
  E.endTurn(run);
  assert.equal(e.alive, false);
  assert.equal(e.hp, 0);
  assert.equal(run.combat.player.hp, 15, 'a dead enemy does not attack');
  assert.equal(run.phase, 'reward');
});

test('every enemy has a valid attackStyle assigned from its art', function () {
  assert.deepEqual(Object.keys(R.attackStyles).sort(), ['instant', 'rush', 'slam']);
  assert.equal(R.attackStyles.instant.blockMs, 1000);
  assert.equal(R.attackStyles.instant.name, 'Instant Rush');
  assert.equal(R.attackStyles.rush.blockMs, 1000);
  assert.equal(R.attackStyles.rush.name, 'Rush');
  assert.equal(R.attackStyles.slam.blockMs, 1000);
  assert.equal(R.attackStyles.slam.name, 'Jump Slam');
  for (const [id, style] of Object.entries(R.attackStyles)) {
    assert.equal(style.id, id);
    assert.ok(style.name && style.desc);
    assert.equal(style.blockMs, 1000, id + ' block window is one second');
  }

  const expectedByArt = {
    trooper: 'rush', captain: 'rush', turret: 'rush', overseer: 'rush', director: 'rush',
    riot: 'slam', praetorian: 'slam', mech: 'slam', gatekeeper: 'slam',
    shock: 'instant', assassin: 'instant', drone: 'instant', hound: 'instant', crawler: 'instant'
  };
  assert.equal(Object.keys(expectedByArt).length, 14);
  for (const [id, def] of Object.entries(R.enemies)) {
    assert.ok(expectedByArt[def.art], id + ' has unknown art ' + def.art);
    assert.equal(def.attackStyle, expectedByArt[def.art], id + ' attackStyle');
    assert.ok(R.attackStyles[def.attackStyle], id + ' attackStyle does not exist');
  }
});

test('enemyTurnPreview exposes the move, style, block window and pre-action status values', function () {
  const previews = [
    { enemy: 'helmet_noob', move: 'a', name: 'Slam', style: 'slam', blockMs: 1000, styleName: 'Jump Slam' },
    { enemy: 'nooblet', move: 'a', name: 'Strike', style: 'rush', blockMs: 1000, styleName: 'Rush' },
    { enemy: 'sharp_nooblet', move: 'a', name: 'Slash', style: 'instant', blockMs: 1000, styleName: 'Instant Rush' }
  ];
  for (const spec of previews) {
    const run = freshCombat({ classId: 'ghost', enemies: [spec.enemy] });
    const e = run.combat.enemies[0];
    e.pattern = [spec.move];
    e.moveIndex = 0;
    quietCombat(run);
    const preview = E.enemyTurnPreview(run, e.uid);
    assert.ok(preview, spec.enemy + ' preview');
    assert.deepEqual(
      Object.keys(preview).sort(),
      ['attackStyle', 'blockMs', 'effects', 'hasAttack', 'hp', 'moveId', 'name', 'poison', 'styleName', 'toxin', 'uid'].sort()
    );
    assert.equal(preview.uid, e.uid);
    assert.equal(preview.moveId, spec.move);
    assert.equal(preview.name, spec.name);
    assert.deepEqual(preview.effects, R.enemies[spec.enemy].moves[spec.move].effects);
    assert.equal(preview.hasAttack, true);
    assert.equal(preview.attackStyle, spec.style);
    assert.equal(preview.blockMs, spec.blockMs);
    assert.equal(preview.styleName, spec.styleName);
    assert.equal(preview.toxin, 0);
    assert.equal(preview.poison, 0);
    assert.equal(preview.hp, e.hp);
  }

  const run = freshCombat({ classId: 'ghost', enemies: ['helmet_noob'] });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  e.statuses.toxin = 2;
  e.statuses.poison = 1;
  e.hp = 2;
  const statusesBefore = JSON.stringify(e.statuses);
  const preview = E.enemyTurnPreview(run, e.uid);
  assert.equal(preview.toxin, 2);
  assert.equal(preview.poison, 1);
  assert.equal(preview.hp, 2);
  assert.equal(JSON.stringify(e.statuses), statusesBefore, 'preview must not tick statuses');
  assert.equal(e.hp, 2);

  /* Brace has no atk effect, so the player gets no block window for it. */
  e.pattern = ['b'];
  e.moveIndex = 0;
  const guard = E.enemyTurnPreview(run, e.uid);
  assert.equal(guard.moveId, 'b');
  assert.equal(guard.name, 'Brace');
  assert.equal(guard.hasAttack, false, 'a non-attack action has no block window');

  e.alive = false;
  assert.equal(E.enemyTurnPreview(run, e.uid), null, 'dead enemies have no preview');
  assert.equal(E.enemyTurnPreview(run, 'e404'), null, 'unknown enemies have no preview');
  assert.equal(E.enemyTurnPreview({ phase: 'map' }, 'e1'), null, 'no preview outside combat');
});

test('enemy art moves carry the new debuffs', function () {
  const expected = [
    { art: 'riot', move: 'c', name: 'Crush', status: 'frail', value: 1 },
    { art: 'praetorian', move: 'c', name: 'Assault', status: 'vulnerable', value: 1 },
    { art: 'mech', move: 'c', name: 'Quake', status: 'frail', value: 1 },
    { art: 'turret', move: 'c', name: 'Burst', status: 'weak', value: 1 },
    { art: 'trooper', move: 'c', name: 'Double Tap', status: 'weak', value: 1 }
  ];
  for (const spec of expected) {
    const def = Object.values(R.enemies).find(function (enemy) { return enemy.art === spec.art; });
    if (!def) {
      /* The current roster does not use this art. The move branch still exists
       * in enemies.js but cannot be exercised through a live enemy yet. */
      continue;
    }
    const move = def.moves[spec.move];
    assert.ok(move, spec.art + ' is missing move ' + spec.move);
    assert.equal(move.name, spec.name, spec.art + ' move name');
    assert.ok(move.effects.some(function (eff) { return eff.op === 'atk'; }),
      spec.art + '.' + spec.move + ' should still be an attack');
    const debuff = move.effects.find(function (eff) {
      return eff.op === 'debuff' && eff.status === spec.status;
    });
    assert.ok(debuff, spec.art + '.' + spec.move + ' should apply ' + spec.status);
    assert.equal(debuff.value, spec.value);
  }
});

test('blocked enemy steps skip attack damage and Thorns but still apply debuffs', function () {
  function prepare() {
    const run = freshCombat({ classId: 'ghost', enemies: ['helmet_noob'] });
    const e = run.combat.enemies[0];
    e.pattern = ['c'];
    e.moveIndex = 0;
    quietCombat(run);
    run.combat.player.hp = 15;
    run.combat.player.statuses.thorns = 2;
    return { run: run, enemy: e };
  }

  let s = prepare();
  assert.ok(E.beginEnemyTurn(s.run).ok);
  const preview = E.enemyTurnPreview(s.run, s.enemy.uid);
  assert.equal(preview.moveId, 'c');
  assert.equal(preview.name, 'Crush');
  assert.equal(preview.hasAttack, true);
  assert.equal(preview.attackStyle, 'slam');
  assert.equal(preview.blockMs, 1000);
  const spBefore = s.run.combat.player.sp;
  const movesBefore = s.run.combat.movesThisTurn;
  let res = E.enemyTurnStep(s.run, s.enemy.uid, true);
  assert.ok(res.ok);
  assert.equal(s.run.combat.player.hp, 15, 'the blocked attack deals no damage');
  assert.equal(s.run.combat.player.statuses.frail, 1, 'the blocked attack still applies Frail');
  assert.equal(s.enemy.hp, 5, 'the blocked attack does not trigger Thorns');
  assert.equal(s.run.combat.player.sp, spBefore, 'blocking costs no SP');
  assert.equal(s.run.combat.movesThisTurn, movesBefore, 'blocking consumes no moves');
  assert.match(s.run.combat.log.join(' '), /You block Helmet Noob/);
  assert.ok(E.finishEnemyTurn(s.run).ok);
  assert.equal(s.run.combat.turn, 2);

  s = prepare();
  assert.ok(E.beginEnemyTurn(s.run).ok);
  res = E.enemyTurnStep(s.run, s.enemy.uid, false);
  assert.ok(res.ok);
  assert.equal(s.run.combat.player.hp, 12, 'Crush: round(4 * 0.7) = 3 to Ghost');
  assert.equal(s.run.combat.player.statuses.frail, 1);
  assert.equal(s.enemy.hp, 3, 'Thorns deals 2 back on HP damage from the 5 HP Helmet Noob');
  assert.ok(E.finishEnemyTurn(s.run).ok);
  assert.equal(s.run.combat.turn, 2);

  /* endTurn remains atomic and resolves the same step as unblocked. */
  s = prepare();
  E.endTurn(s.run);
  assert.equal(s.run.combat.player.hp, 12);
  assert.equal(s.run.combat.player.statuses.frail, 1);
  assert.equal(s.enemy.hp, 3);
  assert.equal(s.run.combat.turn, 2);
});

test('blocked steps still apply heals and non-attack actions have no block window', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['temple_guardian'] });
  let e = run.combat.enemies[0];
  setEnemyTough(run, 0, 30);
  e.hp = 10;
  e.pattern = ['c'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 15;
  assert.ok(E.beginEnemyTurn(run).ok);
  const drain = E.enemyTurnPreview(run, e.uid);
  assert.equal(drain.moveId, 'c');
  assert.equal(drain.name, 'Drain');
  assert.equal(drain.hasAttack, true);
  assert.equal(drain.attackStyle, 'rush');
  assert.equal(drain.blockMs, 1000);
  let res = E.enemyTurnStep(run, e.uid, true);
  assert.ok(res.ok);
  assert.equal(run.combat.player.hp, 15, 'Drain damage was blocked');
  assert.equal(e.hp, 12, 'Drain still heals 2');
  assert.ok(E.finishEnemyTurn(run).ok);

  const feintRun = freshCombat({ classId: 'ghost', enemies: ['fella'] });
  const feint = feintRun.combat.enemies[0];
  feint.pattern = ['b'];
  feint.moveIndex = 0;
  quietCombat(feintRun);
  assert.ok(E.beginEnemyTurn(feintRun).ok);
  const feintPreview = E.enemyTurnPreview(feintRun, feint.uid);
  assert.equal(feintPreview.moveId, 'b');
  assert.equal(feintPreview.name, 'Feint');
  assert.equal(feintPreview.hasAttack, false, 'Feint has no attack and thus no block window');
  assert.equal(feintPreview.attackStyle, 'instant');
  assert.equal(feintPreview.blockMs, 1000);
  res = E.enemyTurnStep(feintRun, feint.uid, true);
  assert.ok(res.ok);
  assert.equal(feintRun.combat.player.statuses.weak, 1, 'Feint still applies Weak');
  assert.ok(feint.block > 0, 'Feint still grants Block');
  assert.ok(E.finishEnemyTurn(feintRun).ok);

  /* A non-attack buff/block action resolves the same way. */
  const braceRun = freshCombat({ classId: 'ghost', enemies: ['banished_knight'] });
  const brace = braceRun.combat.enemies[0];
  brace.pattern = ['b'];
  brace.moveIndex = 0;
  quietCombat(braceRun);
  assert.ok(E.beginEnemyTurn(braceRun).ok);
  const bracePreview = E.enemyTurnPreview(braceRun, brace.uid);
  assert.equal(bracePreview.moveId, 'b');
  assert.equal(bracePreview.hasAttack, false);
  res = E.enemyTurnStep(braceRun, brace.uid, true);
  assert.ok(res.ok);
  assert.ok(brace.block > 0, 'Brace still grants Block');
  assert.equal(brace.statuses.strength, 1, 'Brace still grants Strength');
  assert.ok(E.finishEnemyTurn(braceRun).ok);
});

test('staged enemy turns match the atomic endTurn outcome', function () {
  function setup() {
    const run = freshCombat({ classId: 'ghost', enemies: ['venom_wizard'] });
    const e = run.combat.enemies[0];
    e.pattern = ['c'];
    e.moveIndex = 0;
    quietCombat(run);
    run.combat.player.hp = 15;
    return run;
  }

  const atomic = setup();
  E.endTurn(atomic);
  const staged = setup();
  assert.ok(E.beginEnemyTurn(staged).ok);
  assert.ok(E.enemyTurnStep(staged, staged.combat.enemies[0].uid, false).ok);
  assert.ok(E.finishEnemyTurn(staged).ok);

  assert.equal(staged.phase, atomic.phase);
  assert.equal(staged.combat.turn, atomic.combat.turn);
  assert.equal(staged.combat.player.hp, atomic.combat.player.hp);
  assert.equal(staged.combat.player.block, atomic.combat.player.block);
  assert.equal(staged.combat.player.sp, atomic.combat.player.sp);
  assert.deepEqual(staged.combat.player.statuses, atomic.combat.player.statuses);
  assert.equal(staged.combat.enemies[0].hp, atomic.combat.enemies[0].hp);
  assert.equal(staged.combat.enemies[0].moveIndex, atomic.combat.enemies[0].moveIndex);
  assert.equal(staged.combat.player.hp, 13, 'Flurry hits twice for round(2 * 0.7) = 1');
});

/* ------------------------------------------------------------------ */
/* Affinities, affinity Strategies and INTEL                           */
/* ------------------------------------------------------------------ */
test('affinity strategy moves appear in Strategies only for their affinity', function () {
  function ids(run) {
    return R.actionsInCategory(run, 'strategies').map(function (action) { return action.id; });
  }

  const none = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  assert.deepEqual(ids(none), [], 'None has no Strategies move by default');
  none.moves = ['focus'];
  assert.deepEqual(ids(none), ['focus']);

  const expectedMove = { fire: 'extra_fire', poison: 'venom', wind: 'dodge' };
  for (const affinityId of ['fire', 'poison', 'wind']) {
    const run = freshCombat({ classId: 'vanguard', affinityId: affinityId, enemies: ['nooblet'] });
    assert.deepEqual(ids(run), [expectedMove[affinityId]], affinityId);
    run.moves = ['focus'];
    assert.deepEqual(ids(run), [expectedMove[affinityId], 'focus'], affinityId + ' with Focus');
    for (const actionId of ['extra_fire', 'venom', 'dodge']) {
      if (actionId === expectedMove[affinityId]) continue;
      assert.ok(!ids(run).includes(actionId), affinityId + ' must not see ' + actionId);
    }
  }

  const cipherFire = freshCombat({ classId: 'cipher', affinityId: 'fire', enemies: ['nooblet'] });
  cipherFire.moves = ['focus'];
  assert.deepEqual(ids(cipherFire), ['defense_down', 'extra_fire', 'focus'],
    'Cipher keeps Defense Down and gains its affinity move');
  const cipherNone = freshCombat({ classId: 'cipher', enemies: ['nooblet'] });
  assert.deepEqual(ids(cipherNone), ['defense_down']);

  for (const classId of R.classIds) {
    for (const affinityId of R.affinityIds) {
      const run = freshCombat({ classId: classId, affinityId: affinityId, enemies: ['nooblet'] });
      const listed = ids(run);
      for (const actionId of ['extra_fire', 'venom', 'dodge']) {
        assert.equal(
          listed.includes(actionId), R.actions[actionId].affinity === affinityId,
          classId + '/' + affinityId + ' Strategies listing for ' + actionId
        );
      }
    }
  }
});

test('affinity moves are rejected for the wrong affinity and class errors are unchanged', function () {
  const none = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  setEnemyTough(none, 0, 50);
  quietCombat(none);
  const wrongAffinity = 'That action is not available with this affinity.';
  for (const actionId of ['extra_fire', 'venom', 'dodge']) {
    const can = E.canUseAction(none, actionId);
    assert.equal(can.ok, false, actionId + ' should be locked to its affinity');
    assert.equal(can.error, wrongAffinity, actionId + ' affinity error');
    const snapshot = JSON.stringify(none);
    const rejected = E.useAction(none, actionId, 'player', {});
    assert.equal(rejected.ok, false, actionId + ' wrong-affinity use');
    assert.equal(rejected.error, wrongAffinity);
    assert.equal(JSON.stringify(none), snapshot, actionId + ' wrong-affinity rejection had side effects');
  }

  const fire = freshCombat({ classId: 'vanguard', affinityId: 'fire', enemies: ['nooblet'] });
  setEnemyTough(fire, 0, 50);
  quietCombat(fire);
  assert.equal(E.canUseAction(fire, 'extra_fire').ok, true);
  assert.equal(E.canUseAction(fire, 'venom').error, wrongAffinity);
  assert.equal(E.canUseAction(fire, 'dodge').error, wrongAffinity);

  /* Class restrictions are checked before affinity restrictions. */
  const wraith = freshCombat({ classId: 'wraith', affinityId: 'fire', enemies: ['nooblet'] });
  assert.equal(
    E.canUseAction(wraith, 'defense_down').error,
    'That action is not available to this class.'
  );
  const cipher = freshCombat({ classId: 'cipher', affinityId: 'fire', enemies: ['nooblet'] });
  setEnemyTough(cipher, 0, 50);
  quietCombat(cipher);
  assert.equal(E.canUseAction(cipher, 'defense_down').ok, true, 'Cipher class move is unaffected');
});

test('any-target affinity moves resolve player and enemy UIDs and expose eligible units', function () {
  const fire = freshCombat({ classId: 'vanguard', affinityId: 'fire', enemies: ['nooblet', 'sharp_nooblet'] });
  const f0 = setEnemyTough(fire, 0, 50);
  const f1 = setEnemyTough(fire, 1, 50);
  quietCombat(fire);

  const fireUnits = E.eligibleUnits(fire, 'extra_fire');
  assert.deepEqual(fireUnits.map(function (u) { return u.uid; }), ['player', f0.uid, f1.uid]);
  assert.equal(fireUnits[0].isPlayer, true);
  assert.equal(fireUnits[0].name, 'You');
  assert.deepEqual(
    E.eligibleUnits(fire, 'dodge').map(function (u) { return u.uid; }),
    ['player', f0.uid, f1.uid]
  );

  let res = E.useAction(fire, 'extra_fire', 'player', {});
  assert.ok(res.ok);
  assert.equal(res.extraFire, 'player');
  assert.equal(fire.combat.player.statuses.extraFire, 1);
  assert.equal(fire.combat.movesThisTurn, 0, 'Extra Fire does not use a move');
  assert.equal(fire.combat.player.sp, 2);

  resetTurn(fire, { sp: 3 });
  res = E.useAction(fire, 'extra_fire', f1.uid, {});
  assert.ok(res.ok);
  assert.equal(res.extraFire, f1.uid);
  assert.equal(f1.statuses.extraFire, 1);
  assert.equal(fire.combat.player.statuses.extraFire, 1, 'the player buff is separate');

  resetTurn(fire, { sp: 3 });
  const snapshot = JSON.stringify(fire);
  for (const bad of [undefined, 'e999', 'player2']) {
    res = E.useAction(fire, 'extra_fire', bad, {});
    assert.equal(res.ok, false, 'bad any-target uid ' + bad);
    assert.equal(res.error, 'Choose a target.');
    assert.equal(JSON.stringify(fire), snapshot, 'bad extra_fire target had side effects');
  }
  f1.alive = false;
  res = E.useAction(fire, 'extra_fire', f1.uid, {});
  assert.equal(res.ok, false, 'dead enemies are not valid any-target units');
  assert.equal(res.error, 'Choose a target.');

  const wind = freshCombat({ classId: 'vanguard', affinityId: 'wind', enemies: ['nooblet', 'sharp_nooblet'] });
  const w0 = setEnemyTough(wind, 0, 50);
  const w1 = setEnemyTough(wind, 1, 50);
  quietCombat(wind);
  res = E.useAction(wind, 'dodge', 'player', {});
  assert.ok(res.ok);
  assert.equal(res.dodge, 'player');
  assert.equal(wind.combat.player.statuses.dodge, 1);
  assert.equal(wind.combat.movesThisTurn, 1, 'Dodge uses a move');
  assert.equal(wind.combat.player.sp, 2);
  resetTurn(wind, { sp: 3 });
  res = E.useAction(wind, 'dodge', w1.uid, {});
  assert.ok(res.ok);
  assert.equal(res.dodge, w1.uid);
  assert.equal(w1.statuses.dodge, 1);
  assert.equal(wind.combat.player.statuses.dodge, 1, 'Dodge on an enemy does not replace the player buff');
  resetTurn(wind, { sp: 3 });
  res = E.useAction(wind, 'dodge', undefined, {});
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Choose a target.');
  res = E.useAction(wind, 'dodge', 'e404', {});
  assert.equal(res.error, 'Choose a target.');
  w1.alive = false;
  res = E.useAction(wind, 'dodge', w1.uid, {});
  assert.equal(res.ok, false, 'dodge cannot target a dead enemy');
  assert.equal(res.error, 'Choose a target.');

  const units = freshCombat({ classId: 'vanguard', enemies: ['nooblet', 'sharp_nooblet'] });
  const u0 = setEnemyTough(units, 0, 50);
  const u1 = setEnemyTough(units, 1, 50);
  assert.deepEqual(E.eligibleUnits(units, 'focus').map(function (u) { return u.uid; }), ['player']);
  assert.deepEqual(E.eligibleUnits(units, 'sword').map(function (u) { return u.uid; }), [u0.uid, u1.uid]);
  u0.alive = false;
  assert.deepEqual(
    E.eligibleUnits(units, 'extra_fire').map(function (u) { return u.uid; }),
    ['player', u1.uid], 'dead enemies are excluded from any-target choices'
  );
  assert.deepEqual(E.eligibleUnits(units, 'sword').map(function (u) { return u.uid; }), [u1.uid]);
  assert.deepEqual(E.eligibleUnits(units, 'venom').map(function (u) { return u.uid; }), [u1.uid]);
  assert.deepEqual(E.eligibleUnits(units, 'not-an-action'), []);
});

test('None affinity applies its +1% INTEL bonus to every reward tier', function () {
  function rewardRun(affinityId, kind) {
    const enemy = kind === 'elite' ? 'blue_noob' : kind === 'boss' ? 'robur' : 'nooblet';
    const run = freshCombat({
      classId: 'ghost', affinityId: affinityId, kind: kind, enemies: [enemy]
    });
    const e = setEnemyTough(run, 0, 1);
    quietCombat(run);
    assert.ok(E.useAction(run, 'ball', e.uid, { bounced: false }).ok);
    assert.equal(run.phase, 'reward');
    return run;
  }

  const base = { combat: 1, elite: 2, boss: 5 };
  const expectedNone = { combat: 1.01, elite: 2.02, boss: 5.05 };
  for (const kind of ['combat', 'elite', 'boss']) {
    for (const affinityId of ['fire', 'poison', 'wind']) {
      const run = rewardRun(affinityId, kind);
      assert.equal(run.rewards.intel, base[kind], affinityId + ' ' + kind + ' INTEL');
      assert.equal(run.intelEarned, base[kind], affinityId + ' ' + kind + ' intelEarned');
    }
    const noneRun = rewardRun('none', kind);
    assert.equal(noneRun.rewards.intel, expectedNone[kind], 'none ' + kind + ' INTEL');
    assert.equal(noneRun.intelEarned, expectedNone[kind], 'none ' + kind + ' intelEarned');
  }

  /* Act-clear INTEL uses the same per-award multiplier. */
  function actClear(affinityId) {
    const run = E.createRun({
      classId: 'ghost', affinityId: affinityId, doctrineId: 'training_wheel', seed: 1, now: 0
    });
    run.act = 0;
    run.maxHp = 100;
    run.hp = 40;
    run.node = { type: 'boss' };
    run.phase = 'reward';
    run.rewards = { kind: 'boss', credits: 0, intel: 0, gears: [], moveId: null, turns: 1 };
    assert.ok(E.claimRewards(run, {}).ok);
    assert.equal(run.phase, 'actClear');
    return run;
  }
  const noneClear = actClear('none');
  assert.deepEqual(noneClear.actClear, { fromAct: 0, healed: 20, intel: 5.05 });
  assert.equal(noneClear.intelEarned, 5.05);
  const fireClear = actClear('fire');
  assert.deepEqual(fireClear.actClear, { fromAct: 0, healed: 20, intel: 5 });
  assert.equal(fireClear.intelEarned, 5);
});

test('None affinity INTEL accumulates fractionally and rounds in summaries and meta', function () {
  function winOne() {
    const run = freshCombat({ classId: 'ghost', affinityId: 'none', enemies: ['nooblet'] });
    const e = setEnemyTough(run, 0, 1);
    quietCombat(run);
    assert.ok(E.useAction(run, 'sword', e.uid, { perfect: true }).ok);
    assert.equal(run.phase, 'reward');
    return run;
  }

  const run = winOne();
  assert.equal(run.intelEarned, 1.01);
  assert.ok(E.claimRewards(run, {}).ok);
  E.startCombat(run, 'combat', ['nooblet']);
  const e = setEnemyTough(run, 0, 1);
  quietCombat(run);
  assert.ok(E.useAction(run, 'sword', e.uid, { perfect: true }).ok);
  assert.equal(run.intelEarned, 2.02, 'INTEL accumulates fractionally across awards');

  const meta = R.defaultMeta();
  const summary = E.abandonRun(run, meta);
  assert.equal(summary.abandoned, true);
  assert.equal(summary.intel, 2.02);
  assert.equal(summary.affinityId, 'none');
  assert.equal(meta.intel, 2.02);
  assert.equal(meta.runs, 1);

  const other = winOne();
  const otherSummary = E.abandonRun(other, meta);
  assert.equal(otherSummary.intel, 1.01);
  assert.equal(meta.intel, 3.03, 'meta INTEL adds each fractional run total');

  const precise = winOne();
  precise.intelEarned = 2.021;
  const meta2 = R.defaultMeta();
  meta2.intel = 2.021;
  const preciseSummary = E.abandonRun(precise, meta2);
  assert.equal(preciseSummary.intel, 2.02, 'the summary rounds to 2 decimals');
  assert.equal(meta2.intel, 4.04, 'meta rounds the added total to 2 decimals');
});

/* ------------------------------------------------------------------ */
/* Elite room composition                                              */
/* ------------------------------------------------------------------ */
test('elite rooms contain either one elite or four normal enemies', function () {
  function enterElite(act, seed) {
    const run = E.createRun({
      classId: 'vanguard', affinityId: 'fire', doctrineId: 'training_wheel', seed: seed, now: 0
    });
    run.act = act;
    run.phase = 'map';
    run.map = {
      act: act,
      stages: Array.from({ length: E.STAGES }, function () { return ['combat', 'combat']; }),
      boss: { type: 'boss' },
      stageIndex: 0,
      path: []
    };
    run.map.stages[0] = ['elite', 'elite'];
    const res = E.enterNode(run, 0);
    assert.ok(res.ok, 'elite entry failed for act ' + act + ' seed ' + seed);
    assert.equal(run.phase, 'combat');
    assert.equal(run.combat.kind, 'elite');
    return run;
  }
  function flatten(pool) {
    return pool.reduce(function (all, group) { return all.concat(group); }, []);
  }
  function normalPool(act) {
    return flatten(R.encounters.normal[act]).filter(function (id) {
      return R.enemies[id] && R.enemies[id].tag === 'normal';
    });
  }
  function elitePool(act) {
    return flatten(R.encounters.elite[act]).filter(function (id) {
      return R.enemies[id] && R.enemies[id].tag === 'elite';
    });
  }

  let soloRooms = 0;
  let waveRooms = 0;
  for (let act = 0; act < E.ACTS; act++) {
    const normals = normalPool(act);
    const elites = elitePool(act);
    for (let seed = 1; seed <= 50; seed++) {
      const run = enterElite(act, seed);
      const defs = run.combat.enemies.map(function (e) { return e.defId; });
      if (defs.length === 1) {
        soloRooms += 1;
        const id = defs[0];
        const def = R.enemies[id];
        assert.ok(def, 'unknown solo elite ' + id);
        assert.equal(def.tag, 'elite', 'act ' + act + ' seed ' + seed + ' solo room elite tag');
        assert.equal(def.act, act, id + ' should come from the current act');
        assert.ok(elites.includes(id), id + ' is not in the act elite pool');
      } else {
        waveRooms += 1;
        assert.equal(defs.length, 4, 'act ' + act + ' seed ' + seed + ' normal wave size ' + defs.length);
        assert.equal(new Set(defs).size, 4, 'elite-room normal waves use four distinct enemies');
        for (const id of defs) {
          const def = R.enemies[id];
          assert.ok(def, 'unknown wave enemy ' + id);
          assert.equal(def.tag, 'normal', id + ' should be tagged normal');
          assert.equal(def.act, act, id + ' should come from the current act');
          assert.ok(normals.includes(id), id + ' is not in the act normal encounter pool');
        }
      }
    }
  }
  assert.ok(soloRooms > 0, 'one-elite rooms appear');
  assert.ok(waveRooms > 0, 'four-normal rooms appear');
});

test('normal and boss rooms use their own unmodified encounters', function () {
  function enterRoom(act, seed, type) {
    const run = E.createRun({
      classId: 'vanguard', affinityId: 'fire', doctrineId: 'training_wheel', seed: seed, now: 0
    });
    run.act = act;
    run.phase = 'map';
    run.map = {
      act: act,
      stages: Array.from({ length: E.STAGES }, function () { return ['combat', 'combat']; }),
      boss: { type: 'boss' },
      stageIndex: type === 'boss' ? E.STAGES : 0,
      path: []
    };
    if (type === 'combat') run.map.stages[0] = ['combat', 'combat'];
    const res = E.enterNode(run, 0);
    assert.ok(res.ok, type + ' entry failed for act ' + act + ' seed ' + seed);
    return run;
  }

  for (let act = 0; act < E.ACTS; act++) {
    for (let seed = 1; seed <= 20; seed++) {
      const run = enterRoom(act, seed, 'combat');
      assert.equal(run.combat.kind, 'combat');
      const defs = run.combat.enemies.map(function (e) { return e.defId; });
      assert.ok(defs.length >= 1 && defs.length <= 3, 'normal room size ' + defs.length);
      assert.ok(R.encounters.normal[act].some(function (group) {
        return group.length === defs.length && group.every(function (id, i) { return id === defs[i]; });
      }), 'normal rooms use an unmodified normal encounter group');
      for (const id of defs) assert.equal(R.enemies[id].tag, 'normal');

      const bossRun = enterRoom(act, seed, 'boss');
      assert.equal(bossRun.combat.kind, 'boss');
      assert.equal(bossRun.combat.enemies.length, 1, 'boss rooms still contain exactly one enemy');
      const bossDef = bossRun.combat.enemies[0].defId;
      assert.equal(R.enemies[bossDef].tag, 'boss');
      assert.ok(R.encounters.boss[act].includes(bossDef));
    }
  }
});

/* ------------------------------------------------------------------ */
/* Extra Fire                                                          */
/* ------------------------------------------------------------------ */
test('Extra Fire on the player burns the next attack target for 3 turns without using a move', function () {
  const run = freshCombat({ classId: 'vanguard', affinityId: 'fire', enemies: ['nooblet'] });
  const e = setEnemyTough(run, 0, 50);
  quietCombat(run);

  let res = E.useAction(run, 'extra_fire', 'player', {});
  assert.ok(res.ok);
  assert.equal(res.extraFire, 'player');
  assert.equal(run.combat.player.statuses.extraFire, 1);
  assert.equal(run.combat.player.sp, 2, 'Extra Fire costs 1 SP');
  assert.equal(run.combat.movesThisTurn, 0, 'Extra Fire does not use a move');
  assert.equal(run.stats.actionsUsed, 1, 'Extra Fire still counts as an action');
  assert.equal(e.hp, 50, 'Extra Fire deals no immediate damage');
  assert.equal(e.statuses.burn, 0, 'Burn waits for the next attack');
  assert.match(run.combat.log.join(' '), /You gain Extra Fire/);

  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(e.hp, 47);
  assert.equal(e.statuses.burn, 3, 'the next attack adds Burn 3');
  assert.equal(run.combat.player.statuses.extraFire, 0, 'one Extra Fire stack is consumed');
  assert.equal(run.combat.movesThisTurn, 1);
  assert.equal(run.combat.player.sp, 2);
  assert.match(run.combat.log.join(' '), /Your Extra Fire burns 1 target for 3 turns/);

  resetTurn(run);
  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(e.statuses.burn, 3, 'later attacks do not add Burn after the buff is spent');
});

test('Extra Fire on an enemy burns the player on its next attack and is consumed once', function () {
  const run = freshCombat({ classId: 'ghost', affinityId: 'fire', enemies: ['helmet_noob'] });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 15;

  const res = E.useAction(run, 'extra_fire', e.uid, {});
  assert.ok(res.ok);
  assert.equal(e.statuses.extraFire, 1);
  assert.equal(run.combat.player.statuses.burn, 0, 'the player is not burned until the attack');
  E.endTurn(run);

  assert.equal(e.statuses.extraFire, 0, 'the enemy attack consumes the stack');
  assert.equal(run.combat.player.statuses.burn, 3, 'the player is burned for 3 turns');
  assert.equal(run.combat.player.hp, 13, 'the attack still deals its normal 2 damage');
});

test('Extra Fire on an enemy is not consumed by non-attack enemy moves', function () {
  const cases = [
    { enemy: 'helmet_noob', pattern: 'b', label: 'Brace guard' },
    { enemy: 'hungry_wolf', pattern: 'b', label: 'Howl buff' },
    { enemy: 'fella', pattern: 'b', label: 'Feint debuff' }
  ];
  for (const spec of cases) {
    const run = freshCombat({ classId: 'ghost', affinityId: 'fire', enemies: [spec.enemy] });
    const e = setEnemyTough(run, 0, 50);
    e.pattern = [spec.pattern];
    e.moveIndex = 0;
    quietCombat(run);
    run.combat.player.hp = 15;
    assert.ok(E.useAction(run, 'extra_fire', e.uid, {}).ok);
    E.endTurn(run);
    assert.equal(e.statuses.extraFire, 1, spec.label + ' must not consume Extra Fire');
    assert.equal(run.combat.player.statuses.burn, 0, spec.label + ' must not burn the player');
    assert.equal(run.combat.player.hp, 15, spec.label + ' is not an attack');
  }

  /* The roster currently has no heal-only enemy move (Drain also attacks), so
   * install a temporary synthetic enemy to exercise the heal branch. */
  const healerId = '__test_healer__';
  const original = R.enemies[healerId];
  R.enemies[healerId] = {
    id: healerId, name: 'Test Healer', act: 0, tag: 'normal', hp: [10, 10],
    glyph: '+', color: '#ffffff', art: 'trooper', sourceLabel: 'test harness',
    moves: { a: { name: 'Mend', effects: [{ op: 'heal', value: 2 }] } }, pattern: ['a']
  };
  try {
    const run = freshCombat({ classId: 'ghost', affinityId: 'fire', enemies: [healerId] });
    const e = setEnemyTough(run, 0, 50);
    e.hp = 10;
    e.pattern = ['a'];
    e.moveIndex = 0;
    quietCombat(run);
    run.combat.player.hp = 15;
    assert.ok(E.useAction(run, 'extra_fire', e.uid, {}).ok);
    E.endTurn(run);
    assert.equal(e.hp, 12, 'the synthetic heal resolves');
    assert.equal(e.statuses.extraFire, 1, 'heal must not consume Extra Fire');
    assert.equal(run.combat.player.statuses.burn, 0, 'heal must not burn the player');
  } finally {
    if (original === undefined) delete R.enemies[healerId];
    else R.enemies[healerId] = original;
  }
});

test('Extra Fire is not consumed by non-attack player moves', function () {
  function withExtraFire(affinityId, classId) {
    const run = freshCombat({
      classId: classId || 'vanguard', affinityId: affinityId, enemies: ['helmet_noob']
    });
    const e = setEnemyTough(run, 0, 50);
    quietCombat(run);
    run.moves = R.moveCardIds.slice();
    run.combat.player.statuses.extraFire = 1;
    return { run: run, enemy: e };
  }

  /* Focus ends the turn but does not trigger the attack buff. */
  let setup = withExtraFire('fire');
  assert.ok(E.useAction(setup.run, 'focus', null, {}).ok);
  assert.equal(setup.run.combat.player.statuses.extraFire, 1);

  /* Fireball applies Burn but is not an attack. */
  setup = withExtraFire('fire');
  assert.ok(E.useAction(setup.run, 'fireball', setup.enemy.uid, {}).ok);
  assert.equal(setup.run.combat.player.statuses.extraFire, 1);
  assert.equal(setup.enemy.statuses.burn, 2, 'Fireball still applies its own Burn 2');
  assert.notEqual(setup.enemy.statuses.burn, 5, 'Extra Fire did not add Burn 3 to Fireball');

  /* Extra Fire itself only stacks the buff. */
  setup = withExtraFire('fire');
  assert.ok(E.useAction(setup.run, 'extra_fire', 'player', {}).ok);
  assert.equal(setup.run.combat.player.statuses.extraFire, 2);
  assert.equal(setup.enemy.statuses.burn, 0);

  /* Venom and Dodge are not attacks either. */
  setup = withExtraFire('poison');
  setup.run.affinityId = 'poison';
  assert.ok(E.useAction(setup.run, 'venom', null, {}).ok);
  assert.equal(setup.run.combat.player.statuses.extraFire, 1);
  assert.equal(setup.enemy.statuses.poison, 2);

  setup = withExtraFire('wind');
  setup.run.affinityId = 'wind';
  assert.ok(E.useAction(setup.run, 'dodge', 'player', {}).ok);
  assert.equal(setup.run.combat.player.statuses.extraFire, 1);
  assert.equal(setup.run.combat.player.statuses.dodge, 1);
});

test('Extra Fire is not consumed by a missed attack', function () {
  const run = freshCombat({ classId: 'vanguard', affinityId: 'fire', enemies: ['nooblet'] });
  const e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  run.moves = R.moveCardIds.slice();
  assert.ok(E.useAction(run, 'extra_fire', 'player', {}).ok);
  let res = E.useAction(run, 'rocket_boots', e.uid, { perfect: false });
  assert.ok(res.ok);
  assert.equal(res.hits, 0);
  assert.equal(run.combat.player.statuses.extraFire, 1, 'a miss does not consume Extra Fire');
  assert.equal(e.statuses.burn, 0);
  resetTurn(run);
  res = E.useAction(run, 'sword_toss', e.uid, { perfect: false });
  assert.ok(res.ok);
  assert.equal(res.hits, 0);
  assert.equal(run.combat.player.statuses.extraFire, 1);
  assert.equal(e.statuses.burn, 0);
});

test('a multi-hit attack consumes one Extra Fire stack and burns its target once', function () {
  let run = freshCombat({ classId: 'vanguard', affinityId: 'fire', enemies: ['nooblet'] });
  let e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  assert.ok(E.useAction(run, 'extra_fire', 'player', {}).ok);
  let res = E.useAction(run, 'ball', e.uid, { bounced: true });
  assert.ok(res.ok);
  assert.equal(res.hits, 2);
  assert.equal(e.statuses.burn, 3, 'both Ball hits burn the target once, not twice');
  assert.equal(run.combat.player.statuses.extraFire, 0);

  run = freshCombat({ classId: 'vanguard', affinityId: 'fire', enemies: ['nooblet'] });
  e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  assert.ok(E.useAction(run, 'extra_fire', 'player', {}).ok);
  res = E.useBallFirstHit(run, e.uid, { bounced: true });
  assert.ok(res.ok);
  assert.equal(e.statuses.burn, 3, 'the staged first hit triggers Extra Fire');
  assert.equal(run.combat.player.statuses.extraFire, 0);
  res = E.useBallBounce(run, e.uid);
  assert.ok(res.ok);
  assert.equal(e.statuses.burn, 3, 'the bounce follow-up does not trigger it again');
});

test('a killing attack consumes Extra Fire but does not burn the dead target', function () {
  const run = freshCombat({ classId: 'vanguard', affinityId: 'fire', enemies: ['nooblet', 'sharp_nooblet'] });
  const e = setEnemyTough(run, 0, 1);
  setEnemyTough(run, 1, 50);
  quietCombat(run);
  assert.ok(E.useAction(run, 'extra_fire', 'player', {}).ok);
  const res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(e.alive, false);
  assert.equal(e.hp, 0);
  assert.equal(e.statuses.burn, 0, 'dead targets are not burned');
  assert.equal(run.combat.player.statuses.extraFire, 0, 'the attempted attack consumes the stack');
  assert.match(run.combat.log.join(' '), /Extra Fire is spent/);
});

test('Extra Fire triggers for every damaging attack action', function () {
  const cases = [
    { actionId: 'ball', out: { bounced: true }, burn: [3, 0] },
    { actionId: 'sword', out: { perfect: true }, burn: [3, 0] },
    { actionId: 'power_stab', out: { perfect: true }, burn: [3, 0] },
    { actionId: 'infect', out: { perfect: true }, burn: [3, 0] },
    { actionId: 'other', out: { percent: 100 }, burn: [3, 0] },
    { actionId: 'rocket_boots', out: { perfect: true }, burn: [5, 0], note: '3 Extra Fire + 2 Rocket Boots Burn' },
    { actionId: 'linebounce', out: {}, burn: [3, 3] },
    { actionId: 'launcher', classId: 'wraith', out: {}, burn: [3, 3] },
    { actionId: 'sword_toss', out: { perfect: true }, burn: [3, 0] }
  ];
  for (const spec of cases) {
    const run = freshCombat({
      classId: spec.classId || 'vanguard', affinityId: 'fire', enemies: ['nooblet', 'sharp_nooblet']
    });
    const e0 = setEnemyTough(run, 0, 50);
    const e1 = setEnemyTough(run, 1, 50);
    quietCombat(run);
    run.moves = R.moveCardIds.slice();
    assert.ok(E.useAction(run, 'extra_fire', 'player', {}).ok, spec.actionId + ' setup');
    const res = E.useAction(run, spec.actionId, e0.uid, spec.out);
    assert.ok(res.ok, spec.actionId + ' failed: ' + JSON.stringify(res));
    assert.equal(run.combat.player.statuses.extraFire, 0, spec.actionId + ' consumes Extra Fire');
    assert.equal(e0.statuses.burn, spec.burn[0], spec.actionId + ' target Burn' + (spec.note ? ' (' + spec.note + ')' : ''));
    assert.equal(e1.statuses.burn, spec.burn[1], spec.actionId + ' second target Burn');
    assert.equal(
      run.combat.player.sp, 2 - R.actions[spec.actionId].spCost,
      spec.actionId + ' keeps its own SP cost after Extra Fire'
    );
  }
});

test('enemy Extra Fire triggers on attacks even when the attack is blocked or dodged', function () {
  /* Blocked staged step: the attack is skipped but the move still has an atk effect. */
  let run = freshCombat({ classId: 'ghost', affinityId: 'fire', enemies: ['helmet_noob'] });
  let e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 15;
  assert.ok(E.useAction(run, 'extra_fire', e.uid, {}).ok);
  assert.ok(E.beginEnemyTurn(run).ok);
  let res = E.enemyTurnStep(run, e.uid, true);
  assert.ok(res.ok);
  assert.equal(run.combat.player.hp, 15, 'the blocked attack deals no damage');
  assert.equal(run.combat.player.statuses.burn, 3, 'Extra Fire still burns through a block');
  assert.equal(e.statuses.extraFire, 0);
  assert.match(run.combat.log.join(' '), /You block Helmet Noob/);
  assert.ok(E.finishEnemyTurn(run).ok);

  /* Dodged attack: no HP damage, but the enemy Extra Fire Burn still lands. */
  run = freshCombat({ classId: 'ghost', affinityId: 'fire', enemies: ['helmet_noob'] });
  e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 15;
  run.combat.player.statuses.dodge = 1;
  assert.ok(E.useAction(run, 'extra_fire', e.uid, {}).ok);
  const fx = [];
  E.endTurn(run, fx);
  assert.equal(run.combat.player.hp, 15, 'Dodge prevents the attack damage');
  assert.equal(run.combat.player.statuses.burn, 3, 'Dodge does not prevent Extra Fire Burn');
  assert.equal(e.statuses.extraFire, 0);
  assert.equal(run.combat.player.statuses.dodge, 0, 'Dodge expires at the end of the phase');
  assert.ok(fx.some(function (ev) { return ev.dodged === true && ev.hpLoss === 0; }));
  assert.match(run.combat.log.join(' '), /You dodge Helmet Noob/);
});

test('Extra Fire can be used at the move cap while other affinity moves cannot', function () {
  const fire = freshCombat({ classId: 'vanguard', affinityId: 'fire', enemies: ['nooblet'] });
  setEnemyTough(fire, 0, 50);
  quietCombat(fire, { moves: 2, sp: 3 });
  assert.equal(E.canUseAction(fire, 'extra_fire').ok, true);
  let res = E.useAction(fire, 'extra_fire', 'player', {});
  assert.ok(res.ok);
  assert.equal(fire.combat.movesThisTurn, 2, 'Extra Fire leaves both used moves in place');
  assert.equal(fire.combat.player.sp, 2);
  assert.equal(fire.stats.actionsUsed, 1);
  assert.equal(E.canUseAction(fire, 'sword').ok, false);
  assert.equal(E.canUseAction(fire, 'sword').error, 'You already used both moves this turn.');

  for (const spec of [
    { affinityId: 'poison', actionId: 'venom', targetUid: null },
    { affinityId: 'wind', actionId: 'dodge', targetUid: 'player' }
  ]) {
    const run = freshCombat({ classId: 'vanguard', affinityId: spec.affinityId, enemies: ['nooblet'] });
    setEnemyTough(run, 0, 50);
    quietCombat(run, { moves: 2, sp: 3 });
    const can = E.canUseAction(run, spec.actionId);
    assert.equal(can.ok, false, spec.actionId + ' respects the move cap');
    assert.equal(can.error, 'You already used both moves this turn.');
    const snapshot = JSON.stringify(run);
    res = E.useAction(run, spec.actionId, spec.targetUid, {});
    assert.equal(res.ok, false);
    assert.equal(res.error, 'You already used both moves this turn.');
    assert.equal(JSON.stringify(run), snapshot, spec.actionId + ' rejected at cap had side effects');
  }
});

/* ------------------------------------------------------------------ */
/* Venom and Poison                                                    */
/* ------------------------------------------------------------------ */
test('Venom poisons every living enemy for 2 turns, costs 1 SP and uses a move', function () {
  const run = freshCombat({
    classId: 'vanguard', affinityId: 'poison', enemies: ['nooblet', 'sharp_nooblet', 'cultist_noob']
  });
  const e0 = setEnemyTough(run, 0, 50);
  const e1 = setEnemyTough(run, 1, 50);
  const e2 = setEnemyTough(run, 2, 50);
  e2.alive = false;
  quietCombat(run);

  const res = E.useAction(run, 'venom', null, {});
  assert.ok(res.ok);
  assert.equal(res.damage, 0, 'Venom has no direct damage');
  assert.equal(res.hits, 0);
  assert.equal(res.poisoned, 2, 'only living enemies are poisoned');
  assert.equal(e0.statuses.poison, 2);
  assert.equal(e1.statuses.poison, 2);
  assert.equal(e2.statuses.poison, 0, 'dead enemies are untouched');
  assert.equal(e0.hp, 50);
  assert.equal(e1.hp, 50);
  assert.equal(e2.hp, 50);
  assert.equal(run.combat.player.sp, 2, 'Venom costs 1 SP');
  assert.equal(run.combat.movesThisTurn, 1, 'Venom uses a move');
  assert.equal(run.stats.actionsUsed, 1);
  assert.match(run.combat.log.join(' '), /Venom poisons 2 enemies for 2 turns/);
});

test('Poison bypasses boss Defense and Block', function () {
  const run = freshCombatAtAct(1, {
    classId: 'ghost', affinityId: 'poison', enemies: ['cruel_king']
  });
  const e = setEnemyTough(run, 0, 50);
  e.pattern = ['b']; /* Barrier: non-attack Block + Strength, so the Poison tick is isolated. */
  e.moveIndex = 0;
  e.block = 7;
  quietCombat(run);
  assert.equal(e.defense, 1, 'Act II bosses have Defense 1');

  const res = E.useAction(run, 'venom', null, {});
  assert.ok(res.ok);
  assert.equal(e.statuses.poison, 2);
  assert.equal(e.block, 7, 'Venom itself does not consume Block');
  E.endTurn(run);

  assert.equal(e.hp, 49, 'Poison deals 1 despite Defense 1 and the Block it had');
  assert.equal(e.statuses.poison, 1);
  assert.equal(e.defense, 1);
  assert.ok(e.block > 0, 'the boss still gains Block from Barrier, but Poison bypassed it');
});

/* ------------------------------------------------------------------ */
/* Dodge                                                               */
/* ------------------------------------------------------------------ */
test('Dodge on the player blocks enemy damage and expires after one enemy phase', function () {
  const run = freshCombat({ classId: 'ghost', affinityId: 'wind', enemies: ['helmet_noob'] });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 15;

  let res = E.useAction(run, 'dodge', 'player', {});
  assert.ok(res.ok);
  assert.equal(res.dodge, 'player');
  assert.equal(run.combat.player.statuses.dodge, 1);
  assert.equal(run.combat.player.sp, 2, 'Dodge costs 1 SP');
  assert.equal(run.combat.movesThisTurn, 1, 'Dodge uses a move');
  assert.equal(run.stats.actionsUsed, 1);
  assert.match(run.combat.log.join(' '), /You gain Dodge 1 until the end of the enemy phase/);

  const fx = [];
  E.endTurn(run, fx);
  assert.equal(run.combat.player.hp, 15, 'the enemy attack deals no HP damage');
  assert.equal(run.combat.player.statuses.dodge, 0, 'Dodge is cleared before the next player turn');
  assert.equal(run.combat.turn, 2);
  assert.equal(fx.length, 1);
  assert.equal(fx[0].attackerKind, 'enemy');
  assert.equal(fx[0].dodged, true, 'the attack FX reports the dodge');
  assert.equal(fx[0].hpLoss, 0);
  assert.equal(fx[0].incoming, 2);
  assert.equal(fx[0].blocked, 0);
  assert.match(run.combat.log.join(' '), /You dodge Helmet Noob/);

  E.endTurn(run);
  assert.equal(run.combat.player.hp, 13, 'the next attack lands after Dodge expires');
  assert.equal(run.combat.turn, 3);
});

test('Dodge on an enemy blocks player damage and expires after its enemy phase', function () {
  const run = freshCombat({ classId: 'ghost', affinityId: 'wind', enemies: ['nooblet'] });
  const e = setEnemyTough(run, 0, 50);
  e.pattern = ['b']; /* Guard: no attack, so Dodge expiry is isolated from enemy damage. */
  e.moveIndex = 0;
  quietCombat(run);

  let res = E.useAction(run, 'dodge', e.uid, {});
  assert.ok(res.ok);
  assert.equal(res.dodge, e.uid);
  assert.equal(e.statuses.dodge, 1);
  assert.equal(run.combat.player.sp, 2);
  assert.equal(run.combat.movesThisTurn, 1);

  resetTurn(run, { sp: 3 });
  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 0, 'attacking a dodged enemy deals no HP damage');
  assert.equal(res.hits, 1, 'the attack still connects for hit accounting');
  assert.equal(e.hp, 50);
  assert.equal(e.statuses.dodge, 1);

  E.endTurn(run);
  assert.equal(e.statuses.dodge, 0, 'enemy Dodge expires after the enemy phase');
  assert.equal(run.combat.turn, 2);
  assert.equal(e.hp, 50);

  e.block = 0;
  resetTurn(run, { sp: 3 });
  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 3, 'the next attack lands after Dodge expires');
  assert.equal(e.hp, 47);
});

test('finishEnemyTurn clears Dodge on the player and every enemy', function () {
  const run = freshCombat({ classId: 'ghost', affinityId: 'wind', enemies: ['nooblet', 'sharp_nooblet'] });
  const e0 = setEnemyTough(run, 0, 50);
  const e1 = setEnemyTough(run, 1, 50);
  quietCombat(run);
  run.combat.player.statuses.dodge = 1;
  e0.statuses.dodge = 1;
  e1.statuses.dodge = 1;
  assert.ok(E.finishEnemyTurn(run).ok);
  assert.equal(run.combat.player.statuses.dodge, 0);
  assert.equal(e0.statuses.dodge, 0);
  assert.equal(e1.statuses.dodge, 0);
  assert.equal(run.combat.turn, 2);
});

test('Dodge blocks DOT ticks and Thorns while active', function () {
  /* Player Burn ticks at the start of the enemy phase while Dodge is still up. */
  let run = freshCombat({ classId: 'ghost', affinityId: 'wind', enemies: ['helmet_noob'] });
  let e = run.combat.enemies[0];
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  const p = run.combat.player;
  p.hp = 15;
  p.statuses.dodge = 1;
  p.statuses.burn = 2;
  E.endTurn(run);
  assert.equal(p.hp, 15, 'player Burn is blocked by Dodge');
  assert.equal(p.statuses.burn, 1);
  assert.equal(p.statuses.dodge, 0);

  /* Enemy Toxin, Poison and Burn ticks are all blocked while it has Dodge. */
  run = freshCombat({ classId: 'ghost', affinityId: 'wind', enemies: ['helmet_noob'] });
  e = setEnemyTough(run, 0, 50);
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  e.statuses.dodge = 1;
  e.statuses.toxin = 2;
  e.statuses.poison = 2;
  e.statuses.burn = 2;
  E.endTurn(run);
  assert.equal(e.hp, 50, 'all DOT ticks are blocked by enemy Dodge');
  assert.equal(e.statuses.toxin, 1);
  assert.equal(e.statuses.poison, 1);
  assert.equal(e.statuses.burn, 1);
  assert.equal(e.statuses.dodge, 0);

  /* Thorns damage is blocked while the attacker has Dodge. */
  run = freshCombat({ classId: 'ghost', affinityId: 'wind', enemies: ['helmet_noob'] });
  e = setEnemyTough(run, 0, 50);
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 15;
  run.combat.player.statuses.thorns = 2;
  e.statuses.dodge = 1;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 13, 'the enemy attack still lands on the player');
  assert.equal(e.hp, 50, 'Thorns damage is blocked by enemy Dodge');
  assert.equal(e.statuses.dodge, 0);
});

test('Dodge only blocks HP damage, not enemy debuffs', function () {
  const run = freshCombat({ classId: 'ghost', affinityId: 'wind', enemies: ['helmet_noob'] });
  const e = run.combat.enemies[0];
  e.pattern = ['c']; /* Crush applies Frail alongside its attack. */
  e.moveIndex = 0;
  quietCombat(run);
  const p = run.combat.player;
  p.hp = 15;
  p.statuses.dodge = 1;
  E.endTurn(run);
  assert.equal(p.hp, 15, 'Crush damage is dodged');
  assert.equal(p.statuses.frail, 1, 'Crush still applies Frail through Dodge');
  assert.equal(p.statuses.dodge, 0);
});

/* ------------------------------------------------------------------ */
/* Exhaustive execution coverage                                       */
/* ------------------------------------------------------------------ */
test('every action executes for allowed classes and is rejected for others', function () {
  const cases = [
    { action: 'ball', outcome: { bounced: false }, hits: 1 },
    { action: 'ball', outcome: { bounced: true }, hits: 2 },
    { action: 'sword', outcome: { perfect: false }, hits: 1, damage: 2 },
    { action: 'sword', outcome: { perfect: true }, hits: 1, damage: 3 },
    { action: 'other', outcome: { percent: 0 }, hits: 1, damage: 1 },
    { action: 'other', outcome: { percent: 25 }, hits: 1, damage: 2 },
    { action: 'other', outcome: { percent: 75 }, hits: 1, damage: 3 },
    { action: 'other', outcome: { percent: 100 }, hits: 1, damage: 4 },
    { action: 'launcher', outcome: {}, hits: 2, damage: 3 },
    { action: 'defense_down', outcome: {}, hits: 0, damage: 0, marks: true },
    { action: 'linebounce', outcome: {}, hits: 2, damage: 4 },
    { action: 'power_stab', outcome: { perfect: false }, hits: 1, damage: 2 },
    { action: 'power_stab', outcome: { perfect: true }, hits: 1, damage: 3 },
    { action: 'rocket_boots', outcome: { perfect: false }, hits: 0, damage: 0 },
    { action: 'rocket_boots', outcome: { perfect: true }, hits: 1, damage: 1, burns: true },
    { action: 'sword_toss', outcome: { perfect: false }, hits: 0, damage: 0 },
    { action: 'sword_toss', outcome: { perfect: true }, hits: 1, damage: 2 },
    { action: 'fireball', outcome: {}, hits: 0, damage: 0, burns: true, burnsTargetOnly: true },
    { action: 'focus', outcome: {}, hits: 0, damage: 0, moves: E.MAX_MOVES, endedTurn: true },
    { action: 'infect', outcome: { perfect: false }, hits: 1, damage: 1, noPoison: true },
    { action: 'infect', outcome: { perfect: true }, hits: 1, damage: 2, poisons: true },
    {
      action: 'extra_fire', outcome: {}, hits: 0, damage: 0, affinity: 'fire',
      moves: 0, targetUid: 'player', extraFiresPlayer: true
    },
    { action: 'venom', outcome: {}, hits: 0, damage: 0, affinity: 'poison', poisonsAll: true },
    {
      action: 'dodge', outcome: {}, hits: 0, damage: 0, affinity: 'wind',
      targetUid: 'player', dodgesPlayer: true
    }
  ];
  for (const classId of R.classIds) {
    for (const spec of cases) {
      const label = classId + '/' + spec.action + '/' + JSON.stringify(spec.outcome);
      const action = R.actions[spec.action];
      const allowed = !action.classes || action.classes.includes(classId);
      const run = freshCombat({
        classId: classId, affinityId: spec.affinity || 'none', enemies: ['nooblet', 'sharp_nooblet']
      });
      run.moves = R.moveCardIds.slice();
      const target = setEnemyTough(run, 0, 9999);
      const other = setEnemyTough(run, 1, 9999);
      const targetUid = spec.targetUid || target.uid;
      quietCombat(run);

      if (!allowed) {
        const snapshot = JSON.stringify(run);
        const can = E.canUseAction(run, spec.action);
        assert.equal(can.ok, false, label + ' should be class-restricted');
        assert.equal(can.error, 'That action is not available to this class.', label);
        const rejected = E.useAction(run, spec.action, targetUid, spec.outcome);
        assert.equal(rejected.ok, false, label + ' useAction should fail');
        assert.equal(rejected.error, 'That action is not available to this class.', label);
        assert.equal(JSON.stringify(run), snapshot, label + ' rejection had side effects');
        continue;
      }

      const can = E.canUseAction(run, spec.action);
      assert.equal(can.ok, true, label + ' cannot be used: ' + JSON.stringify(can));
      const res = E.useAction(run, spec.action, targetUid, spec.outcome);
      assert.ok(res.ok, label + ' failed: ' + JSON.stringify(res));
      assert.equal(res.hits, spec.hits, label + ' hits');
      if (spec.damage != null) assert.equal(res.damage, spec.damage, label + ' damage');
      assert.equal(run.combat.player.sp, 3 - action.spCost, label + ' SP');
      assert.equal(run.stats.actionsUsed, 1, label + ' actionsUsed');
      assert.equal(run.combat.movesThisTurn, spec.moves != null ? spec.moves : 1, label + ' movesThisTurn');
      if (spec.endedTurn) assert.equal(res.endedTurn, true, label + ' endedTurn');
      assert.equal(run.phase, 'combat', label + ' phase');
      if (spec.action === 'linebounce' || spec.action === 'defense_down') {
        if (spec.action === 'linebounce') {
          assert.ok(target.hp < 9999, label + ' should damage the first target');
          assert.ok(other.hp < 9999, label + ' should damage every target');
        }
      } else if (spec.hits > 0) {
        assert.ok(target.hp < 9999, label + ' should damage the target');
      } else {
        assert.equal(target.hp, 9999, label + ' should not damage the target');
      }
      if (spec.marks) {
        assert.equal(target.statuses.defenseDown, 2, label + ' target Defense Down');
        assert.equal(other.statuses.defenseDown, 2, label + ' other Defense Down');
      }
      if (spec.burns) assert.equal(target.statuses.burn, 2, label + ' Burn');
      if (spec.burnsTargetOnly) assert.equal(other.statuses.burn, 0, label + ' only the target burns');
      if (spec.poisons) assert.equal(target.statuses.poison, 2, label + ' Poison');
      if (spec.noPoison) assert.equal(target.statuses.poison, 0, label + ' no Poison on a miss');
      if (spec.poisonsAll) {
        assert.equal(target.statuses.poison, 2, label + ' first target Poison');
        assert.equal(other.statuses.poison, 2, label + ' second target Poison');
      }
      if (spec.extraFiresPlayer) {
        assert.equal(run.combat.player.statuses.extraFire, 1, label + ' Extra Fire on the player');
        assert.equal(target.statuses.extraFire, 0, label + ' Extra Fire did not hit the enemy');
      }
      if (spec.dodgesPlayer) {
        assert.equal(run.combat.player.statuses.dodge, 1, label + ' Dodge on the player');
        assert.equal(target.statuses.dodge, 0, label + ' Dodge did not hit the enemy');
      }
    }
  }
});

test('every enemy move executes without throwing', function () {
  for (const [enemyId, def] of Object.entries(R.enemies)) {
    for (const moveId of Object.keys(def.moves)) {
      const run = freshCombat({ classId: 'ghost', enemies: [enemyId] });
      const e = setEnemyTough(run, 0, 500);
      quietCombat(run);
      run.combat.player.hp = 9999;
      e.pattern = [moveId];
      e.moveIndex = 0;
      try {
        E.endTurn(run);
      } catch (err) {
        throw new Error(enemyId + '.' + moveId + ' threw: ' + (err && err.message ? err.message : err));
      }
      assert.equal(run.phase, 'combat', enemyId + '.' + moveId + ' ended combat unexpectedly');
    }
  }
});

/* ------------------------------------------------------------------ */
runAll();
