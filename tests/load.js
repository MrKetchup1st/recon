'use strict';
/* Shared test harness for RECON. Loads the browser scripts into Node's global. */
const path = require('path');

for (const file of ['util.js', 'enemies.js', 'content.js', 'actions.js', 'engine.js', 'sprites.js']) {
  require(path.join(__dirname, '..', 'js', file));
}

const R = globalThis.Recon;
const E = R.engine;

function freshCombat(opts) {
  opts = opts || {};
  const run = E.createRun({
    classId: opts.classId || 'vanguard',
    weaponId: opts.weaponId || 'knife',
    doctrineId: opts.doctrineId || 'phantom',
    seed: opts.seed != null ? opts.seed : 1234,
    now: 0
  });
  run.gear = (opts.gear || []).slice();
  run.gearState = {};
  run.node = { type: opts.kind || 'combat' };
  E.startCombat(run, opts.kind || 'combat', opts.enemies || ['nooblet']);
  return run;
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

module.exports = { R: R, E: E, freshCombat: freshCombat, zeroStatuses: zeroStatuses, setEnemyTough: setEnemyTough };
