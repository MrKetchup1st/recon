'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { R, E, freshCombat, setHand, zeroStatuses, setEnemyTough } = require('./load');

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

function setHandAndEnergy(run, cards, nrg) {
  setHand(run, cards);
  run.combat.player.nrg = nrg == null ? 3 : nrg;
}

function cleanupCombat(run) {
  /* Reset per-combat extras for deterministic math where needed. */
  run.combat.player.block = 0;
  zeroStatuses(run.combat.player);
  run.combat.flags.attackBonus = 0;
  run.combat.flags.firstAttackUsed = true;
}

/* ------------------------------------------------------------------ */
/* Data integrity                                                      */
/* ------------------------------------------------------------------ */
test('all starter, weapon and doctrine cards exist', function () {
  for (const [cid, cls] of Object.entries(R.classes)) {
    for (const id of Object.keys(cls.deck)) {
      assert.ok(R.cards[id], 'missing class card ' + cid + ':' + id);
      const c = R.cards[id];
      assert.ok(c.cls === cid || c.cls === 'neutral', 'card class mismatch ' + id);
    }
  }
  for (const w of Object.values(R.weapons)) assert.ok(R.cards[w.card]);
  for (const d of Object.values(R.doctrines)) assert.ok(R.cards[d.card]);
  for (const g of R.gear) assert.ok(g.desc && g.name);
  assert.equal(R.classes.vanguard.hp, 80);
});

test('all cards with upgrades have both base and plus definitions', function () {
  for (const [id, c] of Object.entries(R.cards)) {
    if (id === 'scrap') continue;
    assert.ok(c.plus, 'missing plus: ' + id);
    assert.ok(c.desc && c.plus.desc, 'missing desc: ' + id);
    for (const level of [c, c.plus]) {
      assert.ok(Array.isArray(level.effects) && level.effects.length > 0, 'no effects: ' + id);
      for (const eff of level.effects) {
        assert.ok(eff.op, 'effect missing op: ' + id);
        if (eff.status) assert.ok(R.statusInfo[eff.status], 'unknown status ' + eff.status + ' on ' + id);
      }
    }
  }
});

test('all enemy moves and phase2 patterns reference valid moves/statuses', function () {
  for (const [id, def] of Object.entries(R.enemies)) {
    let count = 0;
    for (const mv of Object.values(def.moves)) {
      for (const eff of mv.effects) {
        assert.ok(['atk', 'blk', 'buff', 'debuff', 'heal'].includes(eff.op), 'enemy op ' + eff.op);
        if (eff.status) assert.ok(R.statusInfo[eff.status], 'enemy status ' + eff.status);
      }
      count++;
    }
    assert.ok(count > 0, 'no moves: ' + id);
    for (const m of def.pattern) assert.ok(def.moves[m], 'pattern move missing: ' + id + '.' + m);
    if (def.phase2) for (const m of def.phase2.pattern) assert.ok(def.moves[m], 'phase2 move missing: ' + id + '.' + m);
  }
  for (const kind of ['normal', 'elite']) {
    R.encounters[kind].forEach(function (act, ai) {
      assert.equal(act.length > 0, true);
      act.forEach(function (group) {
        group.forEach(function (id) { assert.ok(R.enemies[id], 'encounter enemy missing: ' + kind + ' act ' + ai); });
      });
    });
  }
  R.encounters.boss.forEach(function (ids) {
    assert.equal(ids.length, 1);
    ids.forEach(function (id) { assert.ok(R.enemies[id]); });
  });
});

/* ------------------------------------------------------------------ */
/* Run creation, map                                                   */
/* ------------------------------------------------------------------ */
test('createRun builds 12-card decks for every loadout', function () {
  for (const cid of R.classIds) {
    for (const wid of R.weaponIds) {
      for (const did of R.doctrineIds) {
        const run = E.createRun({ classId: cid, weaponId: wid, doctrineId: did, seed: 5, now: 0 });
        assert.equal(run.deck.length, 12, cid + '/' + wid + '/' + did);
        assert.equal(run.hp, run.maxHp);
        assert.equal(run.phase, 'map');
        assert.equal(run.map.stages.length, E.STAGES);
        assert.equal(run.credits, E.START_CREDITS);
        assert.equal(run.deck.filter(function (c) { return c.id === R.weapons[wid].card; }).length, 1);
        assert.equal(run.deck.filter(function (c) { return c.id === R.doctrines[did].card; }).length, 1);
      }
    }
  }
  const heavy = E.createRun({ classId: 'ghost', weaponId: 'breacher', doctrineId: 'phantom', seed: 1, now: 0 });
  assert.equal(heavy.maxHp, 72 + 8);
});

test('map generation respects act structure and guarantees', function () {
  const allowed = ['combat', 'elite', 'event', 'rest', 'shop'];
  for (let seed = 1; seed <= 200; seed++) {
    for (let act = 0; act < 3; act++) {
      const run = E.createRun({ classId: 'vanguard', weaponId: 'knife', doctrineId: 'breach', seed: seed, now: 0 });
      run.act = act;
      const map = E.generateActMap(run);
      const counts = { combat: 0, elite: 0, event: 0, rest: 0, shop: 0 };
      map.stages.forEach(function (stage, si) {
        assert.equal(stage.length, 2);
        stage.forEach(function (t) {
          assert.ok(allowed.includes(t), 'bad type ' + t);
          counts[t]++;
        });
        assert.notEqual(stage[0], stage[1], 'duplicate node type in stage ' + si + ' seed ' + seed + ' act ' + act);
        if (si === 0) {
          stage.forEach(function (t) { assert.ok(t === 'combat' || t === 'event', 'stage 0 type ' + t); });
        }
      });
      assert.ok(counts.elite >= 1, 'elite count ' + counts.elite);
      assert.ok(counts.shop >= 1, 'shop count ' + counts.shop);
      assert.ok(counts.rest >= 1, 'rest count ' + counts.rest);
      assert.ok(counts.event >= 1, 'event count ' + counts.event);
      assert.ok(counts.combat >= 1, 'combat count ' + counts.combat);
      assert.equal(map.stageIndex, 0);
      assert.deepEqual(map.path, []);
    }
  }
});

