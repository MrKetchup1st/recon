'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { R, E, freshCombat, quietCombat, setEnemyTough } = require('./load');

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

/* Build a run and jump straight to a node type without using cards. */
function prepareRun(seed, type, opts) {
  opts = opts || {};
  const run = E.createRun({
    classId: opts.classId || 'vanguard',
    weaponId: opts.weaponId || 'knife',
    doctrineId: opts.doctrineId || 'phantom',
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
    weaponId: opts.weaponId || 'knife',
    doctrineId: opts.doctrineId || 'phantom',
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
/* Data integrity and cardless shape                                   */
/* ------------------------------------------------------------------ */
test('action definitions and categories are cardless', function () {
  assert.deepEqual(Object.keys(R.actions).sort(), ['ball', 'defense_down', 'launcher', 'other', 'sword']);
  const expectedClasses = {
    ball: ['vanguard', 'ghost', 'cipher'],
    launcher: ['wraith'],
    defense_down: ['cipher']
  };
  for (const [id, action] of Object.entries(R.actions)) {
    assert.equal(action.id, id);
    assert.equal(action.cost, 1);
    assert.equal(action.target, id === 'defense_down' ? 'all' : 'enemy');
    assert.ok(action.name && action.label && action.desc && action.tone);
    if (expectedClasses[id]) {
      assert.deepEqual(action.classes, expectedClasses[id], id + ' class restrictions');
      for (const classId of action.classes) {
        assert.ok(R.classIds.includes(classId), id + ' names an unknown class: ' + classId);
      }
    } else {
      assert.equal(action.classes, undefined, id + ' should be available to every class');
    }
  }
  assert.equal(R.actions.defense_down.statusTurns, 2);

  assert.deepEqual(R.actionCategories.map(function (c) { return c.id; }), ['ball', 'sword', 'other', 'strategies']);
  assert.deepEqual(Object.keys(R.actionCategoriesById).sort(), ['ball', 'other', 'strategies', 'sword']);
  for (const category of R.actionCategories) {
    assert.equal(R.actionCategoriesById[category.id], category);
    if (category.id === 'strategies') {
      assert.equal(category.actionId, null);
      assert.equal(category.empty, true);
    } else {
      assert.ok(R.actions[category.actionId], 'category action missing: ' + category.id);
      assert.equal(R.actions[category.actionId].category, category.id);
    }
  }
  assert.equal(R.actions.strategies, undefined);
  assert.equal(typeof R.actionCategoriesFor, 'function');
});

test('class action palettes and restrictions follow the reworked classes', function () {
  const base = R.actionCategories.map(function (c) {
    return { id: c.id, label: c.label, actionId: c.actionId, empty: !!c.empty, tone: c.tone };
  });

  for (const classId of ['vanguard', 'ghost']) {
    const cats = R.actionCategoriesFor(classId);
    assert.deepEqual(cats.map(function (c) { return c.id; }), ['ball', 'sword', 'other', 'strategies']);
    assert.deepEqual(cats.map(function (c) { return c.actionId; }), ['ball', 'sword', 'other', null]);
    assert.deepEqual(cats.map(function (c) { return c.label; }), ['Ball', 'Sword', 'Other', 'Strategies']);
    assert.equal(cats[3].empty, true);
    for (let i = 0; i < cats.length; i++) {
      assert.notEqual(cats[i], R.actionCategories[i], classId + ' palette should contain copies');
    }
  }

  let cats = R.actionCategoriesFor('cipher');
  assert.deepEqual(cats.map(function (c) { return c.id; }), ['ball', 'sword', 'other', 'strategies']);
  assert.deepEqual(cats.map(function (c) { return c.actionId; }), ['ball', 'sword', 'other', 'defense_down']);
  assert.equal(cats[3].label, 'Strategies');
  assert.equal(cats[3].tone, 'cyan');
  assert.equal(cats[3].empty, undefined);
  assert.equal(R.actions[cats[3].actionId].category, cats[3].id);

  cats = R.actionCategoriesFor('wraith');
  assert.deepEqual(cats.map(function (c) { return c.id; }), ['ball', 'sword', 'other', 'strategies']);
  assert.deepEqual(cats.map(function (c) { return c.actionId; }), ['launcher', 'sword', 'other', null]);
  assert.equal(cats[0].label, 'Launcher');
  assert.equal(cats[0].tone, 'purple');
  assert.equal(cats[3].empty, true);
  assert.equal(R.actions[cats[0].actionId].category, cats[0].id);

  assert.deepEqual(R.actionCategories.map(function (c) {
    return { id: c.id, label: c.label, actionId: c.actionId, empty: !!c.empty, tone: c.tone };
  }), base, 'the base categories must not be mutated');
  assert.equal(R.actionCategoriesById.ball.actionId, 'ball');
  assert.equal(R.actionCategoriesById.strategies.actionId, null);
  assert.equal(R.actionCategoriesById.strategies.empty, true);

  for (const classId of R.classIds) {
    for (const actionId of Object.keys(R.actions)) {
      const action = R.actions[actionId];
      const allowed = !action.classes || action.classes.includes(classId);
      const run = freshCombat({ classId: classId, enemies: ['nooblet'] });
      quietCombat(run);
      run.combat.player.nrg = 3;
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

  for (const cls of Object.values(R.classes)) {
    for (const key of ['deck', 'cards', 'card', 'signature']) assert.ok(!(key in cls), 'class still has ' + key);
  }
  for (const weapon of Object.values(R.weapons)) {
    for (const key of ['deck', 'cards', 'card', 'signature']) assert.ok(!(key in weapon), 'weapon still has ' + key);
  }
  for (const doctrine of Object.values(R.doctrines)) {
    for (const key of ['deck', 'cards', 'card', 'signature']) assert.ok(!(key in doctrine), 'doctrine still has ' + key);
  }

  const run = E.createRun({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', seed: 1234, now: 0 });
  for (const key of ['deck', 'hand', 'drawPile', 'discard', 'exhaust', 'cards']) {
    assert.ok(!(key in run), 'run still has ' + key);
  }
  assert.equal(run.stats.cardsPlayed, undefined);
  assert.equal(run.stats.actionsUsed, 0);

  const combatRun = freshCombat({ classId: 'ghost', enemies: ['nooblet'] });
  const player = combatRun.combat.player;
  for (const key of ['hand', 'drawPile', 'discard', 'exhaust', 'deck', 'cards']) {
    assert.ok(!(key in player), 'player still has ' + key);
  }
  assert.equal(player.nrg, 5);
  assert.equal(combatRun.combat.actionsThisTurn, 0);
  assert.equal(combatRun.combat.cards, undefined);
  assert.ok(!('firstTurnDraw' in combatRun.combat.flags));
  assert.equal(combatRun.combat.flags.firstHitUsed, false);
  assert.ok(!('firstAttackUsed' in combatRun.combat.flags));
  assert.ok(!('attackBonus' in combatRun.combat.flags));
});

test('class, weapon and doctrine data matches the cardless rules', function () {
  assert.deepEqual(R.classIds, ['vanguard', 'ghost', 'cipher', 'wraith']);
  assert.deepEqual(R.weaponIds, ['knife', 'rifle', 'breacher']);
  assert.deepEqual(R.doctrineIds, ['breach', 'bastion', 'phantom']);

  const expectedClasses = {
    vanguard: { hp: 80, unlockCost: 0, defense: 1 },
    ghost: { hp: 72, unlockCost: 0, firstHitBonus: 2 },
    cipher: { hp: 58, unlockCost: 25, strategyAction: 'defense_down' },
    wraith: { hp: 64, unlockCost: 50, ballAction: 'launcher' }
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

  assert.equal(R.weapons.knife.firstTurnEnergy, 1);
  assert.equal(R.weapons.rifle.startStrength, 1);
  assert.equal(R.weapons.breacher.maxHp, 8);
  for (const weapon of Object.values(R.weapons)) {
    assert.ok(weapon.id && weapon.name && weapon.glyph && weapon.color && weapon.bonus);
  }

  assert.equal(R.doctrines.breach.startStrength, 1);
  assert.equal(R.doctrines.bastion.startBlock, 4);
  assert.equal(R.doctrines.phantom.firstTurnEnergy, 1);
  for (const doctrine of Object.values(R.doctrines)) {
    assert.ok(doctrine.id && doctrine.name && doctrine.glyph && doctrine.color && doctrine.bonus);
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
    ['firstHitUsed', 'firstTurnEnergy']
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
      const run = E.createRun({ classId: 'vanguard', weaponId: 'knife', doctrineId: 'phantom', seed: seed, now: 0 });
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
      assert.ok(enemy.hp > 0 && enemy.hp <= R.enemies[enemy.defId].hp[0]);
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
    'id', 'name', 'rarity', 'desc', 'postCombatHeal', 'startBlock', 'firstTurnEnergy',
    'shopDiscount', 'creditMult', 'startStrength', 'startDexterity', 'startDamage',
    'startThorns', 'startRegen', 'beacon'
  ]);
  const requiredGear = ['ration', 'plating', 'powercell', 'ledger', 'cache', 'stim', 'dampener', 'grenade', 'thorn', 'stims', 'beacon'];
  for (const id of requiredGear) assert.ok(R.gearById[id], 'missing gear: ' + id);
  for (const id of ['visor', 'manual', 'neural']) {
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

test('keyword info is trimmed to the non-card rules', function () {
  const expectedKeys = [
    'block', 'burn', 'damage', 'debuff', 'defenseDown', 'dexterity', 'frail', 'heal', 'hp',
    'nrg', 'regen', 'strength', 'thorns', 'toxin', 'vulnerable', 'weak'
  ].sort();
  assert.deepEqual(Object.keys(R.keywordInfo).sort(), expectedKeys);
  for (const key of Object.keys(R.keywordInfo)) {
    assert.ok(R.keywordInfo[key].label, 'keyword missing label: ' + key);
    assert.ok(R.keywordInfo[key].desc, 'keyword missing desc: ' + key);
  }
  for (const status of Object.keys(R.statusInfo)) {
    assert.ok(R.keywordInfo[status], 'status has no keyword entry: ' + status);
  }
  for (const cardOnly of ['attack', 'exhaust', 'draw', 'unplayable', 'upgrade', 'card']) {
    assert.equal(R.keywordInfo[cardOnly], undefined, 'card keyword still present: ' + cardOnly);
  }
});

/* ------------------------------------------------------------------ */
/* Run creation and map                                                */
/* ------------------------------------------------------------------ */
test('createRun builds cardless runs for every class, weapon and doctrine', function () {
  for (const classId of R.classIds) {
    for (const weaponId of R.weaponIds) {
      for (const doctrineId of R.doctrineIds) {
        const run = E.createRun({ classId: classId, weaponId: weaponId, doctrineId: doctrineId, seed: 5, now: 0 });
        const label = classId + '/' + weaponId + '/' + doctrineId;
        assert.equal(run.v, 2, label);
        assert.equal(run.classId, classId, label);
        assert.equal(run.weaponId, weaponId, label);
        assert.equal(run.doctrineId, doctrineId, label);
        assert.equal(run.maxHp, R.classes[classId].hp + (R.weapons[weaponId].maxHp || 0), label + ' maxHp');
        assert.equal(run.hp, run.maxHp, label + ' hp');
        assert.equal(run.phase, 'map', label);
        assert.equal(run.act, 0, label);
        assert.equal(run.credits, E.START_CREDITS, label);
        assert.deepEqual(run.gear, [], label);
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
  const heavy = E.createRun({ classId: 'ghost', weaponId: 'breacher', doctrineId: 'phantom', seed: 1, now: 0 });
  assert.equal(heavy.maxHp, 72 + 8);
});

test('map generation respects act structure and guarantees', function () {
  const allowed = ['combat', 'elite', 'event', 'rest', 'shop'];
  for (let seed = 1; seed <= 100; seed++) {
    for (let act = 0; act < 3; act++) {
      const run = E.createRun({ classId: 'vanguard', weaponId: 'knife', doctrineId: 'breach', seed: seed, now: 0 });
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
        assert.equal(stage.length, 2);
        stage.forEach(function (type) {
          assert.ok(allowed.includes(type), 'bad node type ' + type);
          counts[type]++;
        });
        assert.notEqual(stage[0], stage[1], 'duplicate node type in stage ' + si + ' seed ' + seed + ' act ' + act);
        if (si === 0) {
          stage.forEach(function (type) { assert.ok(type === 'combat' || type === 'event', 'stage 0 type ' + type); });
        }
      });
      assert.ok(counts.elite >= 1, 'elite count ' + counts.elite + ' seed ' + seed + ' act ' + act);
      assert.ok(counts.shop >= 1, 'shop count ' + counts.shop + ' seed ' + seed + ' act ' + act);
      assert.ok(counts.rest >= 1, 'rest count ' + counts.rest + ' seed ' + seed + ' act ' + act);
      assert.ok(counts.event >= 1, 'event count ' + counts.event + ' seed ' + seed + ' act ' + act);
      assert.ok(counts.combat >= 1, 'combat count ' + counts.combat + ' seed ' + seed + ' act ' + act);
    }
  }
});

test('same seed produces identical maps, encounters and action results', function () {
  const a = E.createRun({ classId: 'cipher', weaponId: 'rifle', doctrineId: 'bastion', seed: 987654321, now: 0 });
  const b = E.createRun({ classId: 'cipher', weaponId: 'rifle', doctrineId: 'bastion', seed: 987654321, now: 0 });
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
/* Action timing, targets, NRG                                         */
/* ------------------------------------------------------------------ */
test('action timing table follows thresholds and rounding', function () {
  assert.deepEqual(E.actionOutcomeDamage(R.actions.ball, { bounced: false }), [1]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.ball, { bounced: true }), [1, 1]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.sword, { perfect: false }), [1]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.sword, { perfect: true }), [2]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.launcher, {}), [2]);
  assert.deepEqual(E.actionOutcomeDamage(R.actions.defense_down, {}), []);
  const otherCases = [
    [-50, 0], [0, 0], [24, 0], [24.4, 0], [24.5, 1], [25, 1],
    [49.9, 1], [74, 1], [74.9, 2], [75, 2], [99, 2], [99.9, 3],
    [100, 3], [150, 3], [NaN, 0], [undefined, 0]
  ];
  for (const [percent, expected] of otherCases) {
    assert.deepEqual(
      E.actionOutcomeDamage(R.actions.other, percent === undefined ? {} : { percent: percent }),
      [expected],
      'Dynamite percent ' + percent
    );
  }
});

test('actions cost 1 NRG and reject invalid use without side effects', function () {
  assert.equal(E.START_NRG, 3);
  for (const actionId of Object.keys(R.actions)) {
    const action = R.actions[actionId];
    const classId = action.classes ? action.classes[0] : 'vanguard';
    const run = freshCombat({ classId: classId, enemies: ['nooblet'] });
    const e = setEnemyTough(run, 0, 50);
    quietCombat(run);
    run.combat.player.nrg = 1;
    assert.equal(E.canUseAction(run, actionId).ok, true, actionId + ' should be usable by ' + classId + ' with 1 NRG');
    const outcome = { bounced: false, perfect: false, percent: 100 };
    const res = E.useAction(run, actionId, e.uid, outcome);
    assert.ok(res.ok, actionId + ' failed: ' + JSON.stringify(res));
    assert.equal(run.combat.player.nrg, 0, actionId + ' should cost 1 NRG');
    const can = E.canUseAction(run, actionId);
    assert.equal(can.ok, false);
    assert.equal(can.error, 'Not enough NRG.');
    const snapshot = JSON.stringify(run);
    const rejected = E.useAction(run, actionId, e.uid, { bounced: true, perfect: true, percent: 100 });
    assert.equal(rejected.ok, false);
    assert.equal(rejected.error, 'Not enough NRG.');
    assert.equal(JSON.stringify(run), snapshot, actionId + ' rejected use had side effects');
  }

  const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  quietCombat(run);
  const unknown = E.canUseAction(run, 'not-an-action');
  assert.equal(unknown.ok, false);
  assert.equal(unknown.error, 'Unknown action.');
  assert.equal(E.useAction(run, 'not-an-action', run.combat.enemies[0].uid, {}).ok, false);

  const mapRun = E.createRun({ classId: 'vanguard', weaponId: 'knife', doctrineId: 'phantom', seed: 1, now: 0 });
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
  const nrgBefore = run.combat.player.nrg;

  let res = E.useAction(run, 'sword', null, { perfect: true });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Choose a target.');
  assert.equal(run.combat.player.nrg, nrgBefore);
  assert.equal(run.stats.actionsUsed, 0);
  assert.equal(e0.hp, 50);
  assert.equal(e1.hp, 50);
  assert.equal(e2.hp, 50);

  res = E.useAction(run, 'sword', 'e999', { perfect: true });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Choose a target.');
  assert.equal(run.combat.player.nrg, nrgBefore);

  e0.alive = false;
  res = E.useAction(run, 'sword', e0.uid, { perfect: true });
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Choose a target.');
  assert.equal(run.combat.player.nrg, nrgBefore);
  assert.equal(e2.hp, 50);

  res = E.useAction(run, 'sword', e2.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(e2.hp, 48);
  assert.equal(e1.hp, 50);
  assert.equal(run.combat.player.nrg, nrgBefore - 1);

  const solo = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  const lone = setEnemyTough(solo, 0, 50);
  quietCombat(solo);
  res = E.useAction(solo, 'sword', null, { perfect: true });
  assert.ok(res.ok);
  assert.equal(lone.hp, 48, 'a lone living enemy is auto-targeted');
  lone.alive = false;
  const noTargets = E.canUseAction(solo, 'ball');
  assert.equal(noTargets.ok, false);
  assert.equal(noTargets.error, 'There are no targets.');
});

test('NRG refills to 3 each turn and first-turn energy expires', function () {
  const run = freshCombat({ classId: 'vanguard', weaponId: 'knife', doctrineId: 'phantom', enemies: ['helmet_noob'] });
  const e = run.combat.enemies[0];
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  assert.equal(run.combat.player.nrg, 5, 'knife and phantom each add first-turn NRG');
  assert.equal(run.combat.flags.firstTurnEnergy, 2);
  run.combat.player.nrg = 1;
  assert.ok(E.useAction(run, 'ball', e.uid, { bounced: false }).ok);
  assert.equal(run.combat.player.nrg, 0);
  assert.equal(run.combat.actionsThisTurn, 1);
  assert.equal(E.canUseAction(run, 'ball').ok, false);

  E.endTurn(run);
  assert.equal(run.phase, 'combat');
  assert.equal(run.combat.player.nrg, 3, 'later turns refill to base NRG only');
  assert.equal(run.combat.actionsThisTurn, 0);
  assert.equal(run.combat.flags.firstTurnEnergy, 2, 'the flag stays in combat state but is no longer applied');
});

test('Ball deals 1 or 2 damage and tracks hits, NRG and stats', function () {
  let run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  let e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  run.combat.player.nrg = 3;
  let res = E.useAction(run, 'ball', e.uid, { bounced: false });
  assert.ok(res.ok);
  assert.equal(res.damage, 1);
  assert.equal(res.hits, 1);
  assert.equal(e.hp, 49);
  assert.equal(run.combat.player.nrg, 2);
  assert.equal(run.stats.actionsUsed, 1);
  assert.equal(run.combat.actionsThisTurn, 1);
  assert.equal(run.stats.damageDealt, 1);

  run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  run.combat.player.nrg = 3;
  res = E.useAction(run, 'ball', e.uid, { bounced: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 2);
  assert.equal(res.hits, 2);
  assert.equal(e.hp, 48);
  assert.equal(run.combat.player.nrg, 2);
  assert.equal(run.stats.actionsUsed, 1);
  assert.equal(run.combat.actionsThisTurn, 1);
  assert.equal(run.stats.damageDealt, 2);
});

test('staged Ball first hit lands before the bounce follow-up', function () {
  let run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  let e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  run.combat.player.nrg = 3;

  const firstFx = [];
  let res = E.useBallFirstHit(run, e.uid, { bounced: true }, firstFx);
  assert.ok(res.ok);
  assert.equal(res.damage, 1);
  assert.equal(res.hits, 1);
  assert.equal(res.canBounce, true);
  assert.equal(e.hp, 49);
  assert.equal(run.combat.player.nrg, 2);
  assert.equal(run.stats.actionsUsed, 1);
  assert.equal(run.combat.actionsThisTurn, 1);
  assert.equal(run.stats.damageDealt, 1);
  assert.equal(firstFx.length, 1);
  assert.equal(firstFx[0].hpAfter, 49);

  const bounceFx = [];
  res = E.useBallBounce(run, e.uid, bounceFx);
  assert.ok(res.ok);
  assert.equal(res.damage, 1);
  assert.equal(res.hits, 1);
  assert.equal(e.hp, 48);
  assert.equal(run.combat.player.nrg, 2, 'the bounce follow-up does not cost extra NRG');
  assert.equal(run.stats.actionsUsed, 1, 'both hits belong to the same action');
  assert.equal(run.stats.damageDealt, 2);
  assert.equal(bounceFx.length, 1);
  assert.equal(bounceFx[0].hpAfter, 48);

  run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  run.combat.player.nrg = 3;
  res = E.useBallFirstHit(run, e.uid, { bounced: false });
  assert.ok(res.ok);
  assert.equal(res.canBounce, false, 'no click means no bounce follow-up');
  assert.equal(e.hp, 49);
  assert.equal(run.combat.player.nrg, 2);
});

test('staged Ball bounce respects Predator and rejects dead targets', function () {
  let run = freshCombat({ classId: 'ghost', enemies: ['helmet_noob'] });
  let e = setEnemyTough(run, 0, 50);
  quietCombat(run, { firstHitUsed: false });
  run.combat.player.nrg = 3;
  let res = E.useBallFirstHit(run, e.uid, { bounced: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 3, 'the first hit still gets Ghost Predator');
  assert.equal(res.canBounce, true);
  assert.equal(e.hp, 47);
  assert.equal(run.combat.flags.firstHitUsed, true);
  res = E.useBallBounce(run, e.uid);
  assert.ok(res.ok);
  assert.equal(res.damage, 1, 'the bounce hit does not repeat the first-hit bonus');
  assert.equal(e.hp, 46);

  run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  e = setEnemyTough(run, 0, 1);
  quietCombat(run);
  run.combat.player.nrg = 3;
  res = E.useBallFirstHit(run, e.uid, { bounced: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 1);
  assert.equal(res.canBounce, false, 'a dead target cannot be hit by the bounce');
  assert.equal(e.alive, false);
  assert.equal(run.phase, 'reward');
  assert.equal(E.useBallBounce(run, e.uid).ok, false);
});

test('Sword deals 1 or 2 damage by timing', function () {
  let run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  let e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  run.combat.player.nrg = 3;
  let res = E.useAction(run, 'sword', e.uid, { perfect: false });
  assert.ok(res.ok);
  assert.equal(res.damage, 1);
  assert.equal(res.hits, 1);
  assert.equal(e.hp, 49);

  run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  e = setEnemyTough(run, 0, 50);
  quietCombat(run);
  run.combat.player.nrg = 3;
  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 2);
  assert.equal(res.hits, 1);
  assert.equal(e.hp, 48);
});

test('Dynamite deals 0, 1, 2 or 3 damage by charge', function () {
  const cases = [[0, 0], [25, 1], [75, 2], [100, 3]];
  for (const [percent, expected] of cases) {
    const run = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
    const e = setEnemyTough(run, 0, 50);
    quietCombat(run);
    run.combat.player.nrg = 10;
    const res = E.useAction(run, 'other', e.uid, { percent: percent });
    assert.ok(res.ok, 'Dynamite ' + percent + '% failed');
    assert.equal(res.damage, expected, 'Dynamite ' + percent + '% damage');
    assert.equal(res.hits, expected > 0 ? 1 : 0, 'Dynamite ' + percent + '% hits');
    assert.equal(e.hp, 50 - expected);
    assert.equal(run.combat.player.nrg, 9);
    assert.equal(run.stats.actionsUsed, 1);
  }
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
  p.nrg = 3;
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
  assert.equal(run.combat.player.nrg, 5);
  assert.equal(run.combat.flags.firstHitUsed, false);

  let res = E.useAction(run, 'ball', e.uid, { bounced: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 4, '3 on the first hit (1 + 2) and 1 on the second');
  assert.equal(res.hits, 2);
  assert.equal(e.hp, 46);
  assert.equal(run.combat.flags.firstHitUsed, true);

  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.equal(res.damage, 2, 'later actions get no Predator bonus');
  assert.equal(e.hp, 44);

  E.endTurn(run);
  assert.equal(run.phase, 'combat');
  assert.equal(run.combat.flags.firstHitUsed, true, 'the bonus does not reset each turn');
  e.block = 0;
  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.equal(res.damage, 2, 'still no Predator bonus on later turns');
  assert.equal(e.hp, 42);
});

test('Ghost first-hit bonus skips zero-damage actions', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['helmet_noob'] });
  const e = setEnemyTough(run, 0, 50);
  quietCombat(run, { firstHitUsed: false });

  let res = E.useAction(run, 'other', e.uid, { percent: 0 });
  assert.ok(res.ok);
  assert.equal(res.damage, 0);
  assert.equal(res.hits, 0);
  assert.equal(run.combat.flags.firstHitUsed, false, 'a zero-damage action does not consume the bonus');
  assert.equal(e.hp, 50);

  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.ok(res.ok);
  assert.equal(res.damage, 4, '2 base + 2 Predator');
  assert.equal(e.hp, 46);
  assert.equal(run.combat.flags.firstHitUsed, true);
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
  assert.equal(part.value, 2, 'Slam base 3 minus Defense 1');
  assert.equal(part.hits, 1);
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 48, 'the actual Slam hit deals 2');
  assert.equal(run.stats.damageTaken, 2);

  run = freshCombat({ classId: 'vanguard', enemies: ['venom_wizard'] });
  e = run.combat.enemies[0];
  e.pattern = ['c'];
  e.moveIndex = 0;
  quietCombat(run);
  part = E.getIntent(run, e).parts[0];
  assert.equal(part.value, 1, 'Flurry base 2 per hit minus Defense 1');
  assert.equal(part.hits, 2);
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 48, 'both Flurry hits are reduced');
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
  assert.equal(run.combat.player.hp, 46, 'Burn and Toxin ignore Defense and Block');
  assert.equal(run.combat.player.statuses.burn, 1);
  assert.equal(run.combat.player.statuses.toxin, 1);
});

test('Vanguard Defense combines with doctrine and gear Block', function () {
  const bare = freshCombat({ classId: 'vanguard', enemies: ['nooblet'] });
  assert.equal(bare.combat.player.defense, 1);
  assert.equal(bare.combat.player.block, 0, 'no class start Block');
  const bastion = freshCombat({ classId: 'vanguard', doctrineId: 'bastion', enemies: ['nooblet'] });
  assert.equal(bastion.combat.player.block, 4, 'Bastion still grants its 4 Block');
  const plated = freshCombat({ classId: 'vanguard', gear: ['plating'], enemies: ['nooblet'] });
  assert.equal(plated.combat.player.block, 3, 'Reinforced Plating still grants its 3 Block');

  const run = freshCombat({
    classId: 'vanguard',
    doctrineId: 'bastion',
    enemies: ['hungry_wolf'],
    gear: ['plating']
  });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  run.combat.player.hp = 50;
  assert.equal(run.combat.player.defense, 1);
  assert.equal(run.combat.player.block, 7);
  assert.equal(E.getIntent(run, e).parts[0].value, 2);
  const fx = [];
  E.endTurn(run, fx);
  assert.equal(run.combat.player.hp, 50);
  assert.equal(run.phase, 'combat');
  assert.equal(fx.length, 1);
  assert.equal(fx[0].incoming, 2);
  assert.equal(fx[0].blocked, 2);
  assert.equal(fx[0].hpLoss, 0);
  assert.equal(fx[0].blockBefore, 7);
  assert.equal(fx[0].blockAfter, 5);
});

test('Cipher Defense Down marks every living enemy for 1 NRG', function () {
  const run = freshCombat({ classId: 'cipher', enemies: ['nooblet', 'sharp_nooblet', 'cultist_noob'] });
  const e0 = setEnemyTough(run, 0, 50);
  const e1 = setEnemyTough(run, 1, 50);
  const e2 = setEnemyTough(run, 2, 50);
  e2.alive = false;
  quietCombat(run);
  run.combat.player.nrg = 3;
  const strategies = R.actionCategoriesFor('cipher').find(function (c) { return c.id === 'strategies'; });
  assert.equal(strategies.actionId, 'defense_down');
  assert.equal(R.actionCategoriesById.strategies.actionId, null, 'base Strategies stays empty');
  const outsider = freshCombat({ classId: 'wraith', enemies: ['nooblet'] });
  assert.equal(E.canUseAction(outsider, 'defense_down').ok, false);
  assert.equal(E.useAction(outsider, 'defense_down', null, {}).error, 'That action is not available to this class.');

  const res = E.useAction(run, 'defense_down', null, {});
  assert.ok(res.ok);
  assert.equal(res.damage, 0);
  assert.equal(res.hits, 0);
  assert.equal(run.combat.player.nrg, 2, 'Defense Down costs 1 NRG');
  assert.equal(run.stats.actionsUsed, 1);
  assert.equal(run.combat.actionsThisTurn, 1);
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
  run.combat.player.nrg = 10;

  assert.ok(E.useAction(run, 'defense_down', e.uid, {}).ok);
  assert.equal(e.statuses.defenseDown, 2);
  let res = E.useAction(run, 'ball', e.uid, { bounced: true });
  assert.equal(res.damage, 4, 'two hits of (1 + 1)');
  assert.equal(res.hits, 2);
  assert.equal(e.hp, 46);

  e.statuses.defenseDown = 4;
  res = E.useAction(run, 'sword', e.uid, { perfect: true });
  assert.equal(res.damage, 3, '4 stacks still add only +1 per hit');
  assert.equal(e.hp, 43);

  e.statuses.vulnerable = 1;
  e.statuses.defenseDown = 1;
  res = E.useAction(run, 'ball', e.uid, { bounced: false });
  assert.equal(res.damage, 2, 'floor(1 * 1.5) = 1, then Defense Down adds +1');
  assert.equal(e.hp, 41);

  e.statuses.vulnerable = 0;
  e.statuses.defenseDown = 1;
  e.block = 2;
  res = E.useAction(run, 'ball', e.uid, { bounced: false });
  assert.equal(res.damage, 0, 'Defense Down adds before Block, which absorbs all 2');
  assert.equal(e.hp, 41);
  assert.equal(e.block, 0);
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
  run.combat.player.nrg = 3;
  assert.ok(E.useAction(run, 'defense_down', null, {}).ok);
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
  quietCombat(run);
  run.combat.player.nrg = 3;

  const ball = E.canUseAction(run, 'ball');
  assert.equal(ball.ok, false);
  assert.equal(ball.error, 'That action is not available to this class.');
  const ballUse = E.useAction(run, 'ball', e1.uid, { bounced: true });
  assert.equal(ballUse.ok, false);
  assert.equal(ballUse.error, 'That action is not available to this class.');
  assert.equal(run.combat.player.nrg, 3, 'the rejected Ball costs no NRG');

  let res = E.useAction(run, 'launcher', e1.uid, {});
  assert.ok(res.ok);
  assert.equal(res.damage, 4, '2 to the target and 1 to each neighbor');
  assert.equal(res.hits, 3);
  assert.equal(e0.hp, 49);
  assert.equal(e1.hp, 48);
  assert.equal(e2.hp, 49);
  assert.equal(run.combat.player.nrg, 2);
  assert.equal(run.combat.actionsThisTurn, 1);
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
test('weapon and doctrine bonuses apply at combat start', function () {
  let run = freshCombat({ classId: 'ghost', weaponId: 'rifle', doctrineId: 'breach', enemies: ['nooblet'] });
  assert.equal(run.combat.player.statuses.strength, 2);
  assert.equal(run.maxHp, 72);
  assert.ok(!('firstTurnDraw' in run.combat.flags));

  run = freshCombat({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', enemies: ['nooblet'] });
  assert.equal(run.combat.flags.firstTurnEnergy, 2);
  assert.equal(run.combat.player.nrg, 5);

  run = freshCombat({ classId: 'ghost', weaponId: 'breacher', doctrineId: 'phantom', enemies: ['nooblet'] });
  assert.equal(run.maxHp, 80);
  assert.equal(run.combat.flags.firstTurnEnergy, 1);
  assert.equal(run.combat.player.nrg, 4);

  run = freshCombat({ classId: 'ghost', weaponId: 'breacher', doctrineId: 'bastion', enemies: ['nooblet'] });
  assert.equal(run.maxHp, 80);
  assert.equal(run.combat.player.block, 4);
  assert.equal(run.combat.player.nrg, 3);
  assert.equal(run.combat.flags.firstTurnEnergy, 0);

  run = freshCombat({ classId: 'vanguard', weaponId: 'knife', doctrineId: 'phantom', enemies: ['nooblet'] });
  assert.equal(run.combat.player.block, 0, 'Vanguard no longer starts with class Block');
  assert.equal(run.combat.player.defense, 1);
  assert.equal(run.combat.player.nrg, 5);
});

test('gear start hooks apply and stack with loadout bonuses', function () {
  const run = freshCombat({
    classId: 'ghost',
    weaponId: 'breacher',
    doctrineId: 'bastion',
    enemies: ['nooblet'],
    gear: ['plating', 'powercell', 'stim', 'dampener', 'thorn', 'stims']
  });
  const p = run.combat.player;
  assert.equal(run.maxHp, 80);
  assert.equal(p.block, 7, 'Bastion 4 + Reinforced Plating 3');
  assert.equal(p.statuses.strength, 1);
  assert.equal(p.statuses.dexterity, 1);
  assert.equal(p.statuses.thorns, 2);
  assert.equal(p.statuses.regen, 1);
  assert.equal(p.nrg, 4, '3 base + 1 Power Cell');
  assert.equal(run.combat.flags.firstTurnEnergy, 1);
  assert.equal(p.statuses.vulnerable, 0);
  assert.equal(p.statuses.weak, 0);
  assert.equal(p.statuses.frail, 0);
});

test('Frag Grenade damages every enemy at combat start', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['fella', 'squatter'], gear: ['grenade'] });
  for (const e of run.combat.enemies) {
    assert.equal(e.hp, e.maxHp - 6);
    assert.equal(e.alive, true);
    assert.equal(e.block, 0);
  }
  assert.equal(run.stats.actionsUsed, 0);
});

test('Ration Pack heals after combat up to max HP', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet'], gear: ['ration'] });
  const e = setEnemyTough(run, 0, 1);
  quietCombat(run);
  run.combat.player.hp = 30;
  const res = E.useAction(run, 'ball', e.uid, { bounced: false });
  assert.ok(res.ok);
  assert.equal(run.phase, 'reward');
  assert.equal(run.hp, 34);
  assert.equal(run.combat.player.hp, 34);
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
  const normal = E.createRun({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', seed: 99, now: 0 });
  const cheap = E.createRun({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', seed: 99, now: 0 });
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

test('Emergency Beacon saves the player once per run', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet'], gear: ['beacon'] });
  const e = run.combat.enemies[0];
  e.pattern = ['a'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 1;
  E.endTurn(run);
  assert.equal(run.phase, 'combat');
  assert.equal(run.gearState.beacon, true);
  assert.equal(run.combat.player.hp, Math.max(1, Math.floor(run.maxHp * 0.25)));
  run.combat.player.hp = 1;
  E.endTurn(run);
  assert.equal(run.phase, 'defeat');
  assert.equal(run.finished, true);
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
  assert.equal(part.value, 3, 'Slam base 3, no act scaling');
  assert.equal(part.hits, 1);

  run.combat.player.statuses.vulnerable = 1;
  assert.equal(E.getIntent(run, attacker).parts[0].value, 4);
  run.combat.player.statuses.vulnerable = 0;

  attacker.statuses.strength = 2;
  assert.equal(E.getIntent(run, attacker).parts[0].value, 5);
  attacker.statuses.weak = 1;
  assert.equal(E.getIntent(run, attacker).parts[0].value, 3, 'floor((3 + 2) * 0.75)');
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

test('enemy attacks apply exact damage plus Strength, Weak and Vulnerable', function () {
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
  assert.equal(result.player.hp, 47, 'Bite deals its exact base 3');
  assert.equal(result.run.stats.damageTaken, 3);

  result = bite(function (run, e) { e.statuses.strength = 2; });
  assert.equal(result.player.hp, 45, '3 + 2 Strength');

  result = bite(function (run, e) { e.statuses.weak = 1; });
  assert.equal(result.player.hp, 48, 'floor(3 * 0.75)');

  result = bite(function (run) {
    run.combat.player.statuses.vulnerable = 2;
  });
  assert.equal(result.player.hp, 46, 'floor(3 * 1.5) after Vulnerable decays to 1');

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
  run.combat.player.block = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 49);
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

test('Burn and Toxin tick at the right time and ignore Block', function () {
  /* Player Burn at end of player turn, despite Block. */
  let run = freshCombat({ classId: 'vanguard', enemies: ['helmet_noob'] });
  let e = run.combat.enemies[0];
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  run.combat.player.block = 5;
  run.combat.player.statuses.burn = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 48);
  assert.equal(run.combat.player.statuses.burn, 1);

  /* Player Toxin at the start of the player turn. */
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

  /* Enemy Burn at the end of the enemy turn, despite its Feint Block. */
  run = freshCombat({ classId: 'vanguard', enemies: ['fella'] });
  e = setEnemyTough(run, 0, 50);
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  e.statuses.burn = 2;
  E.endTurn(run);
  assert.equal(e.hp, 48);
  assert.equal(e.statuses.burn, 1);
  assert.equal(e.block, 5);
});

test('Regen heals at the end of turn and decays', function () {
  const run = freshCombat({ classId: 'vanguard', enemies: ['helmet_noob'] });
  const e = run.combat.enemies[0];
  e.pattern = ['b'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 40;
  run.combat.player.statuses.regen = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 42);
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
  assert.equal(run.combat.player.hp, 44, 'Slash deals its exact base 6');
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

test('enemy buffs, heals, healing caps and multi-hit attacks resolve', function () {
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
  assert.equal(run.combat.player.hp, 40, 'Drain deals its exact base 10');
  assert.equal(e.hp, 12, 'Drain heals its exact base 2');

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
  assert.equal(run.combat.player.hp, 46, 'Double Tap: two hits of 2, no act scaling');

  run = freshCombatAtAct(1, { classId: 'ghost', enemies: ['shotgun_bloke'] });
  e = run.combat.enemies[0];
  e.pattern = ['c'];
  e.moveIndex = 0;
  quietCombat(run);
  run.combat.player.hp = 50;
  e.statuses.strength = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 42, 'Strength adds to every hit of a multi-hit attack');
});

test('acts use exact enemy HP with no attack, Block or healing scaling', function () {
  assert.deepEqual(R.actScaling, [
    { hp: 1, dmg: 1 },
    { hp: 1, dmg: 1 },
    { hp: 1, dmg: 1 }
  ]);

  for (const act of [0, 1, 2]) {
    const run = E.createRun({ classId: 'vanguard', weaponId: 'breacher', doctrineId: 'bastion', seed: 13579, now: 0 });
    run.act = act;
    for (const [id, def] of Object.entries(R.enemies)) {
      E.startCombat(run, 'combat', [id]);
      assert.equal(run.combat.enemies[0].maxHp, def.hp[0], 'act ' + act + ' ' + id + ' max HP');
      assert.equal(run.combat.enemies[0].hp, def.hp[0], 'act ' + act + ' ' + id + ' exact HP');
    }
  }

  for (const act of [0, 1, 2]) {
    let run = freshCombatAtAct(act, { classId: 'ghost', enemies: ['helmet_noob'] });
    let e = run.combat.enemies[0];
    e.pattern = ['a'];
    e.moveIndex = 0;
    quietCombat(run);
    run.combat.player.hp = 50;
    E.endTurn(run);
    assert.equal(run.combat.player.hp, 47, 'act ' + act + ' Slam deals 3');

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
    assert.equal(run.combat.player.hp, 40, 'act ' + act + ' Drain deals 10');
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
  assert.equal(e.hp, 47);
  assert.equal(e.phase2, false, 'above the threshold');

  e.hp = 20;
  const res = E.useAction(run, 'other', e.uid, { percent: 100 });
  assert.ok(res.ok);
  assert.equal(e.hp, 17, 'floor(50 * 0.4) = 20 is the threshold');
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

/* ------------------------------------------------------------------ */
/* Victories, rewards and completion                                   */
/* ------------------------------------------------------------------ */
test('normal victory grants CRED, INTEL and no card choices', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['nooblet'] });
  const e = setEnemyTough(run, 0, 1);
  quietCombat(run);
  const creditsBefore = run.credits;
  const res = E.useAction(run, 'ball', e.uid, { bounced: false });
  assert.ok(res.ok);
  assert.equal(run.phase, 'reward');
  const rew = run.rewards;
  assert.deepEqual(Object.keys(rew).sort(), ['credits', 'gears', 'intel', 'kind', 'turns']);
  assert.ok(!('cards' in rew));
  assert.equal(rew.cards, undefined);
  assert.equal(rew.kind, 'combat');
  assert.ok(rew.credits >= 18 && rew.credits <= 26);
  assert.equal(rew.intel, 1);
  assert.deepEqual(rew.gears, []);
  assert.equal(rew.turns, 1);
  assert.equal(run.credits, creditsBefore + rew.credits, 'credits are banked immediately');
  assert.equal(run.intelEarned, 1);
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
});

test('elite and boss victories offer gear choices and higher intel', function () {
  const cases = [
    { kind: 'elite', enemy: 'blue_noob', intel: 2, gearCount: 2, min: 40, max: 50 },
    { kind: 'boss', enemy: 'robur', intel: 5, gearCount: 3, min: 70, max: 85 }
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
  }
});

test('claiming elite rewards adds the chosen gear and advances the map', function () {
  const run = freshCombat({ kind: 'elite', classId: 'ghost', enemies: ['blue_noob'] });
  const e = setEnemyTough(run, 0, 1);
  quietCombat(run);
  E.useAction(run, 'ball', e.uid, { bounced: false });
  const offered = run.rewards.gears.slice();
  const chosen = offered[0];
  const stageBefore = run.map.stageIndex;

  const bad = E.claimRewards(run, { gearId: 'visor' });
  assert.equal(bad.ok, false);
  assert.equal(run.phase, 'reward');
  assert.equal(run.map.stageIndex, stageBefore);
  assert.deepEqual(run.rewards.gears, offered);
  assert.equal(run.stats.roomsCleared, 0);

  const res = E.claimRewards(run, { gearId: chosen });
  assert.ok(res.ok);
  assert.ok(run.gear.includes(chosen));
  assert.equal(run.gear.filter(function (id) { return id === chosen; }).length, 1);
  assert.equal(run.phase, 'map');
  assert.equal(run.map.stageIndex, stageBefore + 1);
  assert.equal(run.rewards, null);
  assert.equal(run.node, null);
  assert.equal(run.stats.roomsCleared, 1);
  assert.equal(run.stats.elites, 1);
  assert.equal(run.stats.bosses, 0);
  assert.ok(!('deck' in run));
});

test('a boss clear leads to act clear, healing and +5 INTEL', function () {
  const run = prepareRun(1);
  run.act = 0;
  run.stats.actsCleared = 0;
  run.maxHp = 100;
  run.hp = 40;
  run.node = { type: 'boss' };
  run.phase = 'reward';
  run.rewards = { kind: 'boss', credits: 0, intel: 0, gears: [], turns: 1 };
  const res = E.claimRewards(run, {});
  assert.ok(res.ok);
  assert.equal(run.phase, 'actClear');
  assert.equal(run.hp, 60);
  assert.deepEqual(run.actClear, { fromAct: 0, healed: 20, intel: 5 });
  assert.equal(run.intelEarned, 5);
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
  run.rewards = { kind: 'boss', credits: 0, intel: 0, gears: [], turns: 1 };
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
  const active = E.createRun({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', seed: 3, now: 0 });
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

  const allGearRun = E.createRun({ classId: 'vanguard', weaponId: 'knife', doctrineId: 'phantom', seed: 12, now: 0 });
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
  run.hp = 20;
  const healPrice = run.shop.services.heal.price;
  const healAmount = Math.max(1, Math.floor(run.maxHp * 0.3));
  res = E.shopBuyHeal(run);
  assert.ok(res.ok);
  assert.equal(run.hp, 20 + healAmount);
  assert.equal(run.credits, 1000 - gearItem.price - healPrice);
  assert.equal(run.shop.services.heal.used, true);
  res = E.shopBuyHeal(run);
  assert.equal(res.ok, false);
  assert.equal(run.hp, 20 + healAmount);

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
  run.hp = 20;
  const healAmount = Math.floor(run.maxHp * 0.3);
  let res = E.restHeal(run);
  assert.ok(res.ok);
  assert.equal(run.hp, 20 + healAmount);
  assert.equal(run.phase, 'map');
  assert.equal(run.map.stageIndex, 1);
  assert.equal(run.stats.roomsCleared, 1);

  run = prepareRun(24, 'rest');
  run.hp = run.maxHp - 5;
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
  run.hp = 20;
  const maxHpBefore = run.maxHp;
  let res = E.chooseEvent(run, 1);
  assert.ok(res.ok);
  assert.equal(run.phase, 'eventResult');
  assert.equal(run.credits, 65);
  assert.equal(run.maxHp, maxHpBefore + 4);
  assert.equal(run.hp, 24);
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
  run.hp = 20;
  res = E.chooseEvent(run, 1);
  assert.ok(res.ok);
  assert.equal(run.hp, 32);

  run = prepareRun(43, 'event');
  run.event = { id: 'reactor' };
  run.hp = 50;
  const gearBefore = run.gear.length;
  res = E.chooseEvent(run, 0);
  assert.ok(res.ok);
  assert.equal(run.hp, 42);
  assert.equal(run.gear.length, gearBefore + 1);

  run = prepareRun(44, 'event');
  run.event = { id: 'scout' };
  run.credits = 100;
  run.hp = 20;
  res = E.chooseEvent(run, 0);
  assert.ok(res.ok);
  assert.equal(run.credits, 85);
  assert.equal(run.maxHp, 83);
  assert.equal(run.hp, 29);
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
  assert.equal(fx[0].incoming, 2);
  assert.equal(fx[0].hpLoss, 2);
  assert.equal(fx[0].blocked, 0);
  assert.equal(fx[0].hpBefore, 50);
  assert.equal(fx[0].hpAfter, 48);
  assert.equal(fx[1].hpLoss, 2);
  assert.equal(fx[1].hpBefore, fx[0].hpAfter);
  assert.equal(fx[1].hpAfter, 46);
  assert.equal(run.combat.player.hp, 46);
});

test('blocked enemy hits emit FX with the absorbed Block amount', function () {
  const run = freshCombat({ classId: 'ghost', enemies: ['venom_wizard'] });
  const enemy = run.combat.enemies[0];
  enemy.pattern = ['c'];
  enemy.moveIndex = 0;
  quietCombat(run);
  run.combat.player.block = 2;
  run.combat.player.hp = 50;
  const fx = [];
  E.endTurn(run, fx);
  assert.equal(fx.length, 2);
  assert.equal(fx[0].incoming, 2);
  assert.equal(fx[0].blocked, 2);
  assert.equal(fx[0].hpLoss, 0);
  assert.equal(fx[0].blockBefore, 2);
  assert.equal(fx[0].blockAfter, 0);
  assert.equal(fx[0].hpBefore, 50);
  assert.equal(fx[0].hpAfter, 50);
  assert.equal(fx[1].blocked, 0);
  assert.equal(fx[1].hpLoss, 2);
  assert.equal(fx[1].hpBefore, 50);
  assert.equal(fx[1].hpAfter, 48);
  assert.equal(run.combat.player.hp, 48);
});

/* ------------------------------------------------------------------ */
/* Exhaustive execution coverage                                       */
/* ------------------------------------------------------------------ */
test('every action executes for allowed classes and is rejected for others', function () {
  const cases = [
    { action: 'ball', outcome: { bounced: false }, hits: 1 },
    { action: 'ball', outcome: { bounced: true }, hits: 2 },
    { action: 'sword', outcome: { perfect: false }, hits: 1 },
    { action: 'sword', outcome: { perfect: true }, hits: 1 },
    { action: 'other', outcome: { percent: 0 }, hits: 0 },
    { action: 'other', outcome: { percent: 25 }, hits: 1 },
    { action: 'other', outcome: { percent: 75 }, hits: 1 },
    { action: 'other', outcome: { percent: 100 }, hits: 1 },
    { action: 'launcher', outcome: {}, hits: 2, damage: 3 },
    { action: 'defense_down', outcome: {}, hits: 0, damage: 0, marks: true }
  ];
  for (const classId of R.classIds) {
    for (const spec of cases) {
      const label = classId + '/' + spec.action + '/' + JSON.stringify(spec.outcome);
      const action = R.actions[spec.action];
      const allowed = !action.classes || action.classes.includes(classId);
      const run = freshCombat({ classId: classId, enemies: ['nooblet', 'sharp_nooblet'] });
      const target = setEnemyTough(run, 0, 9999);
      const other = setEnemyTough(run, 1, 9999);
      quietCombat(run);
      run.combat.player.nrg = 99;

      if (!allowed) {
        const snapshot = JSON.stringify(run);
        const can = E.canUseAction(run, spec.action);
        assert.equal(can.ok, false, label + ' should be class-restricted');
        assert.equal(can.error, 'That action is not available to this class.', label);
        const rejected = E.useAction(run, spec.action, target.uid, spec.outcome);
        assert.equal(rejected.ok, false, label + ' useAction should fail');
        assert.equal(rejected.error, 'That action is not available to this class.', label);
        assert.equal(JSON.stringify(run), snapshot, label + ' rejection had side effects');
        continue;
      }

      const can = E.canUseAction(run, spec.action);
      assert.equal(can.ok, true, label + ' cannot be used: ' + JSON.stringify(can));
      const res = E.useAction(run, spec.action, target.uid, spec.outcome);
      assert.ok(res.ok, label + ' failed: ' + JSON.stringify(res));
      assert.equal(res.hits, spec.hits, label + ' hits');
      if (spec.damage != null) assert.equal(res.damage, spec.damage, label + ' damage');
      assert.equal(run.combat.player.nrg, 98, label + ' NRG');
      assert.equal(run.stats.actionsUsed, 1, label + ' actionsUsed');
      assert.equal(run.combat.actionsThisTurn, 1, label + ' actionsThisTurn');
      assert.equal(run.phase, 'combat', label + ' phase');
      if (spec.hits > 0) assert.ok(target.hp < 9999, label + ' should damage the target');
      else assert.equal(target.hp, 9999, label + ' should not damage the target');
      if (spec.marks) {
        assert.equal(target.statuses.defenseDown, 2, label + ' target Defense Down');
        assert.equal(other.statuses.defenseDown, 2, label + ' other Defense Down');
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
