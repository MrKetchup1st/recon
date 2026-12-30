/* RECON — deterministic game engine. No DOM dependencies. */
(function (global) {
  'use strict';
  const R = (global.Recon = global.Recon || {});
  const U = R.util;
  const E = (R.engine = {});

  const START_CREDITS = 60;
  const BALL_HIT_DAMAGE = 1;
  const BALL_BOUNCE_DAMAGE = 1;
  const BURN_DAMAGE = 1;
  const MAX_SP = 3;
  const MOVES_PER_TURN = 2;
  const SP_REGEN_EVERY = 2;
  const STAGES = 7;
  const ACTS = 3;
  const REVIVES_PER_RUN = 1;
  const POST_BATTLE_HEAL = 1;

  E.START_CREDITS = START_CREDITS;
  E.BURN_DAMAGE = BURN_DAMAGE;
  E.MAX_SP = MAX_SP;
  E.MAX_MOVES = MOVES_PER_TURN;
  E.SP_REGEN_EVERY = SP_REGEN_EVERY;
  E.STAGES = STAGES;
  E.ACTS = ACTS;
  E.REVIVES_PER_RUN = REVIVES_PER_RUN;
  E.POST_BATTLE_HEAL = POST_BATTLE_HEAL;

  const DEBUFFS = ['vulnerable', 'defenseDown', 'weak', 'frail', 'burn', 'poison', 'toxin'];
  const STATUS_KEYS = ['strength', 'dexterity', 'vulnerable', 'defenseDown', 'weak', 'frail', 'burn', 'poison', 'toxin', 'regen', 'thorns', 'extraFire', 'dodge'];
  const GEAR_PRICE = { common: 85, uncommon: 115, rare: 145 };

  /* ------------------------------------------------------------------ */
  /* Small helpers                                                       */
  /* ------------------------------------------------------------------ */
  function emptyStatuses() {
    const s = {};
    for (const k of STATUS_KEYS) s[k] = 0;
    return s;
  }

  function addStatus(unit, key, value) {
    if (!unit.statuses) unit.statuses = emptyStatuses();
    unit.statuses[key] = (unit.statuses[key] || 0) + value;
    if (unit.statuses[key] < 0) unit.statuses[key] = 0;
    return unit.statuses[key];
  }

  function statusOf(unit, key) {
    return (unit && unit.statuses && unit.statuses[key]) || 0;
  }

  function isDebuff(status) {
    return DEBUFFS.indexOf(status) !== -1;
  }

  function hasAnyDebuff(unit) {
    return DEBUFFS.some(function (k) { return statusOf(unit, k) > 0; });
  }

  function decayTurnStatuses(unit) {
    ['vulnerable', 'defenseDown', 'weak', 'frail'].forEach(function (k) {
      if (statusOf(unit, k) > 0) unit.statuses[k] -= 1;
    });
  }

  function hasGear(run, id) {
    return !!run.gear && run.gear.indexOf(id) !== -1;
  }

  function affinityOf(run) {
    return (R.affinities && R.affinities[run && run.affinityId]) || {};
  }

  function actionAllowedByAffinity(action, run) {
    return !action.affinity || action.affinity === ((run && run.affinityId) || 'none');
  }

  function actionUsesMove(action) {
    return !action || action.usesMove !== false;
  }

  function intelMultiplier(run) {
    const mult = affinityOf(run).intelMult;
    return mult == null ? 1 : mult;
  }

  function addIntel(run, base) {
    const gained = Math.round((Number(base) || 0) * intelMultiplier(run) * 100) / 100;
    run.intelEarned = Math.round(((run.intelEarned || 0) + gained) * 100) / 100;
    return gained;
  }

  function addLog(run, text) {
    if (!run.combat) return;
    run.combat.log.push(text);
    if (run.combat.log.length > 80) run.combat.log.splice(0, run.combat.log.length - 80);
  }

  /* Optional presentation capture. Callers can pass an array to useAction/endTurn
   * to receive direct attack events; nothing is persisted or used by the rules. */
  let fxCapture = null;

  function fxBeginGroup() {
    if (!fxCapture) return;
    fxCapture.seq += 1;
    fxCapture.group = fxCapture.seq;
  }

  function fxEmit(event) {
    if (!fxCapture || !fxCapture.group) return;
    event.groupId = fxCapture.group;
    fxCapture.events.push(event);
  }

  function aliveEnemies(combat) {
    return combat.enemies.filter(function (e) { return e.alive; });
  }

  function randomAliveEnemy(combat) {
    const list = aliveEnemies(combat);
    if (!list.length) return null;
    return U.rng.pick(combat.__run, list);
  }

  /* Run state is threaded through random helpers by assigning a temporary
   * non-serialised reference while resolving an action. */
  function attachRun(run) {
    if (!run.combat) return;
    Object.defineProperty(run.combat, '__run', {
      value: run, configurable: true, enumerable: false, writable: true
    });
  }
  function detachRun(run) {
    if (run.combat && run.combat.__run) delete run.combat.__run;
  }

  /* ------------------------------------------------------------------ */
  /* Run creation and map generation                                     */
  /* ------------------------------------------------------------------ */
  E.createRun = function (opts) {
    opts = opts || {};
    const classId = opts.classId || 'vanguard';
    const doctrineId = opts.doctrineId || 'training_wheel';
    const affinityId = opts.affinityId || 'none';
    const cls = R.classes[classId];
    const doctrine = R.doctrines[doctrineId];
    const affinity = R.affinities[affinityId];
    if (!cls) throw new Error('Unknown class: ' + classId);
    if (!doctrine) throw new Error('Unknown doctrine: ' + doctrineId);
    if (!affinity) throw new Error('Unknown affinity: ' + affinityId);
    const starterIds = R.starterCardIds || [];
    const starterCardId = doctrine.startingCard
      ? (opts.starterCardId || starterIds[0] || null)
      : null;
    if (starterCardId && starterIds.indexOf(starterCardId) === -1) {
      throw new Error('Unknown starting card: ' + starterCardId);
    }
    const seed = opts.seed != null ? (opts.seed >>> 0) : ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0);

    const run = {
      v: 5,
      seed: seed,
      rngState: seed || 1,
      classId: classId,
      affinityId: affinityId,
      doctrineId: doctrineId,
      starterCardId: starterCardId,
      act: 0,
      hp: 0,
      maxHp: cls.hp + (doctrine.maxHp || 0),
      sp: 0,
      credits: START_CREDITS,
      gear: [],
      moves: starterCardId ? [starterCardId] : [],
      revivesLeft: REVIVES_PER_RUN,
      reviveMode: 'ask',
      gearState: {},
      nextUid: 1,
      phase: 'map',
      map: null,
      node: null,
      combat: null,
      rewards: null,
      shop: null,
      event: null,
      eventResult: null,
      actClear: null,
      intelEarned: 0,
      seenEvents: [],
      lastEncounterId: null,
      startedAt: opts.now != null ? opts.now : Date.now(),
      finished: false,
      completed: false,
      summary: null,
      stats: {
        roomsCleared: 0, enemiesKilled: 0, actionsUsed: 0, damageDealt: 0,
        damageTaken: 0, elites: 0, bosses: 0, actsCleared: 0
      }
    };
    run.hp = run.maxHp;

    generateActMap(run);
    return run;
  };

  function generateActMap(run) {
    /* Every act has four permanent lanes, from top to bottom:
     *   red    — three elites, no recovery stops
     *   orange — two elites, one rest and one shop
     *   green  — one elite, more recovery
     *   yellow — no elites, the safest route
     * Each stage uses four distinct node types. The opening column is fixed
     * and the six later columns are shuffled; every lane still ends at the
     * same boss. */
    const opening = ['combat', 'event', 'rest', 'shop'];
    const routeColumns = [
      ['elite', 'combat', 'rest', 'event'],
      ['combat', 'elite', 'event', 'shop'],
      ['elite', 'shop', 'combat', 'event'],
      ['event', 'elite', 'combat', 'rest'],
      ['event', 'rest', 'elite', 'combat'],
      ['elite', 'combat', 'shop', 'rest']
    ];
    const stages = [opening.slice()].concat(U.rng.shuffle(run, routeColumns.map(function (column) {
      return column.slice();
    })));

    run.map = {
      act: run.act,
      stages: stages,
      boss: { type: 'boss' },
      stageIndex: 0,
      path: []
    };
    return run.map;
  }
  E.generateActMap = generateActMap;

  function pickEncounter(run, kind) {
    if (kind === 'boss') {
      /* Each act has a pool of boss-rank enemies; pick one per run. */
      const bosses = R.encounters.boss[run.act];
      let bossId = U.rng.pick(run, bosses);
      if (bosses.length > 1 && bossId === run.lastEncounterId) bossId = U.rng.pick(run, bosses);
      run.lastEncounterId = bossId;
      return [bossId];
    }
    if (kind === 'elite') {
      /* Elite rooms are either one lone elite or a squad of four regular
       * enemies drawn from the current act's normal pool. */
      const elitePool = [];
      (R.encounters.elite[run.act] || []).forEach(function (wave) {
        wave.forEach(function (enemyId) {
          const def = R.enemies[enemyId];
          if (def && def.tag === 'elite' && elitePool.indexOf(enemyId) === -1) elitePool.push(enemyId);
        });
      });
      const normalPool = [];
      (R.encounters.normal[run.act] || []).forEach(function (wave) {
        wave.forEach(function (enemyId) {
          const def = R.enemies[enemyId];
          if (def && def.tag === 'normal' && normalPool.indexOf(enemyId) === -1) normalPool.push(enemyId);
        });
      });

      let eliteId = null;
      if (elitePool.length) {
        eliteId = U.rng.pick(run, elitePool);
        if (elitePool.length > 1 && 'elite:' + eliteId === run.lastEncounterId) {
          eliteId = U.rng.pick(run, elitePool);
        }
      }
      const takeElite = U.rng.int(run, 0, 1) === 0 || !normalPool.length;
      if (takeElite && eliteId) {
        run.lastEncounterId = 'elite:' + eliteId;
        return [eliteId];
      }

      if (normalPool.length) {
        let picks = [];
        let id = '';
        for (let attempt = 0; attempt < 2; attempt++) {
          const shuffled = U.rng.shuffle(run, normalPool.slice());
          picks = [];
          for (let i = 0; i < 4; i++) picks.push(shuffled[i % shuffled.length]);
          id = 'elite-wave:' + picks.join(',');
          if (id !== run.lastEncounterId || normalPool.length <= 4) break;
        }
        run.lastEncounterId = id;
        return picks;
      }
      if (eliteId) {
        run.lastEncounterId = 'elite:' + eliteId;
        return [eliteId];
      }
    }
    const pool = R.encounters.normal[run.act];
    let pick = U.rng.pick(run, pool);
    let id = pick.join(',');
    if (pool.length > 1 && id === run.lastEncounterId) {
      pick = U.rng.pick(run, pool);
      id = pick.join(',');
    }
    run.lastEncounterId = id;
    return pick.slice();
  }

  E.enterNode = function (run, index) {
    if (run.phase !== 'map' || !run.map) return { ok: false, error: 'Not on the map.' };
    const map = run.map;
    let nodeType = null;
    let idx = index == null ? 0 : index;
    if (map.stageIndex < STAGES) {
      const routes = map.stages[map.stageIndex];
      if (!Number.isInteger(idx) || idx < 0 || idx >= routes.length) return { ok: false, error: 'Pick a route.' };
      if (!routes[idx]) return { ok: false, error: 'That route is sealed.' };
      nodeType = routes[idx];
    } else if (map.stageIndex === STAGES) {
      if (idx !== 0) return { ok: false, error: 'Only the boss remains.' };
      nodeType = 'boss';
    } else {
      return { ok: false, error: 'No more rooms in this act.' };
    }

    map.path.push({ stage: map.stageIndex, index: idx, type: nodeType });
    run.node = { type: nodeType };
    run.rewards = null;
    run.shop = null;
    run.event = null;
    run.eventResult = null;

    if (nodeType === 'combat' || nodeType === 'elite' || nodeType === 'boss') {
      const kind = nodeType === 'combat' ? 'combat' : nodeType;
      const group = pickEncounter(run, kind);
      startCombat(run, kind, group);
      return { ok: true };
    }
    if (nodeType === 'rest') {
      run.phase = 'rest';
      return { ok: true };
    }
    if (nodeType === 'shop') {
      run.shop = generateShop(run);
      run.phase = 'shop';
      return { ok: true };
    }
    if (nodeType === 'event') {
      let pool = R.events.filter(function (e) { return run.seenEvents.indexOf(e.id) === -1; });
      if (!pool.length) pool = R.events;
      const ev = U.rng.pick(run, pool);
      run.seenEvents.push(ev.id);
      run.event = { id: ev.id };
      run.phase = 'event';
      return { ok: true };
    }
    return { ok: false, error: 'Unknown room.' };
  };

  function cleanupNode(run) {
    run.combat = null;
    run.rewards = null;
    run.shop = null;
    run.event = null;
    run.eventResult = null;
    run.node = null;
  }

  function advanceAfterNode(run) {
    const node = run.node || {};
    run.stats.roomsCleared++;
    if (node.type === 'elite') run.stats.elites++;
    if (node.type === 'boss') {
      run.stats.bosses++;
      run.stats.actsCleared++;
    }
    cleanupNode(run);

    if (node.type === 'boss') {
      if (run.act >= ACTS - 1) {
        run.phase = 'victory';
        run.finished = true;
      } else {
        const healed = Math.min(run.maxHp - run.hp, Math.floor(run.maxHp * 0.2));
        run.hp += healed;
        const intel = addIntel(run, 5);
        run.actClear = { fromAct: run.act, healed: healed, intel: intel };
        run.phase = 'actClear';
      }
    } else {
      if (run.map.stageIndex < STAGES) run.map.stageIndex++;
      run.phase = 'map';
    }
  }

  E.proceedActClear = function (run) {
    if (run.phase !== 'actClear') return { ok: false, error: 'No act to clear.' };
    run.act += 1;
    run.actClear = null;
    generateActMap(run);
    run.lastEncounterId = null;
    run.phase = 'map';
    return { ok: true };
  };

  /* ------------------------------------------------------------------ */
  /* Combat setup                                                        */
  /* ------------------------------------------------------------------ */
  function actScale(run) {
    const list = R.actScaling || [{ hp: 1, dmg: 1 }];
    return list[Math.min(run.act || 0, list.length - 1)];
  }

  function enemyBalance() {
    return R.enemyBalance || { hpMult: 1, damageMult: 1 };
  }

  /* Base HP is the Enemy Index value; combat applies the global balance
   * multiplier. This helper is also used by the title showcase so it shows the
   * same effective health as an encounter. */
  E.enemyDisplayHp = function (defOrId) {
    const def = typeof defOrId === 'string' ? R.enemies[defOrId] : defOrId;
    if (!def) return 0;
    return Math.max(1, Math.round(def.hp[1] * (enemyBalance().hpMult || 1)));
  };

  function enemyBlockGain(run, enemy, base) {
    let v = Math.round(base * actScale(run).dmg) + statusOf(enemy, 'dexterity');
    if (statusOf(enemy, 'frail') > 0) v = Math.floor(v * 0.75);
    return Math.max(0, v);
  }

  function startingSp(run) {
    if (!run) return 0;
    let total = 0;
    const doctrine = R.doctrines && R.doctrines[run.doctrineId];
    if (doctrine && doctrine.startSp) total += doctrine.startSp;
    for (const gearId of run.gear || []) {
      const gear = R.gearById[gearId];
      if (gear && gear.startSp) total += gear.startSp;
    }
    return Math.min(MAX_SP, total);
  }
  E.startingSp = startingSp;

  /* Unspent SP is saved between battles. Gear/doctrine starting SP is a floor
   * for each new battle, not an extra add-on to the saved amount. */
  function bankedSp(run) {
    if (!run) return 0;
    const saved = Math.max(0, Math.min(MAX_SP, Math.floor(Number(run.sp) || 0)));
    return Math.min(MAX_SP, Math.max(saved, startingSp(run)));
  }
  E.bankedSp = bankedSp;

  function enemyAttackDamage(run, enemy, base) {
    const dmgMult = enemyBalance().damageMult == null ? 1 : enemyBalance().damageMult;
    let v = Math.round(base * actScale(run).dmg * dmgMult) + statusOf(enemy, 'strength');
    if (statusOf(enemy, 'weak') > 0) v = Math.floor(v * 0.75);
    if (statusOf(run.combat.player, 'vulnerable') > 0) v = Math.floor(v * 1.5);
    v -= (run.combat.player.defense || 0);
    return Math.max(0, v);
  }

  function makeEnemyInstance(run, defId, uid) {
    const def = R.enemies[defId];
    if (!def) throw new Error('Unknown enemy: ' + defId);
    const hp = Math.max(1, Math.round(
      U.rng.int(run, def.hp[0], def.hp[1]) * actScale(run).hp * (enemyBalance().hpMult || 1)
    ));
    return {
      uid: uid,
      defId: defId,
      name: def.name,
      hp: hp,
      maxHp: hp,
      block: 0,
      defense: def.defense || 0,
      statuses: emptyStatuses(),
      alive: true,
      moveIndex: 0,
      pattern: def.pattern.slice(),
      phase2: false
    };
  }

  /* Third-act bosses call in one low-tier Act I regular every fourth turn.
   * The summon happens after the boss's own step, so the reinforcement waits
   * until the next enemy phase to act. */
  function summonLowTierEnemy(run, boss) {
    const c = run.combat;
    if (!c || run.phase !== 'combat' || !boss || !boss.alive) return null;
    const def = R.enemies[boss.defId];
    const every = def && def.summonEvery;
    if (!every || (c.turn || 0) % every !== 0) return null;
    const pool = (R.lowTierEnemyIds || []).filter(function (id) { return !!R.enemies[id]; });
    const defId = U.rng.pick(run, pool);
    if (!defId) return null;
    const minion = makeEnemyInstance(run, defId, 'e' + (c.enemies.length + 1));
    c.enemies.push(minion);
    addLog(run, boss.name + ' summons ' + minion.name + '!');
    return minion;
  }

  function startCombat(run, kind, enemyIds) {
    const cls = R.classes[run.classId];
    const player = {
      hp: run.hp,
      block: 0,
      defense: cls.defense || 0,
      sp: 0,
      maxSp: MAX_SP,
      statuses: emptyStatuses(),
      powers: []
    };
    const combat = {
      kind: kind,
      turn: 0,
      player: player,
      enemies: [],
      flags: {
        firstHitUsed: false
      },
      log: [],
      movesThisTurn: 0,
      result: null
    };

    enemyIds.forEach(function (defId, i) {
      combat.enemies.push(makeEnemyInstance(run, defId, 'e' + (i + 1)));
    });

    run.combat = combat;
    run.phase = 'combat';
    attachRun(run);

    applyCombatStart(run);
    if (run.phase === 'combat') settleCombat(run);
    if (run.phase === 'combat') startPlayerTurn(run, true);

    detachRun(run);
    return combat;
  }

  function applyCombatStart(run) {
    const c = run.combat;
    const p = c.player;
    const cls = R.classes[run.classId];
    const doctrine = R.doctrines[run.doctrineId];

    p.sp = bankedSp(run);
    if (doctrine.startStrength) addStatus(p, 'strength', doctrine.startStrength);
    if (doctrine.startBlock) p.block += doctrine.startBlock;

    for (const gearId of run.gear) {
      const gear = R.gearById[gearId];
      if (!gear) continue;
      if (gear.startBlock) p.block += gear.startBlock;
      if (gear.startStrength) addStatus(p, 'strength', gear.startStrength);
      if (gear.startDexterity) addStatus(p, 'dexterity', gear.startDexterity);
      if (gear.startThorns) addStatus(p, 'thorns', gear.startThorns);
      if (gear.startRegen) addStatus(p, 'regen', gear.startRegen);
      if (gear.startDamage) {
        aliveEnemies(c).forEach(function (e) {
          damageEnemy(run, e, gear.startDamage, { isAttack: false, source: gear.name });
        });
        addLog(run, gear.name + ' fires for ' + gear.startDamage + '.');
      }
    }
    addLog(run, '— ' + cls.name + ' enters the room —');
  }

  function finishPlayerTurnStart(run, spGained) {
    const c = run.combat;
    const p = c.player;
    triggerStartPowers(run);
    settleCombat(run);
    if (run.phase !== 'combat' || p.hp <= 0) return;

    addLog(run, '— Turn ' + c.turn + ' —');
    if (spGained) addLog(run, 'SP +1.');
  }

  function startPlayerTurn(run, first) {
    const c = run.combat;
    const p = c.player;
    c.turn += 1;
    if (!first) p.block = 0;
    c.movesThisTurn = 0;

    /* SP persists between turns and regenerates after every two turns. */
    let spGained = 0;
    if (!first && c.turn > 1 && (c.turn - 1) % SP_REGEN_EVERY === 0 && p.sp < MAX_SP) {
      p.sp = Math.min(MAX_SP, p.sp + 1);
      spGained = 1;
    }

    /* Toxin ticks at the start of the afflicted unit's turn. */
    if (statusOf(p, 'toxin') > 0) {
      const amt = p.statuses.toxin;
      p.statuses.toxin -= 1;
      hurtPlayer(run, amt, { ignoreBlock: true, source: 'turnStart' });
      addLog(run, 'Toxin deals ' + amt + ' to you.');
    }
    if (p.hp > 0 && statusOf(p, 'poison') > 0) {
      p.statuses.poison -= 1;
      hurtPlayer(run, 1, { ignoreBlock: true, source: 'turnStart' });
      addLog(run, 'Poison deals 1 to you.');
    }
    settleCombat(run);
    if (run.phase !== 'combat' || p.hp <= 0) {
      if (c.pendingRevive) c.pendingRevive.spGained = spGained;
      return;
    }

    finishPlayerTurnStart(run, spGained);
  }

  /* ------------------------------------------------------------------ */
  /* Player damage, healing, Block                                       */
  /* ------------------------------------------------------------------ */
  function gainBlock(run, amount) {
    const p = run.combat.player;
    let v = amount + statusOf(p, 'dexterity');
    if (statusOf(p, 'frail') > 0) v = Math.floor(v * 0.75);
    v = Math.max(0, v);
    p.block += v;
    return v;
  }

  function healPlayer(run, amount) {
    const p = run.combat.player;
    const actual = Math.min(Math.max(0, amount), Math.max(0, run.maxHp - p.hp));
    p.hp += actual;
    return actual;
  }

  function tryBeacon(run) {
    const p = run.combat.player;
    if (p.hp <= 0 && hasGear(run, 'beacon') && !run.gearState.beacon) {
      run.gearState.beacon = true;
      p.hp = Math.max(1, Math.floor(run.maxHp * 0.25));
      addLog(run, 'Emergency Beacon triggers — you are back on your feet at ' + p.hp + ' HP.');
      return true;
    }
    return false;
  }

  function revivesAvailable(run) {
    const left = run.revivesLeft == null ? REVIVES_PER_RUN : run.revivesLeft;
    return left > 0;
  }

  /* Consume the run revive and restore the player at half health. Emergency
   * Beacon still triggers first when owned, leaving this revive for the next
   * lethal hit. */
  function tryRunRevive(run) {
    const p = run.combat && run.combat.player;
    if (!p || p.hp > 0) return false;
    const left = run.revivesLeft == null ? REVIVES_PER_RUN : run.revivesLeft;
    if (left <= 0) {
      run.revivesLeft = 0;
      return false;
    }
    run.revivesLeft = left - 1;
    p.hp = Math.max(1, Math.ceil(run.maxHp * 0.5));
    addLog(run, 'Second Wind — you revive at ' + p.hp + ' HP.');
    return true;
  }

  function hurtPlayer(run, amount, opts) {
    opts = opts || {};
    const c = run.combat;
    const p = c.player;
    const incoming = Math.max(0, Math.floor(amount));
    const hpBefore = p.hp;
    const blockBefore = p.block;
    let dmg = incoming;
    let blocked = 0;
    const dodged = statusOf(p, 'dodge') > 0;
    if (!dodged && !opts.ignoreBlock) {
      blocked = Math.min(p.block, dmg);
      p.block -= blocked;
      dmg -= blocked;
    }
    const hpLoss = dodged ? 0 : dmg;
    let revived = false;
    if (hpLoss > 0) {
      p.hp = Math.max(0, p.hp - hpLoss);
      run.stats.damageTaken += hpLoss;
      if (tryBeacon(run)) {
        revived = true;
      } else if (p.hp <= 0 && (run.reviveMode || 'ask') === 'ask' && revivesAvailable(run)) {
        if (!c.pendingRevive) c.pendingRevive = { source: opts.source || 'enemy' };
      } else if (tryRunRevive(run)) {
        revived = true;
      }
    }
    if (opts.attack && opts.attackerUid) {
      fxEmit({
        attackerKind: 'enemy',
        attackerUid: opts.attackerUid,
        targetKind: 'player',
        incoming: incoming,
        blocked: blocked,
        hpLoss: hpLoss,
        hpBefore: hpBefore,
        hpAfter: p.hp,
        blockBefore: blockBefore,
        blockAfter: p.block,
        maxHp: run.maxHp,
        dodged: dodged,
        revived: revived
      });
    }
    return { blocked: blocked, hpLoss: hpLoss, dodged: dodged, revived: revived };
  }

  function trueDamageEnemy(run, enemy, amount, source) {
    if (!enemy.alive) return 0;
    if (statusOf(enemy, 'dodge') > 0) return 0;
    const dmg = Math.max(0, Math.floor(amount));
    const before = enemy.hp;
    enemy.hp = Math.max(0, enemy.hp - dmg);
    const lost = before - enemy.hp;
    run.stats.damageDealt += lost;
    if (enemy.hp <= 0) {
      killEnemy(run, enemy);
    } else if (source) {
      checkPhase2(run, enemy);
    }
    return lost;
  }

  function killEnemy(run, enemy) {
    if (!enemy.alive) return;
    enemy.alive = false;
    enemy.hp = 0;
    enemy.block = 0;
    run.stats.enemiesKilled += 1;
    addLog(run, enemy.name + ' is destroyed.');
  }

  function damageEnemy(run, enemy, base, opts) {
    opts = opts || {};
    const p = run.combat.player;
    if (!enemy || !enemy.alive) return 0;
    if (statusOf(enemy, 'dodge') > 0) return 0;
    let amount = Math.max(0, base);
    if (opts.isAttack) {
      amount += statusOf(p, 'strength');
      if (opts.bonus) amount += opts.bonus;
      if (statusOf(p, 'weak') > 0) amount = Math.floor(amount * 0.75);
    }
    if (statusOf(enemy, 'vulnerable') > 0) amount = Math.floor(amount * 1.5);
    if (opts.isAttack && statusOf(enemy, 'defenseDown') > 0) amount += 1;
    if (opts.isAttack && enemy.defense && !opts.ignoreDefense) amount = Math.max(0, amount - enemy.defense);
    amount = Math.max(0, amount);
    const incoming = amount;
    const hpBefore = enemy.hp;
    const blockBefore = enemy.block;
    let blocked = 0;
    if (!opts.ignoreBlock) {
      blocked = Math.min(enemy.block, amount);
      enemy.block -= blocked;
      amount -= blocked;
    }
    const hpLoss = Math.min(enemy.hp, amount);
    enemy.hp -= hpLoss;
    run.stats.damageDealt += hpLoss;
    if (enemy.hp <= 0) {
      killEnemy(run, enemy);
    } else {
      checkPhase2(run, enemy);
    }
    if (opts.isAttack) {
      fxEmit({
        attackerKind: 'player',
        targetKind: 'enemy',
        targetUid: enemy.uid,
        incoming: incoming,
        blocked: blocked,
        hpLoss: hpLoss,
        hpBefore: hpBefore,
        hpAfter: enemy.hp,
        blockBefore: blockBefore,
        blockAfter: enemy.block,
        maxHp: enemy.maxHp,
        aliveAfter: enemy.alive
      });
    }
    return hpLoss;
  }

  function checkPhase2(run, enemy) {
    const def = R.enemies[enemy.defId];
    if (!def || !def.phase2 || enemy.phase2) return;
    if (enemy.hp > 0 && enemy.hp <= Math.floor(enemy.maxHp * def.phase2.threshold)) {
      enemy.phase2 = true;
      enemy.pattern = def.phase2.pattern.slice();
      enemy.moveIndex = 0;
      if (def.phase2.buff) addStatus(enemy, def.phase2.buff.status, def.phase2.buff.value);
      if (def.phase2.announce) addLog(run, def.phase2.announce);
    }
  }

  /* Extra Fire is an attack buff. When the buffed unit makes its next attack,
   * every surviving target of that attack gets Burn 3 and one stack is spent. */
  function triggerExtraFire(run, attacker, targets) {
    if (!attacker || statusOf(attacker, 'extraFire') <= 0) return false;
    if (!targets || !targets.length) return false;
    const seen = {};
    let burned = 0;
    targets.forEach(function (target) {
      if (!target) return;
      const targetKey = target === run.combat.player ? 'player' : target.uid;
      if (seen[targetKey]) return;
      seen[targetKey] = true;
      const alive = target === run.combat.player ? target.hp > 0 : target.alive;
      if (alive) {
        addStatus(target, 'burn', 3);
        burned += 1;
      }
    });
    attacker.statuses.extraFire -= 1;
    const owner = attacker === run.combat.player ? 'Your Extra Fire' : attacker.name + '’s Extra Fire';
    addLog(run, owner + (burned ? ' burns ' + burned + (burned === 1 ? ' target' : ' targets') + ' for 3 turns.' : ' is spent.'));
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* Powers                                                              */
  /* ------------------------------------------------------------------ */
  function getPower(combat, id) {
    return combat.player.powers.find(function (pw) { return pw.id === id; }) || null;
  }

  function addPower(combat, id, value) {
    const existing = getPower(combat, id);
    if (existing) existing.value += value;
    else combat.player.powers.push({ id: id, value: value });
  }

  function triggerStartPowers(run) {
    const c = run.combat;
    c.player.powers.forEach(function (pw) {
      if (pw.id === 'bulwark') {
        gainBlock(run, pw.value);
      } else if (pw.id === 'drones') {
        const target = randomAliveEnemy(c);
        if (target) damageEnemy(run, target, pw.value, { isAttack: false, source: 'Drones' });
      } else if (pw.id === 'plague') {
        aliveEnemies(c).forEach(function (e) { addStatus(e, 'toxin', pw.value); });
      }
    });
  }

  function triggerEndPowers(run) {
    const c = run.combat;
    c.player.powers.forEach(function (pw) {
      if (pw.id === 'overwatch') {
        const target = randomAliveEnemy(c);
        if (target) damageEnemy(run, target, pw.value, { isAttack: false, source: 'Overwatch' });
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Action resolution                                                   */
  /* ------------------------------------------------------------------ */
  function allDead(c) {
    return c.enemies.every(function (e) { return !e.alive; });
  }

  function actionOutcomeDamage(action, outcome) {
    outcome = outcome || {};
    if (action.id === 'ball') return outcome.bounced ? [BALL_HIT_DAMAGE, BALL_BOUNCE_DAMAGE] : [BALL_HIT_DAMAGE];
    if (action.id === 'sword') return [outcome.perfect ? 3 : 2];
    if (action.id === 'other') {
      const pct = Math.max(0, Math.min(100, Math.round(Number(outcome.percent) || 0)));
      if (pct >= 100) return [4];
      if (pct >= 75) return [3];
      if (pct >= 25) return [2];
      return [1];
    }
    if (action.id === 'launcher') return [2];
    if (action.id === 'linebounce') return [2];
    if (action.id === 'power_stab') return [outcome.perfect ? 3 : 2];
    if (action.id === 'rocket_boots') return [outcome.perfect ? 1 : 0];
    if (action.id === 'sword_toss') return [outcome.perfect ? 2 : 0];
    if (action.id === 'infect') return [outcome.perfect ? 2 : 1];
    if (action.id === 'fireball' || action.id === 'focus') return [];
    return [];
  }
  E.actionOutcomeDamage = actionOutcomeDamage;

  function actionAllowedForClass(action, run) {
    if (!action.classes) return true;
    return action.classes.indexOf(run.classId) !== -1;
  }

  function eligibleTargetsForAction(run, action) {
    if (!run || !run.combat) return [];
    const alive = aliveEnemies(run.combat);
    return action && action.closestOnly ? alive.slice(0, 1) : alive;
  }

  E.eligibleTargets = function (run, actionId) {
    return eligibleTargetsForAction(run, R.actions && R.actions[actionId]);
  };

  E.eligibleUnits = function (run, actionId) {
    const action = R.actions && R.actions[actionId];
    if (!run || !run.combat || !action) return [];
    if (action.target === 'any') {
      return [{ uid: 'player', name: 'You', isPlayer: true }].concat(aliveEnemies(run.combat));
    }
    if (action.target === 'self') {
      return [{ uid: 'player', name: 'You', isPlayer: true }];
    }
    return aliveEnemies(run.combat);
  };

  function moveCardUnlocked(action, run) {
    if (!action.moveCard) return true;
    return !!run.moves && run.moves.indexOf(action.id) !== -1;
  }

  function launcherSplashTargets(combat, target) {
    const idx = combat.enemies.indexOf(target);
    if (idx < 0) return [];
    const left = combat.enemies.slice(0, idx).reverse().find(function (e) { return e.alive; }) || null;
    const right = combat.enemies.slice(idx + 1).find(function (e) { return e.alive; }) || null;
    return [left, right].filter(Boolean);
  }

  E.canUseAction = function (run, actionId) {
    if (!run || run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Not in combat.' };
    const action = R.actions && R.actions[actionId];
    if (!action) return { ok: false, error: 'Unknown action.' };
    if (!actionAllowedForClass(action, run)) return { ok: false, error: 'That action is not available to this class.' };
    if (!actionAllowedByAffinity(action, run)) return { ok: false, error: 'That action is not available with this affinity.' };
    if (!moveCardUnlocked(action, run)) return { ok: false, error: 'That move card has not been unlocked.' };
    if (actionUsesMove(action) && (run.combat.movesThisTurn || 0) >= MOVES_PER_TURN) return { ok: false, error: 'You already used both moves this turn.' };
    if (run.combat.player.sp < (action.spCost || 0)) return { ok: false, error: 'Not enough SP.' };
    if (action.target === 'enemy' && !aliveEnemies(run.combat).length) return { ok: false, error: 'There are no targets.' };
    if (action.target === 'all' && !aliveEnemies(run.combat).length) return { ok: false, error: 'There are no targets.' };
    return { ok: true };
  };

  E.useAction = function (run, actionId, targetUid, outcome, fxEvents) {
    if (!run || run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Not in combat.' };
    const action = R.actions && R.actions[actionId];
    if (!action) return { ok: false, error: 'Unknown action.' };
    if (!actionAllowedForClass(action, run)) return { ok: false, error: 'That action is not available to this class.' };
    if (!actionAllowedByAffinity(action, run)) return { ok: false, error: 'That action is not available with this affinity.' };
    if (!moveCardUnlocked(action, run)) return { ok: false, error: 'That move card has not been unlocked.' };
    const c = run.combat;
    const p = c.player;
    if (actionUsesMove(action) && (c.movesThisTurn || 0) >= MOVES_PER_TURN) return { ok: false, error: 'You already used both moves this turn.' };
    if (p.sp < (action.spCost || 0)) return { ok: false, error: 'Not enough SP.' };

    let target = null;
    if (action.target === 'enemy') {
      const alive = aliveEnemies(c);
      if (action.closestOnly) {
        const closest = alive[0] || null;
        if (!closest) return { ok: false, error: 'Choose a target.' };
        if (targetUid && targetUid !== closest.uid) return { ok: false, error: 'That move can only target the closest enemy.' };
        target = closest;
      } else {
        if (targetUid) target = alive.find(function (e) { return e.uid === targetUid; }) || null;
        if (!target && alive.length === 1) target = alive[0];
        if (!target) return { ok: false, error: 'Choose a target.' };
      }
    } else if (action.target === 'any') {
      if (targetUid === 'player') target = p;
      else if (targetUid) target = c.enemies.find(function (e) { return e.uid === targetUid && e.alive; }) || null;
      if (!target) return { ok: false, error: 'Choose a target.' };
    }

    p.sp -= action.spCost || 0;
    run.stats.actionsUsed += 1;
    if (actionUsesMove(action)) c.movesThisTurn = (c.movesThisTurn || 0) + 1;
    addLog(run, 'You use ' + action.name + '.');

    const prevFxCapture = fxCapture;
    if (Array.isArray(fxEvents)) fxCapture = { events: fxEvents, seq: 0, group: 0 };
    attachRun(run);
    let hpLost = 0;
    let hitCount = 0;
    try {
      if (fxCapture) fxBeginGroup();
      const cls = R.classes[run.classId];

      if (action.id === 'defense_down') {
        const turns = action.statusTurns || 2;
        const targets = aliveEnemies(c);
        targets.forEach(function (e) { addStatus(e, 'defenseDown', turns); });
        addLog(run, targets.length + ' ' + (targets.length === 1 ? 'enemy is' : 'enemies are') + ' marked with Defense Down.');
        settleCombat(run);
        return { ok: true, damage: 0, hits: 0 };
      }

      if (action.id === 'focus') {
        c.movesThisTurn = MOVES_PER_TURN;
        const spGained = p.sp < MAX_SP ? 1 : 0;
        if (spGained) {
          p.sp = Math.min(MAX_SP, p.sp + 1);
          addLog(run, 'Focus trades the rest of your turn for 1 SP.');
        } else {
          addLog(run, 'Focus finds no room for more SP.');
        }
        settleCombat(run);
        return { ok: true, damage: 0, hits: 0, spGained: spGained, endedTurn: true };
      }

      if (action.id === 'fireball') {
        const turns = action.burnTurns || 2;
        const targets = aliveEnemies(c);
        targets.forEach(function (e) { addStatus(e, 'burn', turns); });
        addLog(run, 'Fireball ignites ' + targets.length + (targets.length === 1 ? ' enemy' : ' enemies') + ' for ' + turns + ' turns.');
        settleCombat(run);
        return { ok: true, damage: 0, hits: 0, burned: targets.length };
      }

      if (action.id === 'extra_fire') {
        addStatus(target, 'extraFire', 1);
        addLog(run, (target === p ? 'You gain' : target.name + ' gains') + ' Extra Fire.');
        settleCombat(run);
        return { ok: true, damage: 0, hits: 0, extraFire: target === p ? 'player' : target.uid };
      }

      if (action.id === 'venom') {
        const turns = action.statusTurns || 2;
        const targets = aliveEnemies(c);
        targets.forEach(function (e) { addStatus(e, 'poison', turns); });
        addLog(run, 'Venom poisons ' + targets.length + (targets.length === 1 ? ' enemy' : ' enemies') + ' for ' + turns + ' turns.');
        settleCombat(run);
        return { ok: true, damage: 0, hits: 0, poisoned: targets.length };
      }

      if (action.id === 'dodge') {
        target.statuses.dodge = 1;
        addLog(run, (target === p ? 'You gain' : target.name + ' gains') + ' Dodge 1 until the end of the enemy phase.');
        settleCombat(run);
        return { ok: true, damage: 0, hits: 0, dodge: target === p ? 'player' : target.uid };
      }

      let hits;
      if (action.id === 'linebounce') {
        const targets = aliveEnemies(c);
        hits = targets.map(function (e) { return { target: e, dmg: 2 }; });
        addLog(run, 'Linebounce hits ' + targets.length + (targets.length === 1 ? ' enemy.' : ' enemies.'));
      } else if (action.id === 'launcher') {
        const splash = launcherSplashTargets(c, target);
        hits = [{ target: target, dmg: 2 }].concat(splash.map(function (e) { return { target: e, dmg: 1 }; }));
        if (splash.length) {
          addLog(run, 'Launcher splash hits ' + splash.map(function (e) { return e.name; }).join(' and ') + '.');
        }
      } else {
        hits = actionOutcomeDamage(action, outcome).map(function (dmg) { return { target: target, dmg: dmg }; });
      }

      for (const hit of hits) {
        if (!hit.target || !hit.target.alive) continue;
        if (hit.dmg <= 0) continue;
        let bonus = 0;
        if (cls.firstHitBonus && !c.flags.firstHitUsed) {
          c.flags.firstHitUsed = true;
          bonus = cls.firstHitBonus;
        }
        hitCount += 1;
        hpLost += damageEnemy(run, hit.target, hit.dmg, {
          isAttack: true,
          bonus: bonus,
          ignoreBlock: !!action.pierceBlock,
          ignoreDefense: !!action.pierceDefense
        });
      }

      if (hitCount > 0) {
        triggerExtraFire(run, p, hits.filter(function (hit) { return hit.target && hit.dmg > 0; }).map(function (hit) { return hit.target; }));
      }

      let appliedBurn = false;
      if (action.id === 'rocket_boots' && outcome && outcome.perfect && target && target.alive) {
        addStatus(target, 'burn', action.burnTurns || 2);
        addLog(run, target.name + ' is burning for ' + (action.burnTurns || 2) + ' turns.');
        appliedBurn = true;
      }
      if (action.id === 'infect' && outcome && outcome.perfect && target && target.alive) {
        addStatus(target, 'poison', action.poisonTurns || 2);
        addLog(run, target.name + ' is poisoned for ' + (action.poisonTurns || 2) + ' turns.');
        appliedBurn = true;
      }

      if (hpLost <= 0 && !appliedBurn) addLog(run, action.name + ' does no damage.');
      settleCombat(run);
    } finally {
      detachRun(run);
      fxCapture = prevFxCapture;
    }
    return { ok: true, damage: hpLost, hits: hitCount };
  };

  /* The UI resolves Ball in two visible stages so the first hit lands at the
   * target before the bounce comes back. The atomic bounced path above stays
   * available for simulations and direct engine callers. */
  E.useBallFirstHit = function (run, targetUid, outcome, fxEvents) {
    if (!run || run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Not in combat.' };
    const action = R.actions && R.actions.ball;
    if (!action) return { ok: false, error: 'Unknown action.' };
    if (!actionAllowedForClass(action, run)) return { ok: false, error: 'That action is not available to this class.' };
    const c = run.combat;
    const p = c.player;
    if ((c.movesThisTurn || 0) >= MOVES_PER_TURN) return { ok: false, error: 'You already used both moves this turn.' };
    if (p.sp < (action.spCost || 0)) return { ok: false, error: 'Not enough SP.' };

    const alive = aliveEnemies(c);
    let target = targetUid ? alive.find(function (e) { return e.uid === targetUid; }) || null : null;
    if (!target && alive.length === 1) target = alive[0];
    if (!target) return { ok: false, error: 'Choose a target.' };

    p.sp -= action.spCost || 0;
    run.stats.actionsUsed += 1;
    c.movesThisTurn = (c.movesThisTurn || 0) + 1;
    addLog(run, 'You use ' + action.name + '.');
    const bounceRequested = !!(outcome && outcome.bounced);

    const prevFxCapture = fxCapture;
    if (Array.isArray(fxEvents)) fxCapture = { events: fxEvents, seq: 0, group: 0 };
    attachRun(run);
    let hpLost = 0;
    try {
      if (fxCapture) fxBeginGroup();
      const cls = R.classes[run.classId];
      let bonus = 0;
      if (cls.firstHitBonus && !c.flags.firstHitUsed) {
        c.flags.firstHitUsed = true;
        bonus = cls.firstHitBonus;
      }
      hpLost = damageEnemy(run, target, BALL_HIT_DAMAGE, { isAttack: true, bonus: bonus });
      triggerExtraFire(run, p, [target]);
      if (hpLost <= 0 && !bounceRequested) addLog(run, action.name + ' does no damage.');
      settleCombat(run);
    } finally {
      detachRun(run);
      fxCapture = prevFxCapture;
    }
    return {
      ok: true,
      damage: hpLost,
      hits: 1,
      canBounce: bounceRequested && target.alive && run.phase === 'combat'
    };
  };

  E.useBallBounce = function (run, targetUid, fxEvents) {
    if (!run || run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Not in combat.' };
    const action = R.actions && R.actions.ball;
    if (!action) return { ok: false, error: 'Unknown action.' };
    if (!actionAllowedForClass(action, run)) return { ok: false, error: 'That action is not available to this class.' };
    const target = aliveEnemies(run.combat).find(function (e) { return e.uid === targetUid; }) || null;
    if (!target) return { ok: false, error: 'The ball cannot bounce to that target.' };

    const prevFxCapture = fxCapture;
    if (Array.isArray(fxEvents)) fxCapture = { events: fxEvents, seq: 0, group: 0 };
    attachRun(run);
    let hpLost = 0;
    try {
      if (fxCapture) fxBeginGroup();
      hpLost = damageEnemy(run, target, BALL_BOUNCE_DAMAGE, { isAttack: true });
      triggerExtraFire(run, run.combat.player, [target]);
      settleCombat(run);
    } finally {
      detachRun(run);
      fxCapture = prevFxCapture;
    }
    return { ok: true, damage: hpLost, hits: 1 };
  };

  /* ------------------------------------------------------------------ */
  /* Enemy turn                                                          */
  /* ------------------------------------------------------------------ */
  function executeEnemyAction(run, enemy, opts) {
    opts = opts || {};
    const c = run.combat;
    const p = c.player;
    const def = R.enemies[enemy.defId];
    const patternBefore = enemy.pattern;
    const moveId = patternBefore[enemy.moveIndex % patternBefore.length];
    const move = def.moves[moveId];
    if (!move) throw new Error('Missing enemy move: ' + enemy.defId + '.' + moveId);
    addLog(run, enemy.name + ' uses ' + move.name + '.');
    if (fxCapture) fxBeginGroup();

    if (opts.blocked && move.effects.some(function (eff) { return eff.op === 'atk'; })) {
      addLog(run, 'You block ' + enemy.name + '’s attack.');
    }

    for (const eff of move.effects) {
      if (!enemy.alive || p.hp <= 0) break;
      if (eff.op === 'atk') {
        if (opts.blocked) continue;
        const hits = eff.hits || 1;
        const dmg = enemyAttackDamage(run, enemy, eff.value);
        for (let h = 0; h < hits; h++) {
          if (!enemy.alive || p.hp <= 0) break;
          const res = hurtPlayer(run, dmg, { attack: true, attackerUid: enemy.uid, source: 'enemy' });
          if (res.dodged) {
            addLog(run, 'You dodge ' + enemy.name + '’s attack.');
          } else {
            addLog(run, enemy.name + ' hits you for ' + dmg + (res.blocked ? ' (' + res.blocked + ' blocked)' : '') + '.');
          }
          if (res.hpLoss > 0 && statusOf(p, 'thorns') > 0) {
            const th = statusOf(p, 'thorns');
            addLog(run, 'Thorns lashes ' + enemy.name + ' for ' + th + '.');
            trueDamageEnemy(run, enemy, th, 'Thorns');
          }
          if (p.hp <= 0) break;
        }
      } else if (eff.op === 'blk') {
        const gain = enemyBlockGain(run, enemy, eff.value);
        enemy.block += gain;
        addLog(run, enemy.name + ' gains ' + gain + ' Block.');
      } else if (eff.op === 'buff') {
        addStatus(enemy, eff.status, eff.value);
        addLog(run, enemy.name + ' gains ' + eff.value + ' ' + (R.statusInfo[eff.status] ? R.statusInfo[eff.status].name : eff.status) + '.');
      } else if (eff.op === 'debuff') {
        addStatus(p, eff.status, eff.value);
        addLog(run, enemy.name + ' applies ' + eff.value + ' ' + (R.statusInfo[eff.status] ? R.statusInfo[eff.status].name : eff.status) + ' to you.');
      } else if (eff.op === 'heal') {
        const healAmount = Math.round(eff.value * actScale(run).dmg);
        const actual = Math.min(healAmount, enemy.maxHp - enemy.hp);
        enemy.hp += actual;
        addLog(run, enemy.name + ' repairs ' + actual + ' HP.');
      } else {
        throw new Error('Unknown enemy effect: ' + eff.op);
      }
    }

    if (move.effects.some(function (eff) { return eff.op === 'atk'; }) && enemy.alive && p.hp > 0) {
      triggerExtraFire(run, enemy, [p]);
    }

    if (enemy.pattern === patternBefore) {
      enemy.moveIndex = (enemy.moveIndex + 1) % enemy.pattern.length;
    }
  }

  function beginEnemyTurnInternal(run) {
    const c = run.combat;
    const p = c.player;
    triggerEndPowers(run);
    if (allDead(c)) {
      settleCombat(run);
      return { ok: true };
    }

    if (statusOf(p, 'burn') > 0) {
      p.statuses.burn -= 1;
      hurtPlayer(run, BURN_DAMAGE, { ignoreBlock: true, source: 'enemy' });
      addLog(run, 'Burn deals ' + BURN_DAMAGE + ' to you.');
    }
    if (p.hp <= 0) {
      settleCombat(run);
      return { ok: true };
    }
    if (statusOf(p, 'regen') > 0) {
      healPlayer(run, p.statuses.regen);
      p.statuses.regen -= 1;
    }
    decayTurnStatuses(p);
    settleCombat(run);
    return { ok: true };
  }

  function enemyStartTicks(run, enemy) {
    enemy.block = 0;

    if (statusOf(enemy, 'toxin') > 0) {
      const amt = enemy.statuses.toxin;
      enemy.statuses.toxin -= 1;
      trueDamageEnemy(run, enemy, amt, null);
      addLog(run, 'Toxin deals ' + amt + ' to ' + enemy.name + '.');
      if (!enemy.alive) {
        settleCombat(run);
        return false;
      }
    }
    if (statusOf(enemy, 'poison') > 0) {
      enemy.statuses.poison -= 1;
      trueDamageEnemy(run, enemy, 1, null);
      addLog(run, 'Poison deals 1 to ' + enemy.name + '.');
      if (!enemy.alive) {
        settleCombat(run);
        return false;
      }
    }
    return true;
  }

  function enemyTurnStepInternal(run, enemyUid, blocked) {
    const c = run.combat;
    const p = c.player;
    const enemy = c.enemies.find(function (e) { return e.uid === enemyUid; });
    if (!enemy || !enemy.alive) return { ok: true, skipped: true, enemyAlive: false };
    if (!enemyStartTicks(run, enemy)) {
      return { ok: true, skipped: true, enemyAlive: false, phase: run.phase };
    }

    executeEnemyAction(run, enemy, { blocked: !!blocked });
    settleCombat(run);
    if (run.phase !== 'combat') return { ok: true, skipped: false, enemyAlive: enemy.alive, phase: run.phase };
    if (p.hp <= 0) return { ok: true, skipped: false, enemyAlive: enemy.alive, phase: run.phase };
    if (!enemy.alive) {
      settleCombat(run);
      return { ok: true, skipped: false, enemyAlive: false, phase: run.phase };
    }

    if (statusOf(enemy, 'burn') > 0) {
      enemy.statuses.burn -= 1;
      trueDamageEnemy(run, enemy, BURN_DAMAGE, null);
      addLog(run, 'Burn deals ' + BURN_DAMAGE + ' to ' + enemy.name + '.');
    }
    if (enemy.alive) decayTurnStatuses(enemy);
    if (enemy.alive) summonLowTierEnemy(run, enemy);
    settleCombat(run);
    return { ok: true, skipped: false, enemyAlive: enemy.alive, phase: run.phase };
  }

  function finishEnemyTurnInternal(run) {
    if (run.phase === 'combat' && run.combat.player.hp > 0) {
      const c = run.combat;
      /* Dodge 1 lasts through exactly one enemy phase. */
      if (c.player.statuses) c.player.statuses.dodge = 0;
      c.enemies.forEach(function (enemy) {
        if (enemy.statuses && enemy.statuses.dodge) enemy.statuses.dodge = 0;
      });
      startPlayerTurn(run, false);
    }
    return { ok: true };
  }

  E.beginEnemyTurn = function (run, fxEvents) {
    if (!run || run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Not in combat.' };
    const prevFxCapture = fxCapture;
    if (Array.isArray(fxEvents)) fxCapture = { events: fxEvents, seq: 0, group: 0 };
    attachRun(run);
    try {
      return beginEnemyTurnInternal(run);
    } finally {
      detachRun(run);
      fxCapture = prevFxCapture;
    }
  };

  E.enemyTurnStep = function (run, enemyUid, blocked, fxEvents) {
    if (!run || run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Not in combat.' };
    const prevFxCapture = fxCapture;
    if (Array.isArray(fxEvents)) fxCapture = { events: fxEvents, seq: 0, group: 0 };
    attachRun(run);
    try {
      return enemyTurnStepInternal(run, enemyUid, blocked);
    } finally {
      detachRun(run);
      fxCapture = prevFxCapture;
    }
  };

  E.finishEnemyTurn = function (run) {
    if (!run || run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Not in combat.' };
    attachRun(run);
    try {
      return finishEnemyTurnInternal(run);
    } finally {
      detachRun(run);
    }
  };

  E.enemyTurnPreview = function (run, enemyUid) {
    if (!run || run.phase !== 'combat' || !run.combat) return null;
    const enemy = run.combat.enemies.find(function (e) { return e.uid === enemyUid; });
    if (!enemy || !enemy.alive) return null;
    const def = R.enemies[enemy.defId];
    if (!def) return null;
    const moveId = enemy.pattern[enemy.moveIndex % enemy.pattern.length];
    const move = def.moves[moveId];
    if (!move) return null;
    const styleId = def.attackStyle || 'rush';
    const style = (R.attackStyles && R.attackStyles[styleId]) || { blockMs: 1000, name: 'Rush' };
    return {
      uid: enemy.uid,
      moveId: moveId,
      name: move.name,
      effects: move.effects,
      hasAttack: move.effects.some(function (eff) { return eff.op === 'atk'; }),
      attackStyle: styleId,
      blockMs: style.blockMs,
      styleName: style.name,
      toxin: statusOf(enemy, 'toxin'),
      poison: statusOf(enemy, 'poison'),
      hp: enemy.hp
    };
  };

  /* Atomic enemy-turn helper. It cannot ask the player for a revive decision,
   * so it auto-takes the run revive; the staged enemy-turn API used by the UI
   * pauses with combat.pendingRevive instead. */
  E.endTurn = function (run, fxEvents) {
    if (run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Not in combat.' };
    const prevFxCapture = fxCapture;
    const prevReviveMode = run.reviveMode;
    if (Array.isArray(fxEvents)) fxCapture = { events: fxEvents, seq: 0, group: 0 };
    attachRun(run);
    run.reviveMode = 'auto';
    try {
      beginEnemyTurnInternal(run);
      if (run.phase === 'combat') {
        const c = run.combat;
        for (const enemy of c.enemies.slice()) {
          if (run.phase !== 'combat') break;
          if (!enemy.alive) continue;
          enemyTurnStepInternal(run, enemy.uid, false);
          if (run.phase !== 'combat') break;
          if (c.player.hp <= 0) break;
        }
        if (run.phase === 'combat' && c.player.hp > 0) finishEnemyTurnInternal(run);
      }
    } finally {
      detachRun(run);
      if (prevReviveMode === undefined) delete run.reviveMode;
      else run.reviveMode = prevReviveMode;
      fxCapture = prevFxCapture;
    }
    return { ok: true };
  };

  /* Resolve the ask-mode revive prompt. A revived enemy-phase death ends the
   * enemy phase and starts the player's next turn; a lethal start-of-turn
   * damage tick resumes the interrupted player turn. */
  E.resolveReviveChoice = function (run, revive) {
    if (!run || run.phase !== 'combat' || !run.combat || !run.combat.pendingRevive) {
      return { ok: false, error: 'No revive decision is pending.' };
    }
    const c = run.combat;
    const p = c.player;
    const takeRevive = revive === true || revive === 'revive' || revive === 'self';
    if (!takeRevive) {
      c.pendingRevive = null;
      run.hp = 0;
      c.result = 'defeat';
      run.phase = 'defeat';
      run.finished = true;
      addLog(run, 'You bleed out.');
      addLog(run, 'You fall.');
      return { ok: true, revived: false, defeated: true, phase: run.phase };
    }
    if (!revivesAvailable(run)) {
      c.pendingRevive = null;
      c.result = 'defeat';
      run.phase = 'defeat';
      run.finished = true;
      addLog(run, 'You bleed out.');
      addLog(run, 'You fall.');
      return { ok: true, revived: false, defeated: true, phase: run.phase };
    }
    const pending = c.pendingRevive;
    c.pendingRevive = null;
    tryRunRevive(run);
    run.hp = p.hp;
    if (pending.source === 'turnStart') {
      finishPlayerTurnStart(run, pending.spGained || 0);
    } else {
      finishEnemyTurnInternal(run);
    }
    return { ok: true, revived: true, hp: p.hp, source: pending.source, phase: run.phase };
  };

  /* ------------------------------------------------------------------ */
  /* Winning, losing, rewards                                             */
  /* ------------------------------------------------------------------ */
  function settleCombat(run) {
    if (run.phase !== 'combat' || !run.combat) return;
    const c = run.combat;
    const p = c.player;
    run.hp = Math.max(0, p.hp);
    run.sp = Math.max(0, Math.min(MAX_SP, p.sp || 0));

    if (p.hp <= 0) {
      /* A pending revive keeps the run in combat until the player chooses. */
      if (c.pendingRevive) return;
      c.result = 'defeat';
      run.phase = 'defeat';
      run.finished = true;
      addLog(run, 'You fall.');
      return;
    }

    if (!allDead(c)) return;

    c.result = 'victory';
    const baseHeal = Math.min(run.maxHp - run.hp, POST_BATTLE_HEAL);
    if (baseHeal > 0) {
      run.hp += baseHeal;
      p.hp = run.hp;
      addLog(run, 'You recover ' + baseHeal + ' HP after the battle.');
    }
    let heal = 0;
    for (const gearId of run.gear) {
      const gear = R.gearById[gearId];
      if (gear && gear.postCombatHeal) heal += gear.postCombatHeal;
    }
    if (heal > 0) {
      const actual = Math.min(run.maxHp - run.hp, heal);
      if (actual > 0) {
        run.hp += actual;
        p.hp = run.hp;
        addLog(run, 'Ration Pack restores ' + actual + ' HP.');
      }
    }
    run.phase = 'reward';
    generateRewards(run);
  }

  function pickRarity(run, weights) {
    return U.rng.weightPick(run, Object.keys(weights).map(function (r) { return { value: r, weight: weights[r] }; }));
  }

  /* Elite move drops deliberately include the four starter-card options in
   * addition to the normal move-card list. Card Choice removes only the one
   * starter the player already owns; the other three remain eligible. */
  function eliteMoveCardPool(run) {
    const owned = Array.isArray(run.moves) ? run.moves : [];
    const ids = [];
    (R.moveCardIds || []).concat(R.starterCardIds || []).forEach(function (id) {
      if (ids.indexOf(id) === -1) ids.push(id);
    });
    return ids.filter(function (id) {
      const action = R.actions[id];
      return action && action.moveCard === true && owned.indexOf(id) === -1 && actionAllowedForClass(action, run);
    });
  }
  E.eliteMoveCardPool = eliteMoveCardPool;

  function generateRewards(run) {
    const c = run.combat;
    const kind = c.kind;
    const baseCredits = kind === 'boss' ? U.rng.int(run, 70, 85) : kind === 'elite' ? U.rng.int(run, 40, 50) : U.rng.int(run, 18, 26);
    let credits = baseCredits;
    if (hasGear(run, 'cache')) credits = Math.round(credits * 1.25);
    run.credits += credits;

    const intel = addIntel(run, kind === 'boss' ? 5 : kind === 'elite' ? 2 : 1);

    let gears = [];
    if (kind === 'elite' || kind === 'boss') {
      const count = kind === 'boss' ? 3 : 2;
      const pool = R.gear.filter(function (g) { return !hasGear(run, g.id); });
      const shuffled = U.rng.shuffle(run, pool.slice());
      gears = shuffled.slice(0, count).map(function (g) { return g.id; });
    }

    let moveId = null;
    if (kind === 'elite') {
      const movePool = eliteMoveCardPool(run);
      if (movePool.length) moveId = U.rng.pick(run, movePool);
    }

    run.rewards = {
      kind: kind,
      credits: credits,
      intel: intel,
      gears: gears,
      moveId: moveId,
      turns: c.turn
    };
  }

  E.claimRewards = function (run, choices) {
    choices = choices || {};
    if (run.phase !== 'reward' || !run.rewards) return { ok: false, error: 'No rewards to claim.' };
    const rew = run.rewards;
    if (choices.gearId) {
      if (rew.gears.indexOf(choices.gearId) === -1) return { ok: false, error: 'That gear is not on offer.' };
      if (!hasGear(run, choices.gearId)) run.gear.push(choices.gearId);
    }
    if (rew.moveId) {
      if (!Array.isArray(run.moves)) run.moves = [];
      if (run.moves.indexOf(rew.moveId) === -1) run.moves.push(rew.moveId);
    }
    advanceAfterNode(run);
    return { ok: true };
  };

  /* ------------------------------------------------------------------ */
  /* Intent preview                                                      */
  /* ------------------------------------------------------------------ */
  E.getIntent = function (run, enemy) {
    if (!enemy || !enemy.alive) return null;
    const def = R.enemies[enemy.defId];
    const moveId = enemy.pattern[enemy.moveIndex % enemy.pattern.length];
    const move = def.moves[moveId];
    if (!move) return null;
    const parts = [];
    move.effects.forEach(function (eff) {
      if (eff.op === 'atk') {
        parts.push({ kind: 'atk', value: enemyAttackDamage(run, enemy, eff.value), hits: eff.hits || 1 });
      } else if (eff.op === 'blk') {
        parts.push({ kind: 'blk', value: enemyBlockGain(run, enemy, eff.value) });
      } else if (eff.op === 'buff') {
        parts.push({ kind: 'buff', status: eff.status, value: eff.value });
      } else if (eff.op === 'debuff') {
        parts.push({ kind: 'debuff', status: eff.status, value: eff.value });
      } else if (eff.op === 'heal') {
        parts.push({ kind: 'heal', value: eff.value });
      }
    });
    return { moveId: moveId, name: move.name, parts: parts };
  };

  /* ------------------------------------------------------------------ */
  /* Shop                                                                */
  /* ------------------------------------------------------------------ */
  function priceFor(run, base) {
    const discount = hasGear(run, 'ledger') ? 0.2 : 0;
    return Math.max(1, Math.round(base * (1 - discount)));
  }

  function generateShop(run) {
    const weights = { common: 5, uncommon: 3, rare: 1 };
    let gear = null;
    const unowned = R.gear.filter(function (g) { return !hasGear(run, g.id); });
    if (unowned.length) {
      const rarityPick = pickRarity(run, weights);
      let options = unowned.filter(function (g) { return g.rarity === rarityPick; });
      if (!options.length) options = unowned;
      const g = U.rng.pick(run, options);
      gear = { gearId: g.id, price: priceFor(run, GEAR_PRICE[g.rarity]), sold: false };
    }

    return {
      gear: gear,
      services: {
        heal: { price: priceFor(run, 35), used: false }
      }
    };
  }

  E.shopBuyGear = function (run) {
    if (run.phase !== 'shop' || !run.shop) return { ok: false, error: 'No shop.' };
    const item = run.shop.gear;
    if (!item || item.sold) return { ok: false, error: 'Already sold.' };
    if (run.credits < item.price) return { ok: false, error: 'Not enough CRED.' };
    run.credits -= item.price;
    item.sold = true;
    if (!hasGear(run, item.gearId)) run.gear.push(item.gearId);
    return { ok: true };
  };

  E.shopBuyHeal = function (run) {
    if (run.phase !== 'shop' || !run.shop) return { ok: false, error: 'No shop.' };
    const svc = run.shop.services.heal;
    if (svc.used) return { ok: false, error: 'Already used.' };
    if (run.hp >= run.maxHp) return { ok: false, error: 'Already at full HP.' };
    if (run.credits < svc.price) return { ok: false, error: 'Not enough CRED.' };
    run.credits -= svc.price;
    svc.used = true;
    const heal = Math.max(1, Math.floor(run.maxHp * 0.3));
    run.hp = Math.min(run.maxHp, run.hp + heal);
    return { ok: true };
  };

  E.leaveShop = function (run) {
    if (run.phase !== 'shop') return { ok: false, error: 'No shop.' };
    advanceAfterNode(run);
    return { ok: true };
  };

  /* ------------------------------------------------------------------ */
  /* Rest                                                                */
  /* ------------------------------------------------------------------ */
  E.restHeal = function (run) {
    if (run.phase !== 'rest') return { ok: false, error: 'Not at a safehouse.' };
    if (run.hp >= run.maxHp) return { ok: false, error: 'Already at full HP.' };
    const heal = Math.max(1, Math.floor(run.maxHp * 0.3));
    run.hp = Math.min(run.maxHp, run.hp + heal);
    advanceAfterNode(run);
    return { ok: true };
  };

  E.restSkip = function (run) {
    if (run.phase !== 'rest') return { ok: false, error: 'Not at a safehouse.' };
    advanceAfterNode(run);
    return { ok: true };
  };

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */
  function addRandomGear(run) {
    const pool = R.gear.filter(function (g) { return !hasGear(run, g.id); });
    if (!pool.length) return null;
    const g = U.rng.pick(run, pool);
    run.gear.push(g.id);
    return g;
  }

  function applyEventEffects(run, effects) {
    const lines = [];
    (effects || []).forEach(function (eff) {
      if (eff.op === 'credits') {
        run.credits = Math.max(0, run.credits + eff.value);
        lines.push((eff.value >= 0 ? 'Gained ' : 'Lost ') + Math.abs(eff.value) + ' CRED.');
      } else if (eff.op === 'heal') {
        const actual = Math.min(Math.max(0, eff.value), run.maxHp - run.hp);
        run.hp += actual;
        lines.push('Healed ' + actual + ' HP.');
      } else if (eff.op === 'loseHp') {
        const dmg = Math.min(Math.max(0, eff.value), Math.max(0, run.hp - 1));
        run.hp -= dmg;
        lines.push(dmg > 0 ? 'Lost ' + dmg + ' HP.' : 'You steady yourself.');
      } else if (eff.op === 'maxHp') {
        run.maxHp += eff.value;
        run.hp = Math.min(run.maxHp, run.hp + eff.value);
        lines.push('Max HP +' + eff.value + '.');
      } else if (eff.op === 'addRandomGear') {
        for (let i = 0; i < (eff.count || 1); i++) {
          const g = addRandomGear(run);
          if (g) lines.push('Acquired ' + g.name + '.');
          else lines.push('You find only scrap.');
        }
      } else {
        throw new Error('Unknown event effect: ' + eff.op);
      }
    });
    return lines;
  }

  E.chooseEvent = function (run, index) {
    if (run.phase !== 'event' || !run.event) return { ok: false, error: 'No event.' };
    const ev = R.events.find(function (e) { return e.id === run.event.id; });
    if (!ev) return { ok: false, error: 'Event not found.' };
    const choice = ev.choices[index];
    if (!choice) return { ok: false, error: 'Unknown choice.' };
    if (choice.requireCredits && run.credits < choice.requireCredits) return { ok: false, error: 'Not enough CRED.' };
    const lines = applyEventEffects(run, choice.effects || []);
    run.eventResult = {
      id: ev.id,
      title: ev.title,
      chosen: choice.label,
      text: choice.text || '',
      lines: lines
    };
    run.phase = 'eventResult';
    return { ok: true, lines: lines };
  };

  E.leaveEvent = function (run) {
    if (run.phase !== 'eventResult') return { ok: false, error: 'Nothing to leave.' };
    advanceAfterNode(run);
    return { ok: true };
  };

  /* ------------------------------------------------------------------ */
  /* Meta                                                                */
  /* ------------------------------------------------------------------ */
  function ensureMeta(meta) {
    if (!meta) throw new Error('Meta required.');
    if (!Array.isArray(meta.unlocked)) meta.unlocked = ['vanguard', 'ghost'];
    ['intel', 'runs', 'wins', 'bestAct'].forEach(function (k) {
      if (typeof meta[k] !== 'number' || !isFinite(meta[k])) meta[k] = 0;
    });
    return meta;
  }

  E.unlockClass = function (meta, classId) {
    ensureMeta(meta);
    const cls = R.classes[classId];
    if (!cls) return { ok: false, error: 'Unknown class.' };
    if (meta.unlocked.indexOf(classId) !== -1) return { ok: false, error: 'Already unlocked.' };
    if (meta.intel < cls.unlockCost) return { ok: false, error: 'Not enough INTEL.' };
    meta.intel -= cls.unlockCost;
    meta.unlocked.push(classId);
    return { ok: true };
  };

  E.completeRun = function (run, meta) {
    ensureMeta(meta);
    if (run.completed) return run.summary;
    if (run.phase !== 'victory' && run.phase !== 'defeat') return null;
    if (run.combat) run.hp = run.combat.player.hp;
    const victory = run.phase === 'victory';
    const summary = {
      victory: victory,
      abandoned: !!run.abandoned,
      classId: run.classId,
      affinityId: run.affinityId,
      doctrineId: run.doctrineId,
      actsCleared: run.stats.actsCleared,
      roomsCleared: run.stats.roomsCleared,
      enemiesKilled: run.stats.enemiesKilled,
      actionsUsed: run.stats.actionsUsed,
      damageDealt: run.stats.damageDealt,
      damageTaken: run.stats.damageTaken,
      intel: Math.round((run.intelEarned || 0) * 100) / 100,
      credits: run.credits,
      durationMs: Math.max(0, Date.now() - run.startedAt),
      hp: run.hp,
      maxHp: run.maxHp,
      act: run.act
    };
    meta.intel = Math.round((meta.intel + (run.intelEarned || 0)) * 100) / 100;
    meta.runs += 1;
    if (victory) meta.wins += 1;
    meta.bestAct = Math.max(meta.bestAct, run.stats.actsCleared);
    run.completed = true;
    run.summary = summary;
    run.result = victory ? 'victory' : 'defeat';
    return summary;
  };

  E.abandonRun = function (run, meta) {
    if (run.completed) return run.summary;
    run.abandoned = true;
    if (run.phase !== 'victory' && run.phase !== 'defeat') {
      if (run.combat) run.hp = run.combat.player.hp;
      run.phase = 'defeat';
      run.finished = true;
    }
    return E.completeRun(run, meta);
  };

  /* Getters used by the UI/tests. */
  E.getStatuses = function (unit) {
    const out = [];
    if (!unit || !unit.statuses) return out;
    STATUS_KEYS.forEach(function (k) {
      if (unit.statuses[k] > 0) out.push({ key: k, value: unit.statuses[k] });
    });
    return out;
  };

  E.emptyStatuses = emptyStatuses;
  E.startCombat = startCombat;
  E.generateShop = generateShop;
  E.advanceAfterNode = advanceAfterNode;
})(typeof window !== 'undefined' ? window : globalThis);