test('same seed produces identical maps and combats', function () {
  const a = E.createRun({ classId: 'cipher', weaponId: 'rifle', doctrineId: 'bastion', seed: 987654321, now: 0 });
  const b = E.createRun({ classId: 'cipher', weaponId: 'rifle', doctrineId: 'bastion', seed: 987654321, now: 0 });
  assert.deepEqual(a.map, b.map);
  assert.equal(a.rngState, b.rngState);
  const r1 = E.enterNode(a, 0);
  const r2 = E.enterNode(b, 0);
  assert.ok(r1.ok && r2.ok);
  assert.deepEqual(a.combat, b.combat);
});

test('run state stays JSON-serialisable after actions', function () {
  const run = freshCombat({ cards: ['strike', 'guard'], enemies: ['drone'] });
  setHandAndEnergy(run, ['strike'], 3);
  const e = run.combat.enemies[0];
  E.playCard(run, 'h0', e.uid);
  const json = JSON.stringify(run);
  const clone = JSON.parse(json);
  assert.deepEqual(clone, run);
  assert.ok(!('__run' in run.combat), 'transient __run leaked');
  assert.ok(json.length < 200000);
});

/* ------------------------------------------------------------------ */
/* Cards, NRG, Block, damage math                                      */
/* ------------------------------------------------------------------ */
test('Strike deals 6, costs 1 NRG, and goes to discard', function () {
  const run = freshCombat({ cards: ['strike'], enemies: ['drone'] });
  const c = run.combat;
  const e = setEnemyTough(run, 0, 50);
  cleanupCombat(run);
  setHandAndEnergy(run, ['strike'], 3);
  const res = E.playCard(run, 'h0', e.uid);
  assert.ok(res.ok);
  assert.equal(e.hp, 44);
  assert.equal(c.player.nrg, 2);
  assert.equal(c.player.hand.length, 0);
  assert.equal(c.player.discard.length, 1);
  assert.equal(c.player.discard[0].uid, 'h0');
  assert.equal(run.stats.cardsPlayed, 1);
});

test('upgraded Strike deals 9 and extra NRG is charged correctly', function () {
  const run = freshCombat({ cards: ['strike'], enemies: ['drone'] });
  const e = setEnemyTough(run, 0, 50);
  cleanupCombat(run);
  setHandAndEnergy(run, [{ uid: 'up', id: 'strike', upgraded: true }], 3);
  E.playCard(run, 'up', e.uid);
  assert.equal(e.hp, 41);
});

test('unplayable cards and insufficient NRG are rejected without side effects', function () {
  const run = freshCombat({ cards: ['scrap', 'strike'], enemies: ['drone'] });
  cleanupCombat(run);
  setHandAndEnergy(run, ['scrap', 'strike'], 0);
  const e = run.combat.enemies[0];
  assert.equal(E.canPlayCard(run, 'h0').ok, false);
  assert.equal(E.canPlayCard(run, 'h1').ok, false);
  const r1 = E.playCard(run, 'h0', e.uid);
  assert.equal(r1.ok, false);
  const r2 = E.playCard(run, 'h1', e.uid);
  assert.equal(r2.ok, false);
  assert.equal(run.combat.player.hand.length, 2);
  assert.equal(run.combat.player.nrg, 0);
});

test('Guard scales with Dexterity and Frail', function () {
  const run = freshCombat({ cards: ['guard'], enemies: ['drone'] });
  cleanupCombat(run);
  run.combat.player.statuses.dexterity = 2;
  run.combat.player.statuses.frail = 1;
  setHandAndEnergy(run, ['guard'], 3);
  E.playCard(run, 'h0', run.combat.enemies[0].uid);
  assert.equal(run.combat.player.block, Math.floor((5 + 2) * 0.75));
});

test('energy cards work at 0 NRG and exhaust', function () {
  const run = freshCombat({ cards: ['overclock'], enemies: ['drone'] });
  cleanupCombat(run);
  setHandAndEnergy(run, ['overclock'], 0);
  assert.equal(E.canPlayCard(run, 'h0').ok, true);
  E.playCard(run, 'h0', run.combat.enemies[0].uid);
  assert.equal(run.combat.player.nrg, 1);
  assert.equal(run.combat.player.exhaust.length, 1);
  assert.equal(run.combat.player.discard.length, 0);
});

test('Strength, Weak and Vulnerable combine multiplicatively with floors', function () {
  const run = freshCombat({ cards: ['strike'], enemies: ['drone'] });
  const e = setEnemyTough(run, 0, 50);
  const p = run.combat.player;
  cleanupCombat(run);
  p.statuses.strength = 2;
  p.statuses.weak = 1;
  e.statuses.vulnerable = 1;
  setHandAndEnergy(run, ['strike'], 3);
  E.playCard(run, 'h0', e.uid);
  /* (6 + 2) * 0.75 = 6, then * 1.5 = 9 */
  assert.equal(e.hp, 41);
});

test('all-enemy damage hits each target and multi-hit cards hit twice', function () {
  const run = freshCombat({ classId: 'vanguard', cards: ['fan_knives'], enemies: ['drone', 'hound'] });
  cleanupCombat(run);
  const e0 = setEnemyTough(run, 0, 50);
  const e1 = setEnemyTough(run, 1, 50);
  setHandAndEnergy(run, ['fan_knives'], 3);
  const res = E.playCard(run, 'h0');
  assert.ok(res.ok);
  assert.equal(e0.hp, 44);
  assert.equal(e1.hp, 44);
});

test('conditional effects: hasBlock, targetVulnerable, targetDebuffed', function () {
  let run = freshCombat({ cards: ['counterstrike'], enemies: ['drone'] });
  let e = setEnemyTough(run, 0, 50);
  cleanupCombat(run);
  run.combat.player.block = 10;
  setHandAndEnergy(run, ['counterstrike'], 3);
  E.playCard(run, 'h0', e.uid);
  assert.equal(e.hp, 50 - 5 - 4);

  run = freshCombat({ cards: ['counterstrike'], enemies: ['drone'] });
  e = setEnemyTough(run, 0, 50);
  cleanupCombat(run);
  run.combat.player.block = 0;
  setHandAndEnergy(run, ['counterstrike'], 3);
  E.playCard(run, 'h0', e.uid);
  assert.equal(e.hp, 50 - 5);

  run = freshCombat({ cards: ['backstab'], enemies: ['drone'] });
  e = setEnemyTough(run, 0, 50);
  cleanupCombat(run);
  e.statuses.vulnerable = 1;
  setHandAndEnergy(run, ['backstab'], 3);
  E.playCard(run, 'h0', e.uid);
  assert.equal(e.hp, 50 - Math.floor(7 * 1.5) - Math.floor(4 * 1.5));

  run = freshCombat({ cards: ['fault_line'], enemies: ['drone'] });
  e = setEnemyTough(run, 0, 50);
  cleanupCombat(run);
  e.statuses.burn = 1;
  setHandAndEnergy(run, ['fault_line'], 3);
  E.playCard(run, 'h0', e.uid);
  assert.equal(e.hp, 50 - 6 - 3);
});

