'use strict';
/* RECON — heuristic bot used for fuzzing and rough balance checks.
 * The bot assumes the player performs every action command perfectly:
 * Ball is bounced, Sword and move-card taps hit the green zone, and Dynamite
 * fills to 100%. It also assumes every enemy attack is blocked by resolving
 * the staged enemy turn API: E.beginEnemyTurn, E.enemyTurnPreview,
 * E.enemyTurnStep(..., true/false), and E.finishEnemyTurn. Blocked steps still
 * apply the non-attack parts of a move (debuffs, heals, buffs, blocks).
 * It plays two moves per turn (using owned elite move cards), pays SP costs
 * through the engine and passes the turn when no move is legal. Focus sets the
 * move counter to MAX_MOVES, so the bot ends that turn immediately.
 * Affinities are exercised too: Fire uses Extra Fire on the player before
 * attacking, Poison uses Venom when an enemy is not yet poisoned, and Wind
 * uses Dodge as a safety move when HP is low and an enemy attack is coming.
 * Usage: node tests/sim.js [runsPerClass] [firstSeed]
 */
const { R, E } = require('./load');

function makeBotRng(seed) {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  return function () {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ACTION_OUTCOMES = {
  ball: { bounced: true },
  sword: { perfect: true },
  other: { percent: 100 },
  launcher: {},
  defense_down: {},
  linebounce: {},
  power_stab: { perfect: true },
  rocket_boots: { perfect: true },
  sword_toss: { perfect: true },
  fireball: {},
  focus: {},
  infect: { perfect: true },
  extra_fire: {},
  venom: {},
  dodge: {}
};

function incomingDamage(run) {
  const c = run.combat;
  let total = 0;
  c.enemies.forEach(function (e) {
    if (!e.alive) return;
    const intent = E.getIntent(run, e);
    if (!intent) return;
    intent.parts.forEach(function (p) {
      if (p.kind === 'atk') total += p.value * (p.hits || 1);
    });
  });
  return total;
}

function actionBaseHits(actionId) {
  if (actionId === 'ball') return [1, 1];
  if (actionId === 'sword') return [3];
  if (actionId === 'other') return [4];
  if (actionId === 'launcher') return [2];
  if (actionId === 'linebounce') return [2];
  if (actionId === 'power_stab') return [3];
  if (actionId === 'rocket_boots') return [1];
  if (actionId === 'sword_toss') return [2];
  if (actionId === 'infect') return [2];
  return [];
}

/* Extra value from statuses a card applies beyond its immediate damage. */
function cardStatusValue(actionId, aliveCount) {
  if (actionId === 'rocket_boots') return 2; /* Burn 2 on the target */
  if (actionId === 'infect') return 2; /* Poison 2 on the target */
  if (actionId === 'fireball') return aliveCount * 2; /* Burn 2 on every enemy */
  if (actionId === 'extra_fire') return 3; /* Burn 3 on the next attack */
  if (actionId === 'venom') return aliveCount * 2; /* Poison 2 on every enemy */
  if (actionId === 'dodge') return 0; /* purely defensive; scored by pickAction */
  return 0;
}

/* `firstBonus` is the class first-hit bonus still available to the action. It
 * applies to the first damaging hit only, which this per-target estimate
 * reflects because the caller passes it to the first enemy of an AOE move only. */
function estimateActionDamage(run, actionId, enemy, firstBonus) {
  const c = run.combat;
  const p = c.player;
  let bonus = firstBonus || 0;
  const strength = (p.statuses && p.statuses.strength) || 0;
  const weak = (p.statuses && p.statuses.weak) || 0;
  const vuln = (enemy.statuses && enemy.statuses.vulnerable) || 0;
  const defenseDown = (enemy.statuses && enemy.statuses.defenseDown) || 0;
  const action = R.actions[actionId] || {};
  const pierceBlock = !!action.pierceBlock;
  const pierceDefense = !!action.pierceDefense;
  const defense = enemy.defense || 0;
  let total = 0;
  let block = enemy.block || 0;
  for (const base of actionBaseHits(actionId)) {
    let amount = base + strength + bonus;
    bonus = 0;
    if (weak > 0) amount = Math.floor(amount * 0.75);
    if (vuln > 0) amount = Math.floor(amount * 1.5);
    if (defenseDown > 0) amount += 1;
    if (defense > 0 && !pierceDefense) amount = Math.max(0, amount - defense);
    const absorbed = pierceBlock ? 0 : Math.min(block, amount);
    if (!pierceBlock) block -= absorbed;
    total += amount - absorbed;
  }
  return Math.max(0, total);
}

function pickAction(run) {
  const c = run.combat;
  const alive = c.enemies.filter(function (e) { return e.alive; });
  if (!alive.length) return null;

  const cls = R.classes[run.classId];
  const p = c.player;
  const firstBonus = c.flags.firstHitUsed ? 0 : (cls.firstHitBonus || 0);
  const incoming = incomingDamage(run);

  /* Poison affinity: Venom whenever any living enemy is not already poisoned. */
  if (E.canUseAction(run, 'venom').ok &&
      alive.some(function (e) { return !(e.statuses && e.statuses.poison > 0); })) {
    return { actionId: 'venom', targetUid: null, score: 9998 };
  }
  /* Fire affinity: put Extra Fire on the player before an attack. It does not
   * use a move, so only the remaining attack move budget matters. */
  if (E.canUseAction(run, 'extra_fire').ok &&
      (c.movesThisTurn || 0) < E.MAX_MOVES &&
      !(p.statuses && p.statuses.extraFire > 0)) {
    return { actionId: 'extra_fire', targetUid: 'player', score: 9997 };
  }
  /* Wind affinity: Dodge is a safety move when the player is hurt or the
   * incoming attack would finish them. */
  if (E.canUseAction(run, 'dodge').ok &&
      !(p.statuses && p.statuses.dodge > 0) &&
      incoming > 0 && (p.hp <= run.maxHp * 0.6 || p.hp <= incoming)) {
    return { actionId: 'dodge', targetUid: 'player', score: 9996 };
  }

  /* Cipher opens with Defense Down whenever any enemy is not yet marked. */
  if (run.classId === 'cipher' && E.canUseAction(run, 'defense_down').ok &&
      alive.some(function (e) { return !(e.statuses && e.statuses.defenseDown > 0); })) {
    return { actionId: 'defense_down', targetUid: alive[0].uid, score: 9999 };
  }

  let best = null;
  for (const actionId of Object.keys(ACTION_OUTCOMES)) {
    if (actionId === 'defense_down') continue;
    /* Affinity strategies are selected by their dedicated heuristics above. */
    if (R.actions[actionId].affinity) continue;
    if (!E.canUseAction(run, actionId).ok) continue;
    if (actionId === 'linebounce') {
      /* AOE: value the whole formation, and prefer finishing blows. */
      let total = 0;
      let kills = 0;
      alive.forEach(function (enemy, index) {
        const dmg = estimateActionDamage(run, actionId, enemy, index === 0 ? firstBonus : 0);
        total += dmg;
        if (dmg >= enemy.hp) kills += 1;
      });
      const score = total * 100 + kills * 50;
      if (!best || score > best.score) {
        best = { actionId: actionId, targetUid: alive[0].uid, score: score };
      }
      continue;
    }
    const targets = E.eligibleTargets(run, actionId);
    for (const enemy of targets) {
      const dmg = estimateActionDamage(run, actionId, enemy, firstBonus);
      /* Rocket Boots/Burn, Infect/Poison and Fireball/Burn add chip value. */
      const value = dmg + cardStatusValue(actionId, alive.length);
      const score = value * 100 - Math.min(enemy.hp, value) * 20 - (enemy.hp - value > 0 ? 0 : 5);
      if (!best || score > best.score) {
        best = { actionId: actionId, targetUid: enemy.uid, score: score };
      }
    }
  }
  return best;
}

/* Resolve the enemy turn with every attack perfectly blocked. Non-attack
 * actions have no block window (hasAttack false), so their block flag is false.
 * E.endTurn remains an atomic unblocked path and is intentionally not used. */
function chooseRevive(run) {
  const res = E.resolveReviveChoice(run, true);
  if (!res.ok) throw new Error('resolveReviveChoice failed: ' + res.error);
}

function playEnemyTurn(run) {
  const c = run.combat;
  if (run.phase !== 'combat' || !c) return;
  const begin = E.beginEnemyTurn(run);
  if (!begin.ok) throw new Error('beginEnemyTurn failed: ' + begin.error);
  if (run.phase === 'combat' && c.pendingRevive) {
    chooseRevive(run);
    return;
  }
  for (const enemy of c.enemies.slice()) {
    if (run.phase !== 'combat') break;
    if (!enemy.alive) continue;
    if (c.player.hp <= 0) break;
    const uid = enemy.uid;
    const preview = E.enemyTurnPreview(run, uid);
    if (!preview) continue;
    const step = E.enemyTurnStep(run, uid, preview.hasAttack);
    if (!step.ok) throw new Error('enemyTurnStep failed: ' + step.error);
    if (c.pendingRevive) {
      /* The bot always chooses to self revive; the engine ends the enemy
       * phase and starts the next player turn. */
      chooseRevive(run);
      return;
    }
  }
  if (run.phase === 'combat' && c.player.hp > 0) {
    const finish = E.finishEnemyTurn(run);
    if (!finish.ok) throw new Error('finishEnemyTurn failed: ' + finish.error);
    if (run.phase === 'combat' && c.pendingRevive) chooseRevive(run);
  }
}

function playCombat(run, bot) {
  let turns = 0;
  while (run.phase === 'combat') {
    if (turns++ > 250) throw new Error('combat exceeded 250 turns');
    let plays = 0;
    /* Up to two moves per turn; pass early if SP leaves no legal action. */
    while (run.phase === 'combat' && (run.combat.movesThisTurn || 0) < E.MAX_MOVES) {
      if (plays++ > E.MAX_MOVES + 5) throw new Error('turn exceeded the move cap');
      const best = pickAction(run);
      if (!best) break;
      const outcome = ACTION_OUTCOMES[best.actionId];
      if (!outcome) throw new Error('bot has no outcome for ' + best.actionId);
      const res = E.useAction(run, best.actionId, best.targetUid, outcome);
      if (!res.ok) throw new Error('bot action failed: ' + res.error);
    }
    if (run.phase !== 'combat') break;
    const turnBefore = run.combat.turn;
    playEnemyTurn(run);
    if (run.phase === 'combat' && run.combat.turn <= turnBefore) {
      throw new Error('enemy turn did not start a new player turn');
    }
  }
  return turns;
}

function nodeScore(run, type) {
  const pct = run.hp / run.maxHp;
  switch (type) {
    case 'combat': return 20;
    case 'event': return 22;
    case 'elite': return pct > 0.62 ? 42 : -15;
    case 'rest': return pct < 0.55 ? 85 : 28;
    case 'shop': return run.credits >= 90 ? 55 : 12;
    default: return 0;
  }
}

function chooseMapNode(run, bot) {
  const map = run.map;
  if (map.stageIndex >= E.STAGES) return E.enterNode(run, 0);
  const options = map.stages[map.stageIndex];
  const scores = options.map(function (type) { return nodeScore(run, type); });
  const best = Math.max.apply(null, scores);
  const choices = [];
  scores.forEach(function (score, i) { if (score === best) choices.push(i); });
  const idx = choices[Math.floor(bot() * choices.length)];
  const res = E.enterNode(run, idx);
  if (!res.ok) throw new Error('enterNode failed: ' + res.error);
}

function pickReward(run) {
  const rew = run.rewards;
  if (!rew) throw new Error('reward phase without rewards');
  let gearId = null;
  if (rew.gears.length) {
    const rank = { common: 1, uncommon: 2, rare: 3 };
    gearId = rew.gears.slice().sort(function (a, b) {
      return rank[R.gearById[b].rarity] - rank[R.gearById[a].rarity];
    })[0];
  }
  const res = E.claimRewards(run, { gearId: gearId });
  if (!res.ok) throw new Error('claimRewards failed: ' + res.error);
}

function playRest(run) {
  const pct = run.hp / run.maxHp;
  if (pct < 0.7 && run.hp < run.maxHp) {
    const res = E.restHeal(run);
    if (res.ok) return;
  }
  const skip = E.restSkip(run);
  if (!skip.ok) throw new Error('rest skip failed: ' + skip.error);
}

function playShop(run) {
  let guard = 0;
  while (guard++ < 25) {
    const shop = run.shop;
    if (!shop) break;
    let acted = false;
    if (!shop.services.heal.used && run.hp < run.maxHp * 0.55 && run.credits >= shop.services.heal.price) {
      acted = E.shopBuyHeal(run).ok;
    }
    if (!acted && shop.gear && !shop.gear.sold && run.credits >= shop.gear.price) {
      acted = E.shopBuyGear(run).ok;
    }
    if (!acted) break;
  }
  const res = E.leaveShop(run);
  if (!res.ok) throw new Error('leaveShop failed: ' + res.error);
}

function playEvent(run, bot) {
  const ev = R.events.find(function (e) { return e.id === run.event.id; });
  const valid = [];
  ev.choices.forEach(function (choice, i) {
    if (choice.requireCredits && run.credits < choice.requireCredits) return;
    valid.push(i);
  });
  const idx = valid[Math.floor(bot() * valid.length)];
  const res = E.chooseEvent(run, idx);
  if (!res.ok) throw new Error('chooseEvent failed: ' + res.error);
  const leave = E.leaveEvent(run);
  if (!leave.ok) throw new Error('leaveEvent failed: ' + leave.error);
}

function simulateRun(seed, opts) {
  opts = opts || {};
  const bot = makeBotRng(seed * 7919 + 17);
  const run = E.createRun({
    classId: opts.classId,
    affinityId: opts.affinityId,
    doctrineId: opts.doctrineId,
    starterCardId: opts.starterCardId,
    seed: seed,
    now: 0
  });
  let steps = 0;
  while (run.phase !== 'victory' && run.phase !== 'defeat') {
    if (steps++ > 10000) throw new Error('run exceeded 10000 steps');
    if (run.phase === 'map') chooseMapNode(run, bot);
    else if (run.phase === 'combat') playCombat(run, bot);
    else if (run.phase === 'reward') pickReward(run);
    else if (run.phase === 'shop') playShop(run);
    else if (run.phase === 'rest') playRest(run);
    else if (run.phase === 'event') playEvent(run, bot);
    else if (run.phase === 'eventResult') {
      const r = E.leaveEvent(run);
      if (!r.ok) throw new Error('leaveEvent failed: ' + r.error);
    } else if (run.phase === 'actClear') {
      const r = E.proceedActClear(run);
      if (!r.ok) throw new Error('proceedActClear failed: ' + r.error);
    } else {
      throw new Error('unknown phase: ' + run.phase);
    }
  }
  const meta = R.defaultMeta();
  const summary = E.completeRun(run, meta);
  return { run: run, summary: summary, meta: meta };
}

function simulateMany(count, firstSeed, opts) {
  opts = opts || {};
  const classes = R.classIds;
  const affinities = R.affinityIds;
  const doctrines = R.doctrineIds;
  const starters = R.starterCardIds || [];
  const out = {
    runs: 0, wins: 0, crashes: 0, moves: 0,
    classes: {}, affinities: {}, doctrines: {}, starters: {}, seeds: []
  };
  classes.forEach(function (c) { out.classes[c] = { runs: 0, wins: 0, acts: 0, moves: 0 }; });
  affinities.forEach(function (a) { out.affinities[a] = { runs: 0, wins: 0, acts: 0 }; });
  doctrines.forEach(function (d) { out.doctrines[d] = { runs: 0, wins: 0 }; });
  starters.forEach(function (s) { out.starters[s] = { runs: 0, wins: 0 }; });
  for (let i = 0; i < count; i++) {
    const seed = (firstSeed || 1) + i;
    const classId = opts.classId || classes[i % classes.length];
    const affinityId = opts.affinityId || affinities[Math.floor(i / classes.length) % affinities.length];
    const doctrineId = opts.doctrineId || doctrines[Math.floor(i / (classes.length * affinities.length)) % doctrines.length];
    const doctrine = R.doctrines[doctrineId];
    const starterCardId = doctrine.startingCard
      ? (opts.starterCardId || starters[i % starters.length])
      : null;
    try {
      const res = simulateRun(seed, {
        classId: classId, affinityId: affinityId, doctrineId: doctrineId, starterCardId: starterCardId
      });
      out.runs++;
      if (res.summary.victory) out.wins++;
      out.moves += res.run.moves.length;
      out.classes[classId].runs++;
      if (res.summary.victory) out.classes[classId].wins++;
      out.classes[classId].acts += res.summary.actsCleared;
      out.classes[classId].moves += res.run.moves.length;
      out.affinities[affinityId].runs++;
      if (res.summary.victory) out.affinities[affinityId].wins++;
      out.affinities[affinityId].acts += res.summary.actsCleared;
      out.doctrines[doctrineId].runs++;
      if (res.summary.victory) out.doctrines[doctrineId].wins++;
      if (starterCardId) {
        out.starters[starterCardId].runs++;
        if (res.summary.victory) out.starters[starterCardId].wins++;
      }
    } catch (err) {
      out.crashes++;
      out.seeds.push({
        seed: seed, classId: classId, affinityId: affinityId, doctrineId: doctrineId,
        starterCardId: starterCardId,
        error: String(err && err.stack ? err.stack : err).slice(0, 500)
      });
    }
  }
  return out;
}

module.exports = { simulateRun: simulateRun, simulateMany: simulateMany, playCombat: playCombat };

if (require.main === module) {
  const count = parseInt(process.argv[2], 10) || 200;
  const firstSeed = parseInt(process.argv[3], 10) || 1;
  const started = Date.now();
  const out = simulateMany(count, firstSeed);
  console.log('runs', out.runs, 'wins', out.wins, 'winrate', ((out.wins / Math.max(1, out.runs)) * 100).toFixed(1) + '%');
  for (const [cid, s] of Object.entries(out.classes)) {
    console.log('  ' + cid.padEnd(9), 'runs', String(s.runs).padStart(4), 'wins', String(s.wins).padStart(4),
      'avg acts', (s.acts / Math.max(1, s.runs)).toFixed(2),
      'avg unlocked', (s.moves / Math.max(1, s.runs)).toFixed(2));
  }
  for (const [aid, s] of Object.entries(out.affinities)) {
    console.log('  affinity ' + aid.padEnd(9), 'runs', String(s.runs).padStart(4), 'wins', String(s.wins).padStart(4),
      'avg acts', (s.acts / Math.max(1, s.runs)).toFixed(2));
  }
  for (const [did, s] of Object.entries(out.doctrines)) {
    console.log('  doctrine ' + did.padEnd(14), 'runs', String(s.runs).padStart(4), 'wins', String(s.wins).padStart(4));
  }
  for (const [sid, s] of Object.entries(out.starters)) {
    if (s.runs) console.log('  starter  ' + sid.padEnd(14), 'runs', String(s.runs).padStart(4), 'wins', String(s.wins).padStart(4));
  }
  console.log('move cards unlocked total', out.moves);
  console.log('crashes', out.crashes, 'elapsed', ((Date.now() - started) / 1000).toFixed(1) + 's');
  out.seeds.slice(0, 8).forEach(function (s) {
    console.log('  seed', s.seed, s.classId, s.affinityId, '\n   ', s.error.replace(/\n/g, '\n    '));
  });
}
