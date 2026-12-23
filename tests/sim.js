'use strict';
/* RECON — heuristic bot used for fuzzing and rough balance checks.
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

const DEBUFFS = new Set(['vulnerable', 'weak', 'frail', 'burn', 'toxin']);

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

function cardValue(run, inst) {
  const def = E.getCardView(inst);
  const c = run.combat;
  const p = c.player;
  let value = 0;
  const needBlock = Math.max(0, incomingDamage(run) - p.block);
  for (const eff of def.effects || []) {
    if (eff.if === 'hasBlock' && p.block <= 0) continue;
    switch (eff.op) {
      case 'energy': value += 95 * eff.value; break;
      case 'draw': value += 28 * eff.value; break;
      case 'dmg': value += 38 * (eff.hits || 1) + (eff.value >= 9 ? 10 : 0); break;
      case 'block':
        if (needBlock > 0) value += 35 + Math.min(eff.value, needBlock) * 2;
        else value += 2;
        break;
      case 'apply':
        if (eff.target === 'self') {
          if (eff.status === 'strength') value += 45 * eff.value;
          else if (eff.status === 'dexterity') value += 35 * eff.value;
          else value += 25 * eff.value;
        } else {
          value += (eff.status === 'vulnerable' ? 28 : 22) * eff.value;
        }
        break;
      case 'power': value += 70; break;
      case 'heal':
        if (p.hp < run.maxHp - 1) value += 18 + Math.min(eff.value, run.maxHp - p.hp) * 3;
        break;
      case 'doubleStatus': {
        const hit = c.enemies.some(function (e) { return e.alive && e.statuses[eff.status] > 0; });
        if (hit) value += 50;
        break;
      }
      case 'doubleBlock':
        if (p.block > 0) value += 25 + p.block;
        break;
      default: break;
    }
  }
  if (def.type === 'power') value += 20;
  if (def.exhaust) value -= 8;
  value -= (def.cost || 0) * 5;
  return value;
}

function pickTarget(run, def) {
  const alive = run.combat.enemies.filter(function (e) { return e.alive; });
  if (!alive.length) return null;
  if (def.target !== 'enemy') return null;
  /* Finish the weakest target, unless the card only applies debuffs. */
  const onlyDebuff = (def.effects || []).every(function (e) { return e.op === 'apply' && e.target !== 'self'; });
  if (onlyDebuff) {
    const scored = alive.map(function (e) {
      const intent = E.getIntent(run, e);
      let threat = 0;
      if (intent) intent.parts.forEach(function (p) { if (p.kind === 'atk') threat += p.value * (p.hits || 1); });
      return { e: e, score: threat * 10 + e.hp };
    }).sort(function (a, b) { return b.score - a.score; });
    return scored[0].e.uid;
  }
  return alive.slice().sort(function (a, b) { return (a.hp + a.block) - (b.hp + b.block); })[0].uid;
}