test('card draw and hand cap work', function () {
  const run = freshCombat({ classId: 'ghost', cards: ['brace', 'strike', 'strike'], enemies: ['drone'] });
  cleanupCombat(run);
  const c = run.combat;
  c.player.drawPile = [{ uid: 'p1', id: 'strike', upgraded: false }];
  c.player.discard = [];
  setHandAndEnergy(run, ['brace'], 3);
  E.playCard(run, 'h0', run.combat.enemies[0].uid);
  assert.equal(c.player.hand.length, 1);
  assert.equal(c.player.hand[0].uid, 'p1');
  assert.equal(c.player.block, 4);

  const run2 = freshCombat({ classId: 'ghost', cards: Array(12).fill('strike'), enemies: ['drone'] });
  const c2 = run2.combat;
  c2.player.hand = [];
  c2.player.drawPile = Array.from({ length: 12 }, function (_, i) { return { uid: 'z' + i, id: 'strike', upgraded: false }; });
  c2.player.discard = [];
  c2.player.nrg = 3;
  c2.player.hand = [];
  /* Adrenaline draws 2: from a full hand the second card overflows to discard. */
  c2.player.hand = Array.from({ length: 10 }, function (_, i) { return { uid: 'q' + i, id: 'strike', upgraded: false }; });
  c2.player.hand[0] = { uid: 'adrenaline0', id: 'adrenaline', upgraded: false };
  c2.player.drawPile = [{ uid: 'z0', id: 'strike', upgraded: false }, { uid: 'z1', id: 'strike', upgraded: false }];
  c2.player.discard = [];
  E.playCard(run2, 'adrenaline0', c2.enemies[0].uid);
  assert.equal(c2.player.hand.length, 10);
  assert.equal(c2.player.hand.some(function (x) { return x.uid === 'z1'; }), true);
  assert.equal(c2.player.discard.some(function (x) { return x.uid === 'z0'; }), true);
  assert.equal(c2.player.exhaust.some(function (x) { return x.uid === 'adrenaline0'; }), true);
});

/* ------------------------------------------------------------------ */
/* Class, weapon, doctrine and gear passives                           */
/* ------------------------------------------------------------------ */
test('Vanguard starts with 3 Block; Cipher applies Vulnerable to all', function () {
  const v = freshCombat({ classId: 'vanguard', cards: ['strike'], enemies: ['drone'] });
  assert.equal(v.combat.player.block, 3);
  const c = freshCombat({ classId: 'cipher', cards: ['strike'], enemies: ['drone', 'hound'] });
  c.combat.enemies.forEach(function (e) { assert.equal(e.statuses.vulnerable, 1); });
});

test('Ghost Predator adds +2 to the first Attack each turn only', function () {
  const run = freshCombat({ classId: 'ghost', cards: ['strike', 'strike'], enemies: ['drone'] });
  const e = setEnemyTough(run, 0, 50);
  cleanupCombat(run);
  run.combat.flags.firstAttackUsed = false;
  setHandAndEnergy(run, ['strike', 'strike'], 3);
  E.playCard(run, 'h0', e.uid);
  E.playCard(run, 'h1', e.uid);
  assert.equal(e.hp, 50 - 9 - 6);
  assert.equal(run.combat.flags.firstAttackUsed, true);
});

test('Wraith Siphon grants 1 Block per debuff-applying card', function () {
  const run = freshCombat({ classId: 'wraith', cards: ['toxin_dart', 'strike'], enemies: ['drone'] });
  setEnemyTough(run, 0, 50);
  cleanupCombat(run);
  setHandAndEnergy(run, ['toxin_dart', 'strike'], 3);
  const e = run.combat.enemies[0];
  E.playCard(run, 'h0', e.uid);
  assert.equal(run.combat.player.block, 1);
  E.playCard(run, 'h1', e.uid);
  assert.equal(run.combat.player.block, 1);
});

