'use strict';
/* Shared test harness for RECON. Loads the browser scripts into Node's global. */
const path = require('path');

for (const file of ['util.js', 'cards.js', 'enemies.js', 'content.js', 'engine.js', 'sprites.js']) {
  require(path.join(__dirname, '..', 'js', file));
}

const R = globalThis.Recon;
const E = R.engine;

function freshCombat(opts) {
  opts = opts || {};
  const cards = opts.cards || ['strike'];
  const run = E.createRun({
    classId: opts.classId || 'vanguard',
    weaponId: opts.weaponId || 'knife',
    doctrineId: opts.doctrineId || 'phantom',
    seed: opts.seed != null ? opts.seed : 1234,
    now: 0
  });
  run.deck = cards.map(function (c, i) {
    const id = typeof c === 'string' ? c : c.id;
    const up = typeof c === 'string' ? false : !!c.upgraded;
    return { uid: 'd' + i, id: id, upgraded: up };
  });
  run.gear = (opts.gear || []).slice();
  run.gearState = {};
  run.nextUid = 1000;
  run.node = { type: opts.kind || 'combat' };
  E.startCombat(run, opts.kind || 'combat', opts.enemies || ['drone']);
  return run;
}

function setHand(run, cards) {
  run.combat.player.hand = cards.map(function (c, i) {
    if (typeof c === 'string') return { uid: 'h' + i, id: c, upgraded: false };
    return { uid: c.uid || ('h' + i), id: c.id, upgraded: !!c.upgraded };
  });
}

function zeroStatuses(unit) {
  unit.statuses = E.emptyStatuses();
}

function setEnemyTough(run, index, hp) {
  const e = run.combat.enemies[index];
  e.hp = hp == null ? 9999 : hp;
  e.maxHp = e.hp;
  e.alive = true;
  e.block = 0;
  zeroStatuses(e);
  return e;
}

module.exports = { R: R, E: E, freshCombat: freshCombat, setHand: setHand, zeroStatuses: zeroStatuses, setEnemyTough: setEnemyTough };
