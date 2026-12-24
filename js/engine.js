/* RECON — deterministic game engine. No DOM dependencies. */
(function (global) {
  'use strict';
  const R = (global.Recon = global.Recon || {});
  const U = R.util;
  const E = (R.engine = {});

  const START_CREDITS = 60;
  const START_NRG = 3;
  const BASE_DRAW = 5;
  const HAND_CAP = 10;
  const STAGES = 7;
  const ACTS = 3;

  E.START_CREDITS = START_CREDITS;
  E.START_NRG = START_NRG;
  E.BASE_DRAW = BASE_DRAW;
  E.HAND_CAP = HAND_CAP;
  E.STAGES = STAGES;
  E.ACTS = ACTS;

  const DEBUFFS = ['vulnerable', 'weak', 'frail', 'burn', 'toxin'];
  const STATUS_KEYS = ['strength', 'dexterity', 'vulnerable', 'weak', 'frail', 'burn', 'toxin', 'regen', 'thorns'];
  const RARITY_WEIGHTS = {
    combat: { common: 0.6, uncommon: 0.32, rare: 0.08 },
    elite: { common: 0.35, uncommon: 0.45, rare: 0.2 },
    boss: { common: 0.15, uncommon: 0.45, rare: 0.4 }
  };
  const CARD_PRICE = { common: 45, uncommon: 70, rare: 105 };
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
    ['vulnerable', 'weak', 'frail'].forEach(function (k) {
      if (statusOf(unit, k) > 0) unit.statuses[k] -= 1;
    });
  }

  function hasGear(run, id) {
    return !!run.gear && run.gear.indexOf(id) !== -1;
  }

  function addLog(run, text) {
    if (!run.combat) return;
    run.combat.log.push(text);
    if (run.combat.log.length > 80) run.combat.log.splice(0, run.combat.log.length - 80);
  }

  /* Optional presentation capture. Callers can pass an array to playCard/endTurn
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

  function newCardInst(run, cardId, upgraded) {
    return { uid: 'c' + run.nextUid++, id: cardId, upgraded: !!upgraded };
  }

  function addCardToDeck(run, cardId, upgraded) {
    const inst = newCardInst(run, cardId, upgraded);
    run.deck.push(inst);
    return inst;
  }

  function aliveEnemies(combat) {
    return combat.enemies.filter(function (e) { return e.alive; });
  }

  function randomAliveEnemy(combat) {
    const list = aliveEnemies(combat);
    if (!list.length) return null;
    return U.rng.pick(combat.__run, list);
  }

  function cardView(inst) {
    return R.cardData(inst.id, inst.upgraded);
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
    const weaponId = opts.weaponId || 'knife';
    const doctrineId = opts.doctrineId || 'breach';
    const cls = R.classes[classId];
    const weapon = R.weapons[weaponId];
    const doctrine = R.doctrines[doctrineId];
    if (!cls) throw new Error('Unknown class: ' + classId);
    if (!weapon) throw new Error('Unknown weapon: ' + weaponId);
    if (!doctrine) throw new Error('Unknown doctrine: ' + doctrineId);
    const seed = opts.seed != null ? (opts.seed >>> 0) : ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0);

    const run = {
      v: 1,
      seed: seed,
      rngState: seed || 1,
      classId: classId,
      weaponId: weaponId,
      doctrineId: doctrineId,
      act: 0,
      hp: 0,
      maxHp: cls.hp + (weapon.maxHp || 0),
      credits: START_CREDITS,
      deck: [],
      gear: [],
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
        roomsCleared: 0, enemiesKilled: 0, cardsPlayed: 0, damageDealt: 0,
        damageTaken: 0, elites: 0, bosses: 0, actsCleared: 0
      }
    };
    run.hp = run.maxHp;

    for (const cardId in cls.deck) {
      for (let i = 0; i < cls.deck[cardId]; i++) addCardToDeck(run, cardId, false);
    }
    addCardToDeck(run, weapon.card, false);
    addCardToDeck(run, doctrine.card, false);

    generateActMap(run);
    return run;
  };

  function allowedAtStage(stage, type) {
    if (stage === 0) return type === 'combat' || type === 'event';
    return true;
  }

  function generateActMap(run) {
    const stages = [];
    for (let s = 0; s < STAGES; s++) stages.push([null, null]);
    const limits = { combat: 99, elite: 2, event: 3, rest: 3, shop: 2 };
    const counts = { combat: 0, elite: 0, event: 0, rest: 0, shop: 0 };
    const fillWeights = { combat: 5, elite: 1.8, event: 2, rest: 1.4, shop: 1 };

    function place(type) {
      if (counts[type] >= limits[type]) return false;
      const slots = [];
      for (let s = 0; s < STAGES; s++) {
        if (!allowedAtStage(s, type)) continue;
        if (stages[s][0] === type || stages[s][1] === type) continue;
        for (let k = 0; k < 2; k++) if (stages[s][k] === null) slots.push([s, k]);
      }
      if (!slots.length) return false;
      const slot = U.rng.pick(run, slots);
      stages[slot[0]][slot[1]] = type;
      counts[type]++;
      return true;
    }

    function findEmpty() {
      const empties = [];
      for (let s = 0; s < STAGES; s++) for (let k = 0; k < 2; k++) if (stages[s][k] === null) empties.push([s, k]);
      return empties;
    }

    /* Guaranteed stops so every act offers at least one of each key node. */
    place('elite');
    place('shop');
    place('rest');
    place('event');

    while (findEmpty().length) {
      const empties = findEmpty();
      const slot = U.rng.pick(run, empties);
      const stage = slot[0], k = slot[1];
      const other = stages[stage][k === 0 ? 1 : 0];
      const choices = Object.keys(limits).filter(function (type) {
        return counts[type] < limits[type] && allowedAtStage(stage, type) && type !== other;
      });
      if (!choices.length) {
        /* Soft caps can be exceeded to avoid two identical nodes in one stage. */
        const fallback = Object.keys(limits).filter(function (type) {
          return allowedAtStage(stage, type) && type !== other;
        });
        if (fallback.length) {
          const type = U.rng.weightPick(run, fallback.map(function (t) { return { value: t, weight: fillWeights[t] }; }));
          stages[stage][k] = type;
          counts[type]++;
          continue;
        }
        stages[stage][k] = 'combat';
        counts.combat++;
        continue;
      }
      const pickedType = U.rng.weightPick(run, choices.map(function (t) { return { value: t, weight: fillWeights[t] }; }));
      stages[stage][k] = pickedType;
      counts[pickedType]++;
    }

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
    if (kind === 'boss') return R.encounters.boss[run.act].slice();
    const pool = kind === 'elite' ? R.encounters.elite[run.act] : R.encounters.normal[run.act];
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
      if (idx !== 0 && idx !== 1) return { ok: false, error: 'Pick a route.' };
      if (!map.stages[map.stageIndex][idx]) return { ok: false, error: 'That route is sealed.' };
      nodeType = map.stages[map.stageIndex][idx];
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
        run.intelEarned += 5;
        run.actClear = { fromAct: run.act, healed: healed, intel: 5 };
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

  function enemyBlockGain(run, enemy, base) {
    let v = Math.round(base * actScale(run).dmg) + statusOf(enemy, 'dexterity');
    if (statusOf(enemy, 'frail') > 0) v = Math.floor(v * 0.75);
    return Math.max(0, v);
  }

  function enemyAttackDamage(run, enemy, base) {
    let v = Math.round(base * actScale(run).dmg) + statusOf(enemy, 'strength');
    if (statusOf(enemy, 'weak') > 0) v = Math.floor(v * 0.75);
    if (statusOf(run.combat.player, 'vulnerable') > 0) v = Math.floor(v * 1.5);
    return Math.max(0, v);
  }

  function startCombat(run, kind, enemyIds) {
    const player = {
      hp: run.hp,
      block: 0,
      nrg: 0,
      maxNrg: START_NRG,
      statuses: emptyStatuses(),
      powers: [],
      drawPile: [],
      hand: [],
      discard: [],
      exhaust: []
    };
    const combat = {
      kind: kind,
      turn: 0,
      player: player,
      enemies: [],
      flags: {
        firstTurnDraw: 0,
        firstTurnEnergy: 0,
        firstAttackUsed: false,
        attackBonus: 0
      },
      log: [],
      cardsPlayedThisTurn: 0,
      result: null
    };

    enemyIds.forEach(function (defId, i) {
      const def = R.enemies[defId];
      if (!def) throw new Error('Unknown enemy: ' + defId);
      const hp = Math.max(1, Math.round(U.rng.int(run, def.hp[0], def.hp[1]) * actScale(run).hp));
      combat.enemies.push({
        uid: 'e' + (i + 1),
        defId: defId,
        name: def.name,
        hp: hp,
        maxHp: hp,
        block: 0,
        statuses: emptyStatuses(),
        alive: true,
        moveIndex: 0,
        pattern: def.pattern.slice(),
        phase2: false
      });
    });

    const pile = run.deck.map(function (inst) {
      return { uid: inst.uid, id: inst.id, upgraded: !!inst.upgraded };
    });
    U.rng.shuffle(run, pile);
    player.drawPile = pile;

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
    const weapon = R.weapons[run.weaponId];
    const doctrine = R.doctrines[run.doctrineId];

    if (weapon.firstTurnDraw) c.flags.firstTurnDraw += weapon.firstTurnDraw;
    if (doctrine.firstTurnDraw) c.flags.firstTurnDraw += doctrine.firstTurnDraw;
    if (weapon.startStrength) addStatus(p, 'strength', weapon.startStrength);
    if (doctrine.startStrength) addStatus(p, 'strength', doctrine.startStrength);
    if (doctrine.startBlock) p.block += doctrine.startBlock;

    if (cls.startBlock) p.block += cls.startBlock;
    if (cls.startVulnerableAll) {
      aliveEnemies(c).forEach(function (e) { addStatus(e, 'vulnerable', cls.startVulnerableAll); });
    }

    for (const gearId of run.gear) {
      const gear = R.gearById[gearId];
      if (!gear) continue;
      if (gear.firstTurnDraw) c.flags.firstTurnDraw += gear.firstTurnDraw;
      if (gear.firstTurnEnergy) c.flags.firstTurnEnergy += gear.firstTurnEnergy;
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

  function startPlayerTurn(run, first) {
    const c = run.combat;
    const p = c.player;
    c.turn += 1;
    if (!first) p.block = 0;
    p.nrg = START_NRG + (first ? (c.flags.firstTurnEnergy || 0) : 0);
    c.flags.firstAttackUsed = false;
    c.flags.attackBonus = 0;
    c.cardsPlayedThisTurn = 0;

    /* Toxin ticks at the start of the afflicted unit's turn. */
    if (statusOf(p, 'toxin') > 0) {
      const amt = p.statuses.toxin;
      p.statuses.toxin -= 1;
      hurtPlayer(run, amt, { ignoreBlock: true });
      addLog(run, 'Toxin deals ' + amt + ' to you.');
    }
    settleCombat(run);
    if (run.phase !== 'combat') return;

    triggerStartPowers(run);
    settleCombat(run);
    if (run.phase !== 'combat') return;

    const count = BASE_DRAW + (first ? (c.flags.firstTurnDraw || 0) : 0);
    drawCards(run, count);
    addLog(run, '— Turn ' + c.turn + ' —');
  }

  function drawCards(run, count) {
    const c = run.combat;
    const p = c.player;
    let drawn = 0;
    for (let i = 0; i < count; i++) {
      if (!p.drawPile.length) {
        if (!p.discard.length) break;
        p.drawPile = U.rng.shuffle(run, p.discard);
        p.discard = [];
      }
      const card = p.drawPile.pop();
      if (p.hand.length >= HAND_CAP) {
        p.discard.push(card);
      } else {
        p.hand.push(card);
      }
      drawn++;
    }
    return drawn;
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

  function hurtPlayer(run, amount, opts) {
    opts = opts || {};
    const c = run.combat;
    const p = c.player;
    const incoming = Math.max(0, Math.floor(amount));
    const hpBefore = p.hp;
    const blockBefore = p.block;
    let dmg = incoming;
    let blocked = 0;
    if (!opts.ignoreBlock) {
      blocked = Math.min(p.block, dmg);
      p.block -= blocked;
      dmg -= blocked;
    }
    const hpLoss = dmg;
    if (hpLoss > 0) {
      p.hp = Math.max(0, p.hp - hpLoss);
      run.stats.damageTaken += hpLoss;
      tryBeacon(run);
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
        maxHp: run.maxHp
      });
    }
    return { blocked: blocked, hpLoss: hpLoss };
  }

  function trueDamageEnemy(run, enemy, amount, source) {
    if (!enemy.alive) return 0;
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
    let amount = Math.max(0, base);
    if (opts.isAttack) {
      amount += statusOf(p, 'strength');
      if (opts.bonus) amount += opts.bonus;
      if (statusOf(p, 'weak') > 0) amount = Math.floor(amount * 0.75);
    }
    if (statusOf(enemy, 'vulnerable') > 0) amount = Math.floor(amount * 1.5);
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
  /* Card resolution                                                     */
  /* ------------------------------------------------------------------ */
  function conditionMet(run, eff, ctx) {
    if (!eff.if) return true;
    const p = run.combat.player;
    if (eff.if === 'hasBlock') return p.block > 0;
    if (eff.if === 'targetVulnerable') return !!ctx.target && ctx.target.alive && statusOf(ctx.target, 'vulnerable') > 0;
    if (eff.if === 'targetDebuffed') return !!ctx.target && ctx.target.alive && hasAnyDebuff(ctx.target);
    return true;
  }

  function resolveCard(run, cardDef, cardInst, target) {
    const c = run.combat;
    const p = c.player;
    const ctx = {
      card: cardDef,
      cardInst: cardInst,
      target: target || null,
      appliedDebuff: false,
      source: cardDef.name
    };

    for (const eff of cardDef.effects || []) {
      if (!conditionMet(run, eff, ctx)) continue;
      executeCardEffect(run, eff, ctx);
      if (allDead(c)) break;
    }

    const cls = R.classes[run.classId];
    if (cls.siphonBlock && ctx.appliedDebuff) gainBlock(run, cls.siphonBlock);
    return ctx;
  }

  function allDead(c) {
    return c.enemies.every(function (e) { return !e.alive; });
  }

  function executeCardEffect(run, eff, ctx) {
    const c = run.combat;
    const p = c.player;
    switch (eff.op) {
      case 'dmg': {
        let mode = eff.target;
        if (!mode) mode = ctx.card.target === 'all' ? 'all' : 'enemy';
        let targets;
        if (mode === 'all') targets = aliveEnemies(c);
        else if (mode === 'random') {
          const t = randomAliveEnemy(c);
          targets = t ? [t] : [];
        } else {
          targets = ctx.target && ctx.target.alive ? [ctx.target] : [];
        }
        if (!targets.length) break;
        const hits = eff.hits || 1;
        let bonus = 0;
        if (ctx.card.type === 'attack' && c.flags.attackBonus > 0) {
          bonus = c.flags.attackBonus;
          c.flags.attackBonus = 0;
        }
        for (let h = 0; h < hits; h++) {
          for (const t of targets) {
            if (!t.alive) continue;
            damageEnemy(run, t, eff.value, { isAttack: ctx.card.type === 'attack', bonus: bonus });
            bonus = 0;
          }
        }
        break;
      }
      case 'block':
        gainBlock(run, eff.value);
        break;
      case 'apply': {
        const mode = eff.target || 'enemy';
        if (mode === 'self') {
          addStatus(p, eff.status, eff.value);
        } else {
          const targets = mode === 'all' ? aliveEnemies(c) : (ctx.target && ctx.target.alive ? [ctx.target] : []);
          targets.forEach(function (t) {
            if (!t.alive) return;
            addStatus(t, eff.status, eff.value);
            if (isDebuff(eff.status)) ctx.appliedDebuff = true;
          });
        }
        break;
      }
      case 'draw':
        drawCards(run, eff.value);
        break;
      case 'energy':
        p.nrg += eff.value;
        break;
      case 'heal': {
        const healed = healPlayer(run, eff.value);
        if (healed > 0) addLog(run, 'You heal ' + healed + ' HP.');
        break;
      }
      case 'power':
        addPower(c, eff.id, eff.value);
        break;
      case 'doubleStatus': {
        const mode = eff.target || 'all';
        const targets = mode === 'all' ? aliveEnemies(c) : (ctx.target && ctx.target.alive ? [ctx.target] : []);
        targets.forEach(function (t) {
          const v = statusOf(t, eff.status);
          if (v > 0) addStatus(t, eff.status, v);
        });
        break;
      }
      case 'doubleBlock':
        p.block *= 2;
        break;
      case 'addCard': {
        const count = eff.count || 1;
        for (let i = 0; i < count; i++) {
          const inst = newCardInst(run, eff.cardId, eff.upgraded);
          if (eff.to === 'hand') {
            if (p.hand.length < HAND_CAP) p.hand.push(inst);
            else p.discard.push(inst);
          } else if (eff.to === 'draw') {
            p.drawPile.push(inst);
          } else if (eff.to === 'exhaust') {
            p.exhaust.push(inst);
          } else {
            p.discard.push(inst);
          }
        }
        break;
      }
      default:
        throw new Error('Unknown card effect: ' + eff.op);
    }
  }

  E.canPlayCard = function (run, uid) {
    if (run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Not in combat.' };
    const inst = run.combat.player.hand.find(function (x) { return x.uid === uid; });
    if (!inst) return { ok: false, error: 'Card not in hand.' };
    const def = cardView(inst);
    if (def.unplayable) return { ok: false, error: 'Unplayable.' };
    if (run.combat.player.nrg < (def.cost || 0)) return { ok: false, error: 'Not enough NRG.' };
    return { ok: true };
  };

  E.playCard = function (run, handUid, targetUid, fxEvents) {
    if (run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Not in combat.' };
    const c = run.combat;
    const p = c.player;
    const inst = p.hand.find(function (x) { return x.uid === handUid; });
    if (!inst) return { ok: false, error: 'That card is not in your hand.' };
    const def = cardView(inst);
    if (def.unplayable) return { ok: false, error: 'That card cannot be played.' };
    const cost = def.cost || 0;
    if (p.nrg < cost) return { ok: false, error: 'Not enough NRG.' };

    let target = null;
    if (def.target === 'enemy') {
      const alive = aliveEnemies(c);
      if (targetUid) target = alive.find(function (e) { return e.uid === targetUid; }) || null;
      if (!target && alive.length === 1) target = alive[0];
      if (!target) return { ok: false, error: 'Choose a target.' };
    }

    p.hand = p.hand.filter(function (x) { return x.uid !== handUid; });
    p.nrg -= cost;
    run.stats.cardsPlayed += 1;
    c.cardsPlayedThisTurn += 1;
    addLog(run, 'You play ' + def.name + (inst.upgraded ? '+' : '') + '.');

    const prevFxCapture = fxCapture;
    if (Array.isArray(fxEvents)) fxCapture = { events: fxEvents, seq: 0, group: 0 };
    attachRun(run);
    try {
      if (fxCapture && def.type === 'attack') fxBeginGroup();
      if (def.type === 'attack') {
        if (!c.flags.firstAttackUsed) {
          c.flags.firstAttackUsed = true;
          const cls = R.classes[run.classId];
          if (cls.firstAttackBonus) c.flags.attackBonus = cls.firstAttackBonus;
        }
      }

      resolveCard(run, def, inst, target);

      if (def.type === 'attack') {
        const shadow = getPower(c, 'shadowStep');
        if (shadow) gainBlock(run, shadow.value);
        const cuts = getPower(c, 'cuts');
        if (cuts) {
          const t = randomAliveEnemy(c);
          if (t) {
            damageEnemy(run, t, cuts.value, { isAttack: false, source: 'Thousand Cuts' });
            addLog(run, 'Thousand Cuts deals ' + cuts.value + ' to ' + t.name + '.');
          }
        }
      }

      if (def.type === 'power') {
        /* Power cards are removed from play; their effects are registered in powers. */
      } else if (def.exhaust) {
        p.exhaust.push(inst);
      } else {
        p.discard.push(inst);
      }

      settleCombat(run);
    } finally {
      detachRun(run);
      fxCapture = prevFxCapture;
    }
    return { ok: true };
  };

  /* ------------------------------------------------------------------ */
  /* Enemy turn                                                          */
  /* ------------------------------------------------------------------ */
  function executeEnemyAction(run, enemy) {
    const c = run.combat;
    const p = c.player;
    const def = R.enemies[enemy.defId];
    const patternBefore = enemy.pattern;
    const moveId = patternBefore[enemy.moveIndex % patternBefore.length];
    const move = def.moves[moveId];
    if (!move) throw new Error('Missing enemy move: ' + enemy.defId + '.' + moveId);
    addLog(run, enemy.name + ' uses ' + move.name + '.');
    if (fxCapture) fxBeginGroup();

    for (const eff of move.effects) {
      if (!enemy.alive || p.hp <= 0) break;
      if (eff.op === 'atk') {
        const hits = eff.hits || 1;
        const dmg = enemyAttackDamage(run, enemy, eff.value);
        for (let h = 0; h < hits; h++) {
          if (!enemy.alive || p.hp <= 0) break;
          const res = hurtPlayer(run, dmg, { attack: true, attackerUid: enemy.uid });
          addLog(run, enemy.name + ' hits you for ' + dmg + (res.blocked ? ' (' + res.blocked + ' blocked)' : '') + '.');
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

    if (enemy.pattern === patternBefore) {
      enemy.moveIndex = (enemy.moveIndex + 1) % enemy.pattern.length;
    }
  }

  E.endTurn = function (run, fxEvents) {
    if (run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Not in combat.' };
    const c = run.combat;
    const p = c.player;
    const prevFxCapture = fxCapture;
    if (Array.isArray(fxEvents)) fxCapture = { events: fxEvents, seq: 0, group: 0 };
    attachRun(run);
    try {
      triggerEndPowers(run);
      if (allDead(c)) {
        settleCombat(run);
        return { ok: true };
      }

      if (statusOf(p, 'burn') > 0) {
        const amt = p.statuses.burn;
        p.statuses.burn -= 1;
        hurtPlayer(run, amt, { ignoreBlock: true });
        addLog(run, 'Burn deals ' + amt + ' to you.');
      }
      if (p.hp > 0 && statusOf(p, 'regen') > 0) {
        healPlayer(run, p.statuses.regen);
        p.statuses.regen -= 1;
      }
      decayTurnStatuses(p);
      p.hand.forEach(function (card) { p.discard.push(card); });
      p.hand = [];
      settleCombat(run);
      if (run.phase !== 'combat') return { ok: true };

      for (const enemy of c.enemies.slice()) {
        if (!enemy.alive) continue;
        enemy.block = 0;

        if (statusOf(enemy, 'toxin') > 0) {
          const amt = enemy.statuses.toxin;
          enemy.statuses.toxin -= 1;
          trueDamageEnemy(run, enemy, amt, null);
          addLog(run, 'Toxin deals ' + amt + ' to ' + enemy.name + '.');
          if (!enemy.alive) {
            settleCombat(run);
            if (run.phase !== 'combat') break;
            continue;
          }
        }

        executeEnemyAction(run, enemy);
        settleCombat(run);
        if (run.phase !== 'combat') break;
        if (p.hp <= 0) break;
        if (run.phase !== 'combat') break;
        if (!enemy.alive) {
          settleCombat(run);
          if (run.phase !== 'combat') break;
          continue;
        }

        if (statusOf(enemy, 'burn') > 0) {
          const amt = enemy.statuses.burn;
          enemy.statuses.burn -= 1;
          trueDamageEnemy(run, enemy, amt, null);
          addLog(run, 'Burn deals ' + amt + ' to ' + enemy.name + '.');
        }
        if (enemy.alive) decayTurnStatuses(enemy);
        settleCombat(run);
        if (run.phase !== 'combat') break;
      }

      if (run.phase === 'combat' && p.hp > 0) startPlayerTurn(run, false);
    } finally {
      detachRun(run);
      fxCapture = prevFxCapture;
    }
    return { ok: true };
  };

  /* ------------------------------------------------------------------ */
  /* Winning, losing, rewards                                             */
  /* ------------------------------------------------------------------ */
  function settleCombat(run) {
    if (run.phase !== 'combat' || !run.combat) return;
    const c = run.combat;
    const p = c.player;
    run.hp = Math.max(0, p.hp);

    if (p.hp <= 0) {
      c.result = 'defeat';
      run.phase = 'defeat';
      run.finished = true;
      addLog(run, 'You fall.');
      return;
    }

    if (!allDead(c)) return;

    c.result = 'victory';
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

  function generateRewards(run) {
    const c = run.combat;
    const kind = c.kind;
    const baseCredits = kind === 'boss' ? U.rng.int(run, 70, 85) : kind === 'elite' ? U.rng.int(run, 40, 50) : U.rng.int(run, 18, 26);
    let credits = baseCredits;
    if (hasGear(run, 'cache')) credits = Math.round(credits * 1.25);
    run.credits += credits;

    const intel = kind === 'boss' ? 5 : kind === 'elite' ? 2 : 1;
    run.intelEarned += intel;

    const weights = kind === 'boss' ? RARITY_WEIGHTS.boss : kind === 'elite' ? RARITY_WEIGHTS.elite : RARITY_WEIGHTS.combat;
    const cardCount = 3 + (hasGear(run, 'manual') ? 1 : 0);
    const cards = [];
    const chosenIds = [];
    let attempt = 0;
    while (cards.length < cardCount && attempt < 80) {
      attempt++;
      const rarity = pickRarity(run, weights);
      let pool = R.cardPool(run.classId, { rarity: rarity }).filter(function (id) { return chosenIds.indexOf(id) === -1; });
      if (!pool.length) continue;
      const id = U.rng.pick(run, pool);
      cards.push(id);
      chosenIds.push(id);
    }

    let gears = [];
    if (kind === 'elite' || kind === 'boss') {
      const count = kind === 'boss' ? 3 : 2;
      const pool = R.gear.filter(function (g) { return !hasGear(run, g.id); });
      const shuffled = U.rng.shuffle(run, pool.slice());
      gears = shuffled.slice(0, count).map(function (g) { return g.id; });
    }

    run.rewards = {
      kind: kind,
      credits: credits,
      intel: intel,
      cards: cards,
      gears: gears,
      turns: c.turn
    };
  }

  E.claimRewards = function (run, choices) {
    choices = choices || {};
    if (run.phase !== 'reward' || !run.rewards) return { ok: false, error: 'No rewards to claim.' };
    const rew = run.rewards;
    let addedCard = null;
    if (choices.cardId) {
      if (rew.cards.indexOf(choices.cardId) === -1) return { ok: false, error: 'That card is not on offer.' };
      addedCard = addCardToDeck(run, choices.cardId, false);
    }
    if (choices.gearId) {
      if (rew.gears.indexOf(choices.gearId) === -1) return { ok: false, error: 'That gear is not on offer.' };
      if (!hasGear(run, choices.gearId)) run.gear.push(choices.gearId);
    }
    advanceAfterNode(run);
    return { ok: true, addedCard: addedCard };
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
    const pool = R.cardPool(run.classId);
    const picked = [];
    const weights = { common: 5, uncommon: 3, rare: 1 };
    let guard = 0;
    while (picked.length < 4 && guard < 80) {
      guard++;
      const rarity = pickRarity(run, weights);
      const options = pool.filter(function (id) {
        return R.cards[id].rarity === rarity && picked.indexOf(id) === -1;
      });
      if (!options.length) continue;
      picked.push(U.rng.pick(run, options));
    }
    const cards = picked.map(function (id) {
      return { cardId: id, price: priceFor(run, CARD_PRICE[R.cards[id].rarity]), sold: false };
    });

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
      cards: cards,
      gear: gear,
      services: {
        heal: { price: priceFor(run, 35), used: false },
        remove: { price: priceFor(run, 50), used: false },
        upgrade: { price: priceFor(run, 60), used: false }
      }
    };
  }

  E.shopBuyCard = function (run, index) {
    if (run.phase !== 'shop' || !run.shop) return { ok: false, error: 'No shop.' };
    const item = run.shop.cards[index];
    if (!item || item.sold) return { ok: false, error: 'Already sold.' };
    if (run.credits < item.price) return { ok: false, error: 'Not enough CRED.' };
    run.credits -= item.price;
    item.sold = true;
    addCardToDeck(run, item.cardId, false);
    return { ok: true };
  };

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

  E.shopBuyRemove = function (run, uid) {
    if (run.phase !== 'shop' || !run.shop) return { ok: false, error: 'No shop.' };
    const svc = run.shop.services.remove;
    if (svc.used) return { ok: false, error: 'Already used.' };
    if (run.credits < svc.price) return { ok: false, error: 'Not enough CRED.' };
    if (run.deck.length <= 1) return { ok: false, error: 'You cannot remove your last card.' };
    const idx = run.deck.findIndex(function (c) { return c.uid === uid; });
    if (idx === -1) return { ok: false, error: 'Card not found.' };
    run.credits -= svc.price;
    svc.used = true;
    run.deck.splice(idx, 1);
    return { ok: true };
  };

  E.shopBuyUpgrade = function (run, uid) {
    if (run.phase !== 'shop' || !run.shop) return { ok: false, error: 'No shop.' };
    const svc = run.shop.services.upgrade;
    if (svc.used) return { ok: false, error: 'Already used.' };
    if (run.credits < svc.price) return { ok: false, error: 'Not enough CRED.' };
    const card = run.deck.find(function (c) { return c.uid === uid; });
    if (!card) return { ok: false, error: 'Card not found.' };
    if (card.upgraded) return { ok: false, error: 'Already upgraded.' };
    if (!R.hasPlus(card.id)) return { ok: false, error: 'That card cannot be upgraded.' };
    run.credits -= svc.price;
    svc.used = true;
    card.upgraded = true;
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

  E.restUpgrade = function (run, uid) {
    if (run.phase !== 'rest') return { ok: false, error: 'Not at a safehouse.' };
    const card = run.deck.find(function (c) { return c.uid === uid; });
    if (!card) return { ok: false, error: 'Card not found.' };
    if (card.upgraded) return { ok: false, error: 'Already upgraded.' };
    if (!R.hasPlus(card.id)) return { ok: false, error: 'That card cannot be upgraded.' };
    card.upgraded = true;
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
  function addRandomCardByRarity(run, rarity) {
    const pool = R.cardPool(run.classId, { rarity: rarity });
    if (!pool.length) return null;
    const id = U.rng.pick(run, pool);
    addCardToDeck(run, id, false);
    return id;
  }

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
      } else if (eff.op === 'addRandomCard') {
        for (let i = 0; i < (eff.count || 1); i++) {
          const id = addRandomCardByRarity(run, eff.rarity);
          if (id) lines.push('Added ' + R.cards[id].name + ' to your deck.');
          else lines.push('There was nothing usable.');
        }
      } else if (eff.op === 'addRandomGear') {
        for (let i = 0; i < (eff.count || 1); i++) {
          const g = addRandomGear(run);
          if (g) lines.push('Acquired ' + g.name + '.');
          else lines.push('You find only scrap.');
        }
      } else if (eff.op === 'upgradeRandom') {
        const pool = U.rng.shuffle(run, run.deck.filter(function (c) { return !c.upgraded && R.hasPlus(c.id); }));
        const picked = pool.slice(0, eff.count || 1);
        picked.forEach(function (c) {
          c.upgraded = true;
          lines.push('Upgraded ' + R.cards[c.id].name + ' +.');
        });
        if (!picked.length) lines.push('Nothing could be improved.');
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
      weaponId: run.weaponId,
      doctrineId: run.doctrineId,
      actsCleared: run.stats.actsCleared,
      roomsCleared: run.stats.roomsCleared,
      enemiesKilled: run.stats.enemiesKilled,
      cardsPlayed: run.stats.cardsPlayed,
      damageDealt: run.stats.damageDealt,
      damageTaken: run.stats.damageTaken,
      intel: run.intelEarned,
      credits: run.credits,
      durationMs: Math.max(0, Date.now() - run.startedAt),
      hp: run.hp,
      maxHp: run.maxHp,
      act: run.act
    };
    meta.intel += run.intelEarned;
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

  E.getCardView = function (inst) {
    return cardView(inst);
  };

  E.emptyStatuses = emptyStatuses;
  E.addCardToDeck = addCardToDeck;
  E.startCombat = startCombat;
  E.generateShop = generateShop;
  E.advanceAfterNode = advanceAfterNode;
})(typeof window !== 'undefined' ? window : globalThis);