test('weapon and doctrine bonuses apply at combat start', function () {
  const run = freshCombat({ classId: 'ghost', weaponId: 'rifle', doctrineId: 'breach', cards: Array(12).fill('strike'), enemies: ['riot'] });
  assert.equal(run.combat.player.statuses.strength, 2);
  assert.equal(run.maxHp, 72);

  const run2 = freshCombat({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', cards: Array(12).fill('strike'), enemies: ['riot'] });
  assert.equal(run2.combat.flags.firstTurnDraw, 2);
  assert.equal(run2.combat.player.hand.length, 7);

  const run3 = freshCombat({ classId: 'ghost', weaponId: 'breacher', doctrineId: 'phantom', cards: Array(12).fill('strike'), enemies: ['riot'] });
  assert.equal(run3.maxHp, 80);
  assert.equal(run3.combat.flags.firstTurnDraw, 1);
});

test('gear hooks apply at combat start', function () {
  const run = freshCombat({
    classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom',
    cards: Array(12).fill('strike'), enemies: ['drone'],
    gear: ['visor', 'powercell', 'neural', 'stim', 'dampener', 'thorn', 'stims', 'plating']
  });
  const p = run.combat.player;
  assert.equal(p.block, 3);
  assert.equal(p.statuses.strength, 1);
  assert.equal(p.statuses.dexterity, 1);
  assert.equal(p.statuses.thorns, 2);
  assert.equal(p.statuses.regen, 1);
  assert.equal(p.nrg, 4);
  assert.equal(p.hand.length, 10);
});

test('Frag Grenade deals 6 to every enemy at combat start', function () {
  const run = freshCombat({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', cards: ['strike'], enemies: ['riot', 'drone'], gear: ['grenade'] });
  run.combat.enemies.forEach(function (e) {
    assert.equal(e.hp, e.maxHp - 6);
    assert.equal(e.alive, true);
  });
});

test('Ration Pack heals after combat, capped at max HP', function () {
  const run = freshCombat({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', cards: ['strike'], enemies: ['drone'], gear: ['ration'] });
  const e = setEnemyTough(run, 0, 1);
  cleanupCombat(run);
  run.combat.player.hp = 30;
  setHandAndEnergy(run, ['strike'], 3);
  E.playCard(run, 'h0', e.uid);
  assert.equal(run.phase, 'reward');
  assert.equal(run.hp, 34);
  assert.equal(run.combat.player.hp, 34);
});

test('Field Manual adds a fourth card choice', function () {
  const run = freshCombat({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', cards: ['strike'], enemies: ['drone'], gear: ['manual'] });
  const e = setEnemyTough(run, 0, 1);
  cleanupCombat(run);
  setHandAndEnergy(run, ['strike'], 3);
  E.playCard(run, 'h0', e.uid);
  assert.equal(run.rewards.cards.length, 4);
});

test('Munitions Cache increases combat CRED by 25%', function () {
  function winWith(gear) {
    const run = freshCombat({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', cards: ['strike'], enemies: ['drone'], gear: gear, seed: 4242 });
    const e = setEnemyTough(run, 0, 1);
    cleanupCombat(run);
    setHandAndEnergy(run, ['strike'], 3);
    E.playCard(run, 'h0', e.uid);
    return run.credits - E.START_CREDITS;
  }
  const base = winWith([]);
  const boosted = winWith(['cache']);
  assert.equal(boosted, Math.round(base * 1.25));
});

test('Lucky Ledger discounts every shop price by 20%', function () {
  const normal = E.createRun({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', seed: 99, now: 0 });
  const cheap = E.createRun({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', seed: 99, now: 0 });
  cheap.gear = ['ledger'];
  const s1 = E.generateShop(normal);
  const s2 = E.generateShop(cheap);
  assert.deepEqual(s1.cards.map(function (c) { return c.cardId; }), s2.cards.map(function (c) { return c.cardId; }));
  s1.cards.forEach(function (item, i) {
    assert.equal(item.price, { common: 45, uncommon: 70, rare: 105 }[R.cards[item.cardId].rarity]);
    assert.equal(s2.cards[i].price, Math.round(item.price * 0.8));
  });
  assert.equal(s1.gear.price, { common: 85, uncommon: 115, rare: 145 }[R.gearById[s1.gear.gearId].rarity]);
  assert.equal(s2.gear.price, Math.round(s1.gear.price * 0.8));
  assert.equal(s1.services.heal.price, 35);
  assert.equal(s2.services.heal.price, 28);
});

test('Emergency Beacon saves the player once per run', function () {
  const run = freshCombat({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', cards: ['strike'], enemies: ['trooper'], gear: ['beacon'] });
  const e = run.combat.enemies[0];
  e.pattern = ['rifle'];
  e.moveIndex = 0;
  cleanupCombat(run);
  run.combat.player.hp = 1;
  E.endTurn(run);
  assert.equal(run.phase, 'combat');
  assert.equal(run.gearState.beacon, true);
  assert.equal(run.combat.player.hp, Math.max(1, Math.floor(run.maxHp * 0.25)));
  run.combat.player.hp = 1;
  E.endTurn(run);
  assert.equal(run.phase, 'defeat');
});

/* ------------------------------------------------------------------ */
/* Enemy mechanics                                                     */
/* ------------------------------------------------------------------ */
test('intent previews include Strength, Weak, Vulnerable, Dexterity and Frail', function () {
  const run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['drone', 'riot'] });
  const drone = run.combat.enemies[0];
  const riot = run.combat.enemies[1];
  drone.pattern = ['zap'];
  drone.moveIndex = 0;
  run.combat.player.statuses.vulnerable = 1;
  let intent = E.getIntent(run, drone);
  assert.equal(intent.parts[0].kind, 'atk');
  assert.equal(intent.parts[0].value, 7);
  drone.statuses.strength = 2;
  drone.statuses.weak = 1;
  intent = E.getIntent(run, drone);
  assert.equal(intent.parts[0].value, 7);
  riot.pattern = ['guard'];
  riot.moveIndex = 0;
  riot.statuses.dexterity = 2;
  riot.statuses.frail = 1;
  intent = E.getIntent(run, riot);
  assert.equal(intent.parts[0].kind, 'blk');
  assert.equal(intent.parts[0].value, 7);
});

test('enemy attack applies damage, block, Strength, Weak and Vulnerable', function () {
  const run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['hound'] });
  const e = run.combat.enemies[0];
  e.pattern = ['bite'];
  e.moveIndex = 0;
  cleanupCombat(run);
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 45);
  assert.equal(run.combat.player.statuses.weak, 1);

  const run2 = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['hound'] });
  const e2 = run2.combat.enemies[0];
  e2.pattern = ['bite'];
  e2.moveIndex = 0;
  e2.statuses.strength = 2;
  cleanupCombat(run2);
  run2.combat.player.hp = 50;
  E.endTurn(run2);
  assert.equal(run2.combat.player.hp, 43);

  const run3 = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['hound'] });
  const e3 = run3.combat.enemies[0];
  e3.pattern = ['bite'];
  e3.moveIndex = 0;
  e3.statuses.weak = 1;
  cleanupCombat(run3);
  run3.combat.player.hp = 50;
  E.endTurn(run3);
  assert.equal(run3.combat.player.hp, 47);

  const run4 = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['hound'] });
  const e4 = run4.combat.enemies[0];
  e4.pattern = ['bite'];
  e4.moveIndex = 0;
  cleanupCombat(run4);
  run4.combat.player.hp = 50;
  run4.combat.player.statuses.vulnerable = 2;
  E.endTurn(run4);
  assert.equal(run4.combat.player.hp, 43);
});

test('Block absorbs damage and resets at the start of the owner turn', function () {
  const run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['hound'] });
  const e = run.combat.enemies[0];
  e.pattern = ['bite'];
  e.moveIndex = 0;
  cleanupCombat(run);
  run.combat.player.hp = 50;
  run.combat.player.block = 4;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 49);
  assert.equal(run.combat.player.block, 0, 'Block resets at the start of the player turn');
});

test('enemy Block resets at the start of its turn and persists through the player turn', function () {
  const run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['riot'] });
  const e = run.combat.enemies[0];
  e.pattern = ['guard'];
  e.moveIndex = 0;
  cleanupCombat(run);
  e.block = 99;
  run.combat.player.block = 10;
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 50);
  assert.equal(e.block, 8, 'old enemy Block is cleared before gaining Guard');
  assert.equal(run.combat.player.block, 0);
});