function playCombat(run, bot) {
  let turns = 0;
  while (run.phase === 'combat') {
    if (turns++ > 250) throw new Error('combat exceeded 250 turns');
    let plays = 0;
    while (run.phase === 'combat') {
      if (plays++ > 80) throw new Error('turn exceeded 80 plays');
      const c = run.combat;
      let best = null;
      let bestVal = 0;
      for (const inst of c.player.hand) {
        const can = E.canPlayCard(run, inst.uid);
        if (!can.ok) continue;
        const def = E.getCardView(inst);
        const val = cardValue(run, inst);
        if (val > bestVal) {
          bestVal = val;
          best = { inst: inst, def: def };
        }
      }
      if (!best || bestVal <= 6) break;
      const targetUid = pickTarget(run, best.def);
      if (best.def.target === 'enemy' && !targetUid) break;
      const res = E.playCard(run, best.inst.uid, targetUid);
      if (!res.ok) throw new Error('bot play failed: ' + res.error);
    }
    if (run.phase !== 'combat') break;
    E.endTurn(run);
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
  const scores = [nodeScore(run, options[0]), nodeScore(run, options[1])];
  let idx;
  if (scores[0] === scores[1]) idx = bot() < 0.5 ? 0 : 1;
  else idx = scores[0] > scores[1] ? 0 : 1;
  const res = E.enterNode(run, idx);
  if (!res.ok) throw new Error('enterNode failed: ' + res.error);
}

function pickReward(run, bot) {
  const rew = run.rewards;
  if (!rew) throw new Error('reward phase without rewards');
  let cardId = null;
  if (rew.cards.length) {
    const rank = { common: 1, uncommon: 2, rare: 3 };
    let best = -1;
    for (const id of rew.cards) {
      const def = R.cards[id];
      let score = rank[def.rarity] * 10;
      if (def.cls === run.classId) score += 3;
      if (def.type === 'power') score += 1;
      score += bot();
      if (score > best) { best = score; cardId = id; }
    }
  }
  let gearId = null;
  if (rew.gears.length) {
    const rank = { common: 1, uncommon: 2, rare: 3 };
    gearId = rew.gears.slice().sort(function (a, b) {
      return rank[R.gearById[b].rarity] - rank[R.gearById[a].rarity];
    })[0];
  }
  const res = E.claimRewards(run, { cardId: cardId, gearId: gearId });
  if (!res.ok) throw new Error('claimRewards failed: ' + res.error);
}

function playRest(run, bot) {
  const pct = run.hp / run.maxHp;
  if (pct < 0.7) {
    if (run.hp < run.maxHp) {
      const res = E.restHeal(run);
      if (res.ok) return;
    }
  }
  const upgradeable = run.deck.filter(function (c) { return !c.upgraded && R.hasPlus(c.id); });
  if (upgradeable.length) {
    const rank = { rare: 3, uncommon: 2, common: 1, basic: 0, status: 0 };
    upgradeable.sort(function (a, b) {
      const ca = R.cards[a.id], cb = R.cards[b.id];
      const pa = ca.type === 'power' ? 5 : ca.type === 'attack' ? 4 : (ca.type === 'skill' ? 3 : 0);
      const pb = cb.type === 'power' ? 5 : cb.type === 'attack' ? 4 : (cb.type === 'skill' ? 3 : 0);
      return (rank[cb.rarity] + pb) - (rank[ca.rarity] + pa);
    });
    const res = E.restUpgrade(run, upgradeable[0].uid);
    if (res.ok) return;
  }
  const skip = E.restSkip(run);
  if (!skip.ok) throw new Error('rest skip failed: ' + skip.error);
}

function playShop(run, bot) {
  let guard = 0;
  while (guard++ < 25) {
    const shop = run.shop;
    if (!shop) break;
    let acted = false;

    /* Remove a curse first. */
    if (!shop.services.remove.used) {
      const curse = run.deck.find(function (c) { return c.id === 'scrap'; });
      if (curse && run.credits >= shop.services.remove.price && run.deck.length > 1) {
        acted = E.shopBuyRemove(run, curse.uid).ok;
      }
    }
    /* Heal when hurt. */
    if (!acted && !shop.services.heal.used && run.hp < run.maxHp * 0.55 && run.credits >= shop.services.heal.price) {
      acted = E.shopBuyHeal(run).ok;
    }
    /* Upgrade a good card if we have spare credits. */
    if (!acted && !shop.services.upgrade.used && run.credits >= shop.services.upgrade.price + 35) {
      const cands = run.deck.filter(function (c) { return !c.upgraded && R.hasPlus(c.id); });
      if (cands.length) {
        const rank = { rare: 3, uncommon: 2, common: 1, basic: 0, status: 0 };
        cands.sort(function (a, b) { return rank[R.cards[b.id].rarity] - rank[R.cards[a.id].rarity]; });
        acted = E.shopBuyUpgrade(run, cands[0].uid).ok;
      }
    }
    /* Buy gear. */
    if (!acted && shop.gear && !shop.gear.sold && run.credits >= shop.gear.price) {
      acted = E.shopBuyGear(run).ok;
    }
    /* Buy a rare/uncommon card. */
    if (!acted) {
      for (let i = 0; i < shop.cards.length; i++) {
        const item = shop.cards[i];
        if (item.sold) continue;
        if (run.credits < item.price + 20) continue;
        const rarity = R.cards[item.cardId].rarity;
        if (rarity === 'common' && run.credits < 100) continue;
        acted = E.shopBuyCard(run, i).ok;
        if (acted) break;
      }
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
    weaponId: opts.weaponId,
    doctrineId: opts.doctrineId,
    seed: seed,
    now: 0
  });
  let steps = 0;
  while (run.phase !== 'victory' && run.phase !== 'defeat') {
    if (steps++ > 10000) throw new Error('run exceeded 10000 steps');
    if (run.phase === 'map') chooseMapNode(run, bot);
    else if (run.phase === 'combat') playCombat(run, bot);
    else if (run.phase === 'reward') pickReward(run, bot);
    else if (run.phase === 'shop') playShop(run, bot);
    else if (run.phase === 'rest') playRest(run, bot);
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
  const weapons = R.weaponIds;
  const doctrines = R.doctrineIds;
  const out = { runs: 0, wins: 0, crashes: 0, classes: {}, seeds: [] };
  classes.forEach(function (c) { out.classes[c] = { runs: 0, wins: 0, acts: 0 }; });
  for (let i = 0; i < count; i++) {
    const seed = (firstSeed || 1) + i;
    const classId = opts.classId || classes[i % classes.length];
    const weaponId = opts.weaponId || weapons[Math.floor(i / classes.length) % weapons.length];
    const doctrineId = opts.doctrineId || doctrines[Math.floor(i / (classes.length * weapons.length)) % doctrines.length];
    try {
      const res = simulateRun(seed, { classId: classId, weaponId: weaponId, doctrineId: doctrineId });
      out.runs++;
      if (res.summary.victory) out.wins++;
      out.classes[classId].runs++;
      if (res.summary.victory) out.classes[classId].wins++;
      out.classes[classId].acts += res.summary.actsCleared;
    } catch (err) {
      out.crashes++;
      out.seeds.push({ seed: seed, classId: classId, error: String(err && err.stack ? err.stack : err).slice(0, 500) });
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
    console.log('  ' + cid.padEnd(9), 'runs', String(s.runs).padStart(4), 'wins', String(s.wins).padStart(4), 'avg acts', (s.acts / Math.max(1, s.runs)).toFixed(2));
  }
  console.log('crashes', out.crashes, 'elapsed', ((Date.now() - started) / 1000).toFixed(1) + 's');
  out.seeds.slice(0, 8).forEach(function (s) { console.log('  seed', s.seed, s.classId, '\n   ', s.error.replace(/\n/g, '\n    ')); });
}
