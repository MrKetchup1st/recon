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
    affinityId: opts.affinityId || 'none',
    doctrineId: opts.doctrineId || 'training_wheel',
    starterCardId: opts.starterCardId,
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

/* Clear one-shot start state, per-turn move state and player statuses so a
 * test can check exactly one mechanic. Class defense is left in place: use a
 * class without defense (or pass opts.defense) when checking raw incoming
 * damage.
 *
 * SP is filled to the cap by default so a single-action test can pay any
 * action's spCost. Pass opts.sp when the SP budget itself matters. Pass
 * opts.moves to pre-load the two-move counter (default 0). */
function quietCombat(run, opts) {
  opts = opts || {};
  const c = run.combat;
  c.player.block = opts.block != null ? opts.block : 0;
  zeroStatuses(c.player);
  c.flags.firstHitUsed = opts.firstHitUsed != null ? opts.firstHitUsed : true;
  c.player.sp = opts.sp != null ? opts.sp : E.MAX_SP;
  c.player.maxSp = E.MAX_SP;
  c.movesThisTurn = opts.moves != null ? opts.moves : 0;
  if (opts.defense != null) c.player.defense = opts.defense;
}

/* Clear the per-turn move counter (and optionally set SP) without running an
 * enemy turn. Tests that resolve several actions in a row use this when the
 * mechanic under test depends on statuses that would decay on a real endTurn.
 * Engine rules that involve ending a turn should still call E.endTurn. */
function resetTurn(run, opts) {
  opts = opts || {};
  const c = run.combat;
  if (!c) return;
  c.movesThisTurn = opts.moves != null ? opts.moves : 0;
  if (opts.sp != null) c.player.sp = opts.sp;
}

module.exports = {
  R: R,
  E: E,
  freshCombat: freshCombat,
  quietCombat: quietCombat,
  resetTurn: resetTurn,
  zeroStatuses: zeroStatuses,
  setEnemyTough: setEnemyTough
};