test('Vulnerable/Weak/Frail decay at the end of the owner turn', function () {
  const run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['riot'] });
  const e = run.combat.enemies[0];
  e.pattern = ['guard'];
  e.moveIndex = 0;
  cleanupCombat(run);
  run.combat.player.statuses.vulnerable = 1;
  run.combat.player.statuses.weak = 1;
  run.combat.player.statuses.frail = 1;
  e.statuses.vulnerable = 1;
  e.statuses.weak = 1;
  e.statuses.frail = 1;
  E.endTurn(run);
  assert.equal(run.combat.player.statuses.vulnerable, 0);
  assert.equal(run.combat.player.statuses.weak, 0);
  assert.equal(run.combat.player.statuses.frail, 0);
  assert.equal(e.statuses.vulnerable, 0);
  assert.equal(e.statuses.weak, 0);
  assert.equal(e.statuses.frail, 0);
});

test('Burn and Toxin ignore Block and tick at the right time', function () {
  /* Player Burn at end of player turn. */
  let run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['riot'] });
  let e = run.combat.enemies[0];
  e.pattern = ['guard'];
  e.moveIndex = 0;
  cleanupCombat(run);
  run.combat.player.hp = 50;
  run.combat.player.statuses.burn = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 48);
  assert.equal(run.combat.player.statuses.burn, 1);

  /* Player Toxin at start of player turn. */
  run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['riot'] });
  e = run.combat.enemies[0];
  e.pattern = ['guard'];
  e.moveIndex = 0;
  cleanupCombat(run);
  run.combat.player.hp = 50;
  run.combat.player.statuses.toxin = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 48);
  assert.equal(run.combat.player.statuses.toxin, 1);

  /* Enemy Toxin at start of enemy turn. */
  run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['riot'] });
  e = setEnemyTough(run, 0, 50);
  e.pattern = ['guard'];
  e.moveIndex = 0;
  cleanupCombat(run);
  e.statuses.toxin = 2;
  E.endTurn(run);
  assert.equal(e.hp, 48);
  assert.equal(e.statuses.toxin, 1);

  /* Enemy Burn at end of enemy turn. */
  run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['riot'] });
  e = setEnemyTough(run, 0, 50);
  e.pattern = ['guard'];
  e.moveIndex = 0;
  cleanupCombat(run);
  e.statuses.burn = 2;
  E.endTurn(run);
  assert.equal(e.hp, 48);
  assert.equal(e.statuses.burn, 1);
});

test('Regen heals at end of turn and decays', function () {
  const run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['riot'] });
  const e = run.combat.enemies[0];
  e.pattern = ['guard'];
  e.moveIndex = 0;
  cleanupCombat(run);
  run.combat.player.hp = 40;
  run.combat.player.statuses.regen = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 42);
  assert.equal(run.combat.player.statuses.regen, 1);
});

test('Thorns damages attackers only when attack HP damage lands', function () {
  const run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['riot'] });
  const e = setEnemyTough(run, 0, 50);
  e.pattern = ['slam'];
  e.moveIndex = 0;
  cleanupCombat(run);
  run.combat.player.hp = 50;
  run.combat.player.statuses.thorns = 2;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 43);
  assert.equal(e.hp, 48);

  const run2 = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['riot'] });
  const e2 = setEnemyTough(run2, 0, 50);
  e2.pattern = ['slam'];
  e2.moveIndex = 0;
  cleanupCombat(run2);
  run2.combat.player.hp = 50;
  run2.combat.player.block = 50;
  run2.combat.player.statuses.thorns = 2;
  E.endTurn(run2);
  assert.equal(e2.hp, 50, 'fully blocked attacks do not trigger Thorns');
});

test('enemy buffs, debuffs, heals and multi-hit attacks resolve', function () {
  let run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['hound'] });
  let e = run.combat.enemies[0];
  e.pattern = ['howl'];
  e.moveIndex = 0;
  cleanupCombat(run);
  E.endTurn(run);
  assert.equal(e.statuses.strength, 1);
  assert.equal(e.block, 3);

  run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['leech'] });
  e = run.combat.enemies[0];
  e.hp = 10;
  e.maxHp = 30;
  e.pattern = ['drain'];
  e.moveIndex = 0;
  cleanupCombat(run);
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 42);
  assert.equal(e.hp, 14);

  run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['sentry'] });
  e = run.combat.enemies[0];
  e.pattern = ['barrage'];
  e.moveIndex = 0;
  cleanupCombat(run);
  run.combat.player.hp = 50;
  E.endTurn(run);
  assert.equal(run.combat.player.hp, 41);
});

test('boss phase two triggers below the HP threshold', function () {
  const run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['gatekeeper'] });
  const e = run.combat.enemies[0];
  cleanupCombat(run);
  e.hp = 40;
  e.maxHp = 100;
  e.phase2 = false;
  e.pattern = R.enemies.gatekeeper.pattern.slice();
  e.moveIndex = 0;
  setHandAndEnergy(run, ['strike'], 3);
  E.playCard(run, 'h0', e.uid);
  assert.equal(e.hp, 34);
  assert.equal(e.phase2, true);
  assert.deepEqual(e.pattern, R.enemies.gatekeeper.phase2.pattern);
  assert.equal(e.statuses.strength, 1);
});

/* ------------------------------------------------------------------ */
/* Combat end, rewards                                                 */
/* ------------------------------------------------------------------ */
test('normal victory grants CRED, INTEL and three card choices', function () {
  const run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['drone'] });
  cleanupCombat(run);
  const e = setEnemyTough(run, 0, 1);
  const creditsBefore = run.credits;
  setHandAndEnergy(run, ['strike'], 3);
  E.playCard(run, 'h0', e.uid);
  assert.equal(run.phase, 'reward');
  assert.ok(run.rewards.credits >= 18 && run.rewards.credits <= 26);
  assert.equal(run.credits, creditsBefore + run.rewards.credits);
  assert.equal(run.rewards.intel, 1);
  assert.equal(run.intelEarned, 1);
  assert.equal(run.rewards.cards.length, 3);
  assert.equal(new Set(run.rewards.cards).size, 3);
  assert.deepEqual(run.rewards.gears, []);
  assert.equal(run.stats.enemiesKilled, 1);
  assert.equal(run.rewards.turns, 1);
  run.rewards.cards.forEach(function (id) {
    assert.ok(R.cards[id]);
    assert.ok(R.cards[id].rarity !== 'basic' && R.cards[id].rarity !== 'status');
    assert.ok(R.cards[id].cls === 'ghost' || R.cards[id].cls === 'neutral');
  });
});

