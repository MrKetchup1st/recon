/* RECON — enemy definitions and encounter tables.
 * Enemy move effects use the ops: atk, blk, buff, debuff, heal.
 * Intents are derived from the active move so the UI can preview attacks,
 * Block, buffs and debuffs with live Strength/Dexterity/Weak/ Vulnerable math.
 */
(function (global) {
  'use strict';
  const R = (global.Recon = global.Recon || {});
  const ENEMIES = {};
  R.enemies = ENEMIES;

  function enemy(id, def) {
    def.id = id;
    ENEMIES[id] = def;
  }

  /* ---------------------------- Act I ---------------------------- */
  enemy('drone', {
    name: 'Scout Drone', act: 0, tag: 'normal', hp: [17, 20], glyph: '◈', color: '#58e6d9',
    moves: {
      zap: { name: 'Zap', effects: [{ op: 'atk', value: 5 }] },
      burst: { name: 'Burst', effects: [{ op: 'atk', value: 3, hits: 2 }] }
    },
    pattern: ['zap', 'zap', 'burst']
  });
  enemy('trooper', {
    name: 'Checkpoint Trooper', act: 0, tag: 'normal', hp: [24, 27], glyph: '▲', color: '#f5b642',
    moves: {
      brace: { name: 'Brace', effects: [{ op: 'blk', value: 6 }, { op: 'atk', value: 3 }] },
      rifle: { name: 'Rifle', effects: [{ op: 'atk', value: 6 }] }
    },
    pattern: ['brace', 'rifle', 'rifle']
  });
  enemy('hound', {
    name: 'Sniffer Hound', act: 0, tag: 'normal', hp: [19, 22], glyph: '◣', color: '#ff8f5a',
    moves: {
      howl: { name: 'Howl', effects: [{ op: 'buff', status: 'strength', value: 1 }, { op: 'blk', value: 3 }] },
      bite: { name: 'Bite', effects: [{ op: 'atk', value: 5 }, { op: 'debuff', status: 'weak', value: 1 }] }
    },
    pattern: ['howl', 'bite', 'bite']
  });
  enemy('riot', {
    name: 'Riot Trooper', act: 0, tag: 'normal', hp: [27, 30], glyph: '▣', color: '#f5b642',
    moves: {
      guard: { name: 'Guard', effects: [{ op: 'blk', value: 8 }] },
      slam: { name: 'Slam', effects: [{ op: 'atk', value: 7 }, { op: 'debuff', status: 'vulnerable', value: 1 }] }
    },
    pattern: ['guard', 'slam', 'slam']
  });
  enemy('warden', {
    name: 'Warden Mech', act: 0, tag: 'elite', hp: [46, 52], glyph: '▦', color: '#ffb84d',
    moves: {
      sweep: { name: 'Sweep', effects: [{ op: 'atk', value: 5, hits: 2 }] },
      plate: { name: 'Plating', effects: [{ op: 'blk', value: 10 }, { op: 'buff', status: 'strength', value: 1 }] },
      slam: { name: 'Slam', effects: [{ op: 'atk', value: 12 }] }
    },
    pattern: ['sweep', 'plate', 'slam']
  });
  enemy('captain', {
    name: 'Riot Captain', act: 0, tag: 'elite', hp: [44, 48], glyph: '♜', color: '#ffb84d',
    moves: {
      crackdown: { name: 'Crackdown', effects: [{ op: 'atk', value: 8 }, { op: 'debuff', status: 'weak', value: 1 }] },
      baton: { name: 'Baton', effects: [{ op: 'atk', value: 4, hits: 2 }] },
      rally: { name: 'Rally', effects: [{ op: 'buff', status: 'strength', value: 1 }, { op: 'blk', value: 6 }] }
    },
    pattern: ['crackdown', 'baton', 'rally']
  });
  enemy('gatekeeper', {
    name: 'The Gatekeeper', act: 0, tag: 'boss', hp: [78, 84], glyph: 'Ω', color: '#ff5d6c',
    moves: {
      sweep: { name: 'Gate Sweep', effects: [{ op: 'atk', value: 9 }] },
      barrage: { name: 'Barrage', effects: [{ op: 'atk', value: 4, hits: 2 }, { op: 'debuff', status: 'vulnerable', value: 1 }] },
      lockdown: { name: 'Lockdown', effects: [{ op: 'debuff', status: 'frail', value: 2 }, { op: 'debuff', status: 'weak', value: 2 }, { op: 'blk', value: 8 }] },
      overcharge: { name: 'Overcharge', effects: [{ op: 'atk', value: 16 }] }
    },
    pattern: ['sweep', 'barrage', 'lockdown', 'sweep', 'overcharge'],
    phase2: {
      threshold: 0.35,
      pattern: ['overcharge', 'barrage', 'lockdown', 'sweep'],
      buff: { status: 'strength', value: 1 },
      announce: 'The Gatekeeper vents steam and primes its heavy cannon.'
    }
  });

  /* ---------------------------- Act II ---------------------------- */
  enemy('shock', {
    name: 'Shock Trooper', act: 1, tag: 'normal', hp: [31, 35], glyph: '▲', color: '#7df29b',
    moves: {
      arc: { name: 'Arc Shot', effects: [{ op: 'atk', value: 8 }, { op: 'debuff', status: 'vulnerable', value: 1 }] },
      charge: { name: 'Charge', effects: [{ op: 'blk', value: 9 }, { op: 'buff', status: 'strength', value: 1 }] }
    },
    pattern: ['arc', 'charge', 'arc']
  });
  enemy('skirmisher', {
    name: 'Stealth Skirmisher', act: 1, tag: 'normal', hp: [26, 29], glyph: '◤', color: '#a78bfa',
    moves: {
      slash: { name: 'Slash', effects: [{ op: 'atk', value: 4, hits: 2 }] },
      smoke: { name: 'Smoke', effects: [{ op: 'blk', value: 8 }, { op: 'debuff', status: 'weak', value: 2 }] },
      strike: { name: 'Strike', effects: [{ op: 'atk', value: 9 }] }
    },
    pattern: ['slash', 'smoke', 'strike']
  });
  enemy('vent', {
    name: 'Toxin Vent', act: 1, tag: 'normal', hp: [24, 27], glyph: '≋', color: '#7df29b',
    moves: {
      spray: { name: 'Spray', effects: [{ op: 'atk', value: 5 }, { op: 'debuff', status: 'toxin', value: 3 }] },
      purge: { name: 'Purge', effects: [{ op: 'blk', value: 8 }] }
    },
    pattern: ['spray', 'purge', 'spray']
  });
  enemy('cryo', {
    name: 'Cryo Hound', act: 1, tag: 'normal', hp: [25, 28], glyph: '❄', color: '#7dd3fc',
    moves: {
      pounce: { name: 'Pounce', effects: [{ op: 'atk', value: 10 }] },
      frost: { name: 'Frost', effects: [{ op: 'debuff', status: 'weak', value: 2 }, { op: 'blk', value: 5 }] }
    },
    pattern: ['pounce', 'frost', 'pounce']
  });
  enemy('sentry', {
    name: 'Arc Sentry', act: 1, tag: 'normal', hp: [29, 32], glyph: '⬡', color: '#58e6d9',
    moves: {
      barrage: { name: 'Barrage', effects: [{ op: 'atk', value: 3, hits: 3 }] },
      recharge: { name: 'Recharge', effects: [{ op: 'blk', value: 6 }, { op: 'buff', status: 'strength', value: 1 }] }
    },
    pattern: ['barrage', 'recharge', 'barrage']
  });
  enemy('bulwark', {
    name: 'Bulwark Unit', act: 1, tag: 'elite', hp: [62, 68], glyph: '▣', color: '#ffb84d',
    moves: {
      hammer: { name: 'Hammer', effects: [{ op: 'atk', value: 10 }, { op: 'debuff', status: 'vulnerable', value: 1 }] },
      fortify: { name: 'Fortify', effects: [{ op: 'blk', value: 14 }, { op: 'buff', status: 'strength', value: 1 }] },
      quake: { name: 'Quake', effects: [{ op: 'atk', value: 14 }] }
    },
    pattern: ['hammer', 'fortify', 'quake']
  });
  enemy('cinder', {
    name: 'Cinder Mech', act: 1, tag: 'elite', hp: [58, 64], glyph: '♨', color: '#ff5d6c',
    moves: {
      flame: { name: 'Flame Vent', effects: [{ op: 'atk', value: 5, hits: 2 }, { op: 'debuff', status: 'burn', value: 2 }] },
      ignite: { name: 'Ignite', effects: [{ op: 'buff', status: 'strength', value: 2 }] },
      sweep: { name: 'Sweep', effects: [{ op: 'atk', value: 9 }] }
    },
    pattern: ['flame', 'ignite', 'sweep']
  });
  enemy('overseer', {
    name: 'The Overseer', act: 1, tag: 'boss', hp: [100, 108], glyph: '◉', color: '#ff5d6c',
    moves: {
      command: { name: 'Command', effects: [{ op: 'debuff', status: 'weak', value: 2 }, { op: 'debuff', status: 'frail', value: 2 }] },
      barrage: { name: 'Barrage', effects: [{ op: 'atk', value: 5, hits: 3 }] },
      telekinetic: { name: 'Telekinetic Field', effects: [{ op: 'blk', value: 14 }, { op: 'buff', status: 'strength', value: 1 }] },
      execute: { name: 'Execute', effects: [{ op: 'atk', value: 18 }] }
    },
    pattern: ['command', 'barrage', 'telekinetic', 'barrage', 'execute'],
    phase2: {
      threshold: 0.5,
      pattern: ['barrage', 'execute', 'telekinetic', 'barrage', 'execute'],
      buff: { status: 'strength', value: 2 },
      announce: 'The Overseer discards its restraint. Its eye burns white.'
    }
  });

  /* ---------------------------- Act III ---------------------------- */
  enemy('praetorian', {
    name: 'Praetorian', act: 2, tag: 'normal', hp: [46, 52], glyph: '♜', color: '#ffb84d',
    moves: {
      cleave: { name: 'Cleave', effects: [{ op: 'atk', value: 12 }] },
      stance: { name: 'Stance', effects: [{ op: 'blk', value: 12 }, { op: 'buff', status: 'strength', value: 1 }] },
      assault: { name: 'Assault', effects: [{ op: 'atk', value: 6, hits: 2 }] }
    },
    pattern: ['cleave', 'stance', 'assault']
  });
  enemy('leech', {
    name: 'Leech', act: 2, tag: 'normal', hp: [34, 38], glyph: '∽', color: '#7df29b',
    moves: {
      drain: { name: 'Drain', effects: [{ op: 'atk', value: 8 }, { op: 'heal', value: 4 }] },
      leech: { name: 'Leech', effects: [{ op: 'atk', value: 4 }, { op: 'debuff', status: 'toxin', value: 3 }] }
    },
    pattern: ['drain', 'leech', 'leech']
  });
  enemy('shade', {
    name: 'Shade', act: 2, tag: 'normal', hp: [38, 42], glyph: '◐', color: '#a78bfa',
    moves: {
      feint: { name: 'Feint', effects: [{ op: 'blk', value: 10 }, { op: 'debuff', status: 'weak', value: 2 }] },
      rend: { name: 'Rend', effects: [{ op: 'atk', value: 14 }, { op: 'debuff', status: 'vulnerable', value: 1 }] }
    },
    pattern: ['feint', 'rend', 'rend']
  });
  enemy('prime', {
    name: 'Arc Sentry Prime', act: 2, tag: 'normal', hp: [42, 46], glyph: '⬢', color: '#58e6d9',
    moves: {
      overload: { name: 'Overload', effects: [{ op: 'buff', status: 'strength', value: 2 }] },
      barrage: { name: 'Barrage', effects: [{ op: 'atk', value: 4, hits: 3 }] }
    },
    pattern: ['overload', 'barrage', 'barrage']
  });
  enemy('blackout', {
    name: 'Blackout Engine', act: 2, tag: 'elite', hp: [84, 90], glyph: '◍', color: '#ff5d6c',
    moves: {
      pulse: { name: 'Pulse', effects: [{ op: 'debuff', status: 'weak', value: 2 }, { op: 'debuff', status: 'frail', value: 2 }] },
      discharge: { name: 'Discharge', effects: [{ op: 'atk', value: 7, hits: 2 }] },
      surge: { name: 'Surge', effects: [{ op: 'blk', value: 12 }, { op: 'buff', status: 'strength', value: 1 }] }
    },
    pattern: ['pulse', 'discharge', 'surge', 'discharge']
  });
  enemy('titan', {
    name: 'Titan Frame', act: 2, tag: 'elite', hp: [86, 92], glyph: '▦', color: '#ffb84d',
    moves: {
      crush: { name: 'Crush', effects: [{ op: 'atk', value: 14 }, { op: 'debuff', status: 'vulnerable', value: 1 }] },
      armor: { name: 'Armor', effects: [{ op: 'blk', value: 18 }, { op: 'buff', status: 'strength', value: 1 }] },
      quake: { name: 'Quake', effects: [{ op: 'atk', value: 20 }] }
    },
    pattern: ['crush', 'armor', 'quake']
  });
  enemy('director', {
    name: 'The Director', act: 2, tag: 'boss', hp: [144, 150], glyph: 'Ω', color: '#ff5d6c',
    moves: {
      sweep: { name: 'Sweep', effects: [{ op: 'atk', value: 10 }, { op: 'debuff', status: 'vulnerable', value: 1 }] },
      shockwave: { name: 'Shockwave', effects: [{ op: 'debuff', status: 'weak', value: 2 }, { op: 'debuff', status: 'frail', value: 2 }, { op: 'blk', value: 10 }] },
      barrage: { name: 'Barrage', effects: [{ op: 'atk', value: 6, hits: 3 }] },
      repair: { name: 'Repair', effects: [{ op: 'heal', value: 12 }, { op: 'blk', value: 10 }] },
      execute: { name: 'Execute', effects: [{ op: 'atk', value: 20 }] },
      overdrive: { name: 'Overdrive', effects: [{ op: 'buff', status: 'strength', value: 2 }] }
    },
    pattern: ['sweep', 'shockwave', 'barrage', 'repair', 'execute', 'overdrive'],
    phase2: {
      threshold: 0.5,
      pattern: ['shockwave', 'barrage', 'execute', 'overdrive', 'barrage', 'sweep'],
      buff: { status: 'strength', value: 2 },
      announce: 'The Director drops all pretense. The spire screams.'
    }
  });

  /* Encounter tables: one list per act. */
  R.encounters = {
    normal: [
      [['drone'], ['drone', 'hound'], ['trooper'], ['riot'], ['trooper', 'drone'], ['hound']],
      [['shock'], ['skirmisher', 'drone'], ['vent'], ['cryo', 'skirmisher'], ['sentry'], ['shock', 'skirmisher']],
      [['praetorian'], ['leech', 'leech'], ['shade', 'prime'], ['praetorian', 'leech'], ['prime'], ['shade']]
    ],
    elite: [
      [['warden'], ['captain']],
      [['bulwark'], ['cinder']],
      [['blackout'], ['titan']]
    ],
    boss: [['gatekeeper'], ['overseer'], ['director']]
  };
})(typeof window !== 'undefined' ? window : globalThis);
