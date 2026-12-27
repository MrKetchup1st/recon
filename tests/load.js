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

/* Clear one-shot start state and player statuses so a test can check exactly
 * one mechanic. Class defense is left in place: use a class without defense
 * (or pass opts.defense) when checking raw incoming damage. */
function quietCombat(run, opts) {
  opts = opts || {};
  const c = run.combat;
  c.player.block = opts.block != null ? opts.block : 0;
  zeroStatuses(c.player);
  c.flags.firstHitUsed = opts.firstHitUsed != null ? opts.firstHitUsed : true;
  if (opts.defense != null) c.player.defense = opts.defense;
}

module.exports = {
  R: R,
  E: E,
  freshCombat: freshCombat,
  quietCombat: quietCombat,
  zeroStatuses: zeroStatuses,
  setEnemyTough: setEnemyTough
};