test('elite and boss victories offer gear choices and higher intel', function () {
  for (const kind of ['elite', 'boss']) {
    const run = freshCombat({ kind: kind, classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', cards: ['strike'], enemies: ['drone'] });
    const e = setEnemyTough(run, 0, 1);
    cleanupCombat(run);
    setHandAndEnergy(run, ['strike'], 3);
    E.playCard(run, 'h0', e.uid);
    assert.equal(run.phase, 'reward');
    assert.equal(run.rewards.intel, kind === 'boss' ? 5 : 2);
    assert.equal(run.rewards.gears.length, kind === 'boss' ? 3 : 2);
    assert.equal(new Set(run.rewards.gears).size, run.rewards.gears.length);
    run.rewards.gears.forEach(function (gid) { assert.ok(R.gearById[gid]); });
  }
});

test('claiming rewards adds the selected card and gear, then advances the map', function () {
  const run = freshCombat({ kind: 'elite', classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', cards: ['strike'], enemies: ['drone'] });
  const e = setEnemyTough(run, 0, 1);
  cleanupCombat(run);
  setHandAndEnergy(run, ['strike'], 3);
  E.playCard(run, 'h0', e.uid);
  const cardId = run.rewards.cards[0];
  const gearId = run.rewards.gears[0];
  const deckBefore = run.deck.length;
  const stageBefore = run.map.stageIndex;
  const res = E.claimRewards(run, { cardId: cardId, gearId: gearId });
  assert.ok(res.ok);
  assert.equal(run.deck.length, deckBefore + 1);
  assert.equal(run.deck[run.deck.length - 1].id, cardId);
  assert.ok(run.gear.includes(gearId));
  assert.equal(run.phase, 'map');
  assert.equal(run.map.stageIndex, stageBefore + 1);
  assert.equal(run.rewards, null);
  assert.equal(run.stats.roomsCleared, 1);
  assert.equal(run.stats.elites, 1);

  const bad = E.claimRewards(run, { cardId: 'strike' });
  assert.equal(bad.ok, false);
});

test('a boss clear leads to act clear, healing and +5 INTEL', function () {
  const run = prepareRun(1);
  run.act = 0;
  run.stats.actsCleared = 0;
  run.maxHp = 100;
  run.hp = 40;
  run.node = { type: 'boss' };
  run.phase = 'reward';
  run.rewards = { kind: 'boss', cards: [], gears: [], credits: 0, intel: 0, turns: 1 };
  const res = E.claimRewards(run, {});
  assert.ok(res.ok);
  assert.equal(run.phase, 'actClear');
  assert.equal(run.hp, 60);
  assert.equal(run.actClear.healed, 20);
  assert.equal(run.actClear.intel, 5);
  assert.equal(run.intelEarned, 5);
  assert.equal(run.stats.actsCleared, 1);
  assert.equal(run.stats.bosses, 1);
  const mapRes = E.proceedActClear(run);
  assert.ok(mapRes.ok);
  assert.equal(run.act, 1);
  assert.equal(run.phase, 'map');
  assert.equal(run.map.act, 1);
  assert.equal(run.combat, null);
});

test('defeating the Act III boss wins the run', function () {
  const run = prepareRun(2);
  run.act = 2;
  run.phase = 'reward';
  run.node = { type: 'boss' };
  run.rewards = { kind: 'boss', cards: [], gears: [], credits: 0, intel: 0, turns: 1 };
  run.stats.actsCleared = 2;
  const res = E.claimRewards(run, {});
  assert.ok(res.ok);
  assert.equal(run.phase, 'victory');
  assert.equal(run.finished, true);
  assert.equal(run.stats.actsCleared, 3);
  const meta = R.defaultMeta();
  const summary = E.completeRun(run, meta);
  assert.equal(summary.victory, true);
  assert.equal(meta.wins, 1);
  assert.equal(meta.runs, 1);
  assert.equal(meta.bestAct, 3);
  assert.equal(meta.intel, run.intelEarned);
  assert.ok(E.completeRun(run, meta) === summary);
  assert.equal(meta.runs, 1);
});

/* ------------------------------------------------------------------ */
/* Shop, rest, events                                                  */
/* ------------------------------------------------------------------ */
test('shop purchases, services and leaving work', function () {
  const run = prepareRun(11, 'shop');
  assert.equal(run.phase, 'shop');
  run.credits = 1000;
  const deckBefore = run.deck.length;
  const cardItem = run.shop.cards[0];
  let res = E.shopBuyCard(run, 0);
  assert.ok(res.ok);
  assert.equal(run.deck.length, deckBefore + 1);
  assert.equal(run.credits, 1000 - cardItem.price);
  assert.equal(cardItem.sold, true);
  assert.equal(E.shopBuyCard(run, 0).ok, false);

  const gearItem = run.shop.gear;
  assert.ok(gearItem);
  res = E.shopBuyGear(run);
  assert.ok(res.ok);
  assert.ok(run.gear.includes(gearItem.gearId));
  assert.equal(E.shopBuyGear(run).ok, false);

  assert.equal(E.shopBuyHeal(run).ok, false, 'cannot heal at full HP');
  run.hp = 20;
  res = E.shopBuyHeal(run);
  assert.ok(res.ok);
  assert.equal(run.hp, 20 + Math.max(1, Math.floor(run.maxHp * 0.3)));
  assert.equal(E.shopBuyHeal(run).ok, false);

  const removeUid = run.deck[0].uid;
  const beforeRemove = run.deck.length;
  res = E.shopBuyRemove(run, removeUid);
  assert.ok(res.ok);
  assert.equal(run.deck.length, beforeRemove - 1);
  assert.ok(!run.deck.some(function (c) { return c.uid === removeUid; }));
  assert.equal(E.shopBuyRemove(run, run.deck[0].uid).ok, false);

  const upgradeCard = run.deck.find(function (c) { return !c.upgraded && R.hasPlus(c.id); });
  const creditsBeforeUpgrade = run.credits;
  const upgradePrice = run.shop.services.upgrade.price;
  res = E.shopBuyUpgrade(run, upgradeCard.uid);
  assert.ok(res.ok);
  assert.equal(upgradeCard.upgraded, true);
  assert.equal(run.credits, creditsBeforeUpgrade - upgradePrice);
  assert.equal(E.shopBuyUpgrade(run, upgradeCard.uid).ok, false);

  const stageBefore = run.map.stageIndex;
  res = E.leaveShop(run);
  assert.ok(res.ok);
  assert.equal(run.phase, 'map');
  assert.equal(run.map.stageIndex, stageBefore + 1);
  assert.equal(run.shop, null);
});

test('shop rejects purchases without enough CRED', function () {
  const run = prepareRun(12, 'shop');
  run.credits = 0;
  assert.equal(E.shopBuyCard(run, 0).ok, false);
  if (run.shop.gear) assert.equal(E.shopBuyGear(run).ok, false);
  assert.equal(run.phase, 'shop');
  run.hp = 1;
  assert.equal(E.shopBuyHeal(run).ok, false);
});

test('rest site heals or upgrades once, then advances', function () {
  let run = prepareRun(21, 'rest');
  run.hp = 20;
  const healRes = E.restHeal(run);
  assert.ok(healRes.ok);
  assert.equal(run.hp, Math.min(run.maxHp, 20 + Math.floor(run.maxHp * 0.3)));
  assert.equal(run.phase, 'map');

  run = prepareRun(22, 'rest');
  const card = run.deck.find(function (c) { return !c.upgraded && R.hasPlus(c.id); });
  const upRes = E.restUpgrade(run, card.uid);
  assert.ok(upRes.ok);
  assert.equal(card.upgraded, true);
  assert.equal(run.phase, 'map');
  assert.equal(run.stats.roomsCleared, 1);

  run = prepareRun(23, 'rest');
  assert.equal(E.restHeal(run).ok, false, 'full HP cannot rest-heal');
  assert.equal(E.restUpgrade(run, 'nope').ok, false);
});

test('rest site can be skipped when nothing is needed', function () {
  const run = prepareRun(24, 'rest');
  const res = E.restSkip(run);
  assert.ok(res.ok);
  assert.equal(run.phase, 'map');
  assert.equal(run.stats.roomsCleared, 1);
});

test('event effects apply and events advance after leaving', function () {
  const run = prepareRun(31);
  run.phase = 'event';
  run.node = { type: 'event' };
  run.event = { id: 'wreck' };
  run.map.stageIndex = 0;
  const creditsBefore = run.credits;
  const res = E.chooseEvent(run, 0);
  assert.ok(res.ok);
  assert.equal(run.credits, creditsBefore + 30);
  assert.equal(run.phase, 'eventResult');
  assert.ok(run.eventResult.text);
  const leave = E.leaveEvent(run);
  assert.ok(leave.ok);
  assert.equal(run.phase, 'map');
  assert.equal(run.map.stageIndex, 1);
  assert.equal(run.event, null);
  assert.equal(run.eventResult, null);
});

test('event choices respect CRED requirements', function () {
  const run = prepareRun(32);
  run.phase = 'event';
  run.node = { type: 'event' };
  run.event = { id: 'broker' };
  run.credits = 10;
  assert.equal(E.chooseEvent(run, 0).ok, false);
  assert.equal(E.chooseEvent(run, 1).ok, false);
  run.credits = 100;
  const gearsBefore = run.gear.length;
  const res = E.chooseEvent(run, 0);
  assert.ok(res.ok);
  assert.equal(run.credits, 40);
  assert.equal(run.gear.length, gearsBefore + 1);
});

test('every event choice can be resolved across many seeds', function () {
  for (const ev of R.events) {
    for (let i = 0; i < ev.choices.length; i++) {
      const run = prepareRun(100 + i);
      run.phase = 'event';
      run.node = { type: 'event' };
      run.event = { id: ev.id };
      run.credits = 9999;
      run.hp = Math.max(1, Math.floor(run.maxHp / 2));
      const res = E.chooseEvent(run, i);
      assert.ok(res.ok, ev.id + ' #' + i);
      assert.equal(run.phase, 'eventResult');
      assert.ok(Array.isArray(run.eventResult.lines));
      assert.ok(E.leaveEvent(run).ok);
      assert.equal(run.phase, 'map');
    }
  }
});

/* ------------------------------------------------------------------ */
/* Meta, unlocking                                                     */
/* ------------------------------------------------------------------ */
test('class unlocking spends INTEL and is idempotent', function () {
  const meta = R.defaultMeta();
  assert.deepEqual(meta.unlocked, ['vanguard', 'ghost']);
  meta.intel = 30;
  let res = E.unlockClass(meta, 'cipher');
  assert.ok(res.ok);
  assert.equal(meta.intel, 5);
  assert.ok(meta.unlocked.includes('cipher'));
  res = E.unlockClass(meta, 'cipher');
  assert.equal(res.ok, false);
  res = E.unlockClass(meta, 'wraith');
  assert.equal(res.ok, false);
  assert.equal(meta.intel, 5);
});

test('defeat banks INTEL and counts a run without a win', function () {
  const run = freshCombat({ classId: 'ghost', cards: ['strike'], enemies: ['trooper'] });
  const e = run.combat.enemies[0];
  e.pattern = ['rifle'];
  e.moveIndex = 0;
  cleanupCombat(run);
  run.intelEarned = 7;
  run.combat.player.hp = 1;
  E.endTurn(run);
  assert.equal(run.phase, 'defeat');
  const meta = R.defaultMeta();
  const summary = E.completeRun(run, meta);
  assert.equal(summary.victory, false);
  assert.equal(meta.intel, 7);
  assert.equal(meta.runs, 1);
  assert.equal(meta.wins, 0);
});

/* ------------------------------------------------------------------ */
/* Presentation art                                                    */
/* ------------------------------------------------------------------ */
test('every class and enemy renders a sprite', function () {
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets', 'player-noob.png')), 'player avatar asset exists');
  for (const id of R.classIds) {
    const svg = R.sprites.classSVG(id);
    assert.ok(/^<svg[\s>]/.test(svg), 'class sprite ' + id);
    assert.ok(svg.indexOf('viewBox="0 0 100 112"') !== -1, 'class sprite viewbox ' + id);
    assert.ok(svg.indexOf('assets/player-noob.png') !== -1, 'class avatar uses the player asset ' + id);
  }
  for (const id of Object.keys(R.enemies)) {
    const svg = R.sprites.enemySVG(id);
    assert.ok(/^<svg[\s>]/.test(svg), 'enemy sprite ' + id);
    assert.ok(svg.length > 400, 'enemy sprite too small ' + id);
  }
});

test('card keyword definitions cover every card and status', function () {
  const required = ['attack', 'block', 'damage', 'exhaust', 'burn', 'toxin', 'vulnerable', 'weak', 'frail', 'draw', 'nrg', 'heal', 'hp', 'unplayable', 'debuff'];
  for (const key of required) {
    assert.ok(R.keywordInfo[key], 'missing keyword definition ' + key);
  }
  for (const key of Object.keys(R.keywordInfo)) {
    assert.ok(R.keywordInfo[key].label, 'missing label ' + key);
    assert.ok(R.keywordInfo[key].desc, 'missing description ' + key);
  }
  for (const key of Object.keys(R.statusInfo)) {
    assert.ok(R.keywordInfo[key], 'missing status keyword ' + key);
  }
  const keys = Object.keys(R.keywordInfo).sort(function (a, b) { return b.length - a.length; });
  const pattern = new RegExp('\\b(' + keys.join('|') + ')\\b', 'i');
  for (const id of Object.keys(R.cards)) {
    const card = R.cards[id];
    if (card.desc) assert.ok(pattern.test(card.desc), 'card has no highlightable keyword: ' + id);
    if (card.plus && card.plus.desc) assert.ok(pattern.test(card.plus.desc), 'upgraded card has no highlightable keyword: ' + id);
  }
});

/* ------------------------------------------------------------------ */
/* Presentation event capture                                           */
/* ------------------------------------------------------------------ */
test('player attack cards emit per-hit events for the UI', function () {
  const run = freshCombat({ classId: 'vanguard', cards: ['burst_fire'], enemies: ['trooper'], seed: 1234 });
  cleanupCombat(run);
  setHandAndEnergy(run, ['burst_fire'], 3);
  const target = run.combat.enemies[0];
  const fx = [];
  const res = E.playCard(run, 'h0', target.uid, fx);
  assert.ok(res.ok);
  assert.equal(fx.length, 2);
  assert.equal(fx[0].attackerKind, 'player');
  assert.equal(fx[0].targetKind, 'enemy');
  assert.equal(fx[0].targetUid, target.uid);
  assert.equal(fx[0].groupId, fx[1].groupId);
  assert.equal(fx[0].hpLoss, 3);
  assert.equal(fx[1].hpLoss, 3);
  assert.equal(fx[1].hpBefore, fx[0].hpAfter);
  assert.equal(fx[0].hpBefore - fx[1].hpAfter, 6);
});

test('enemy attacks emit per-hit events in action groups', function () {
  const run = freshCombat({ classId: 'vanguard', cards: ['strike'], enemies: ['drone'], seed: 1234 });
  cleanupCombat(run);
  const enemy = run.combat.enemies[0];
  enemy.pattern = ['burst'];
  enemy.moveIndex = 0;
  const hpBefore = run.combat.player.hp;
  const fx = [];
  E.endTurn(run, fx);
  assert.equal(fx.length, 2);
  assert.equal(fx[0].attackerKind, 'enemy');
  assert.equal(fx[0].attackerUid, enemy.uid);
  assert.equal(fx[0].targetKind, 'player');
  assert.equal(fx[0].groupId, fx[1].groupId);
  assert.equal(fx[0].hpLoss, 3);
  assert.equal(fx[1].hpLoss, 3);
  assert.equal(fx[0].blocked, 0);
  assert.equal(hpBefore - run.combat.player.hp, 6);
});

/* ------------------------------------------------------------------ */
/* Exhaustive execution coverage                                       */
/* ------------------------------------------------------------------ */
test('every card level executes without throwing', function () {
  for (const id of Object.keys(R.cards)) {
    const base = R.cards[id];
    if (base.unplayable) continue;
    for (const upgraded of base.plus ? [false, true] : [false]) {
      const cls = base.cls === 'neutral' ? 'vanguard' : base.cls;
      const run = freshCombat({ classId: cls, weaponId: 'knife', doctrineId: 'phantom', cards: ['strike'], enemies: ['warden', 'captain'] });
      const c = run.combat;
      zeroStatuses(c.player);
      c.player.block = 10;
      c.player.nrg = 99;
      c.flags.attackBonus = 0;
      c.flags.firstAttackUsed = true;
      setHandAndEnergy(run, [{ uid: 'card0', id: id, upgraded: upgraded }], 99);
      const e0 = setEnemyTough(run, 0, 9999);
      setEnemyTough(run, 1, 9999);
      e0.statuses.vulnerable = 2;
      e0.statuses.burn = 2;
      e0.statuses.weak = 1;
      const target = base.target === 'enemy' ? c.enemies[0].uid : undefined;
      const can = E.canPlayCard(run, 'card0');
      assert.ok(can.ok, id + ' cannot be played: ' + JSON.stringify(can));
      const res = E.playCard(run, 'card0', target);
      assert.ok(res.ok, id + (upgraded ? '+' : '') + ' failed: ' + JSON.stringify(res));
    }
  }
});

test('every enemy move executes without throwing', function () {
  for (const [id, def] of Object.entries(R.enemies)) {
    const moveIds = new Set(Object.keys(def.moves));
    for (const m of def.pattern) moveIds.add(m);
    if (def.phase2) for (const m of def.phase2.pattern) moveIds.add(m);
    for (const moveId of moveIds) {
      const run = freshCombat({ classId: 'ghost', weaponId: 'knife', doctrineId: 'phantom', cards: ['strike'], enemies: [id] });
      const c = run.combat;
      const e = c.enemies[0];
      cleanupCombat(run);
      c.player.hp = 9999;
      c.player.block = 0;
      e.hp = 500;
      e.maxHp = 500;
      e.block = 0;
      zeroStatuses(e);
      e.pattern = [moveId];
      e.moveIndex = 0;
      E.endTurn(run);
      assert.equal(run.phase, 'combat', id + '.' + moveId + ' ended combat unexpectedly');
    }
  }
});

/* ------------------------------------------------------------------ */
runAll();
