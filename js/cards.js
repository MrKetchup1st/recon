/* RECON — card definitions.
 *
 * Cards are pure data. Effects are resolved by the engine:
 *   dmg { value, hits?, target? }        attack damage to a selected target / all / random
 *   block { value }                      gain Block
 *   apply { status, value, target? }     apply a status (target: enemy | all | self)
 *   draw { value }                       draw cards
 *   energy { value }                     gain NRG
 *   heal { value }                       heal HP
 *   power { id, value }                  register a persistent combat power
 *   doubleStatus { status, target? }     double stacks of a status
 *   if: 'hasBlock' | 'targetVulnerable' | 'targetDebuffed'  optional condition on an effect
 */
(function (global) {
  'use strict';
  const R = (global.Recon = global.Recon || {});
  const CARDS = {};
  R.cards = CARDS;

  function card(id, def) {
    def.id = id;
    def.target = def.target || 'none';
    def.exhaust = !!def.exhaust;
    CARDS[id] = def;
  }

  /* ------------------------------------------------------------------ */
  /* Basics and status cards                                             */
  /* ------------------------------------------------------------------ */
  card('strike', {
    name: 'Strike', cls: 'neutral', type: 'attack', rarity: 'basic', cost: 1, target: 'enemy',
    desc: 'Deal 6 damage.',
    effects: [{ op: 'dmg', value: 6 }],
    plus: { desc: 'Deal 9 damage.', effects: [{ op: 'dmg', value: 9 }] }
  });
  card('guard', {
    name: 'Guard', cls: 'neutral', type: 'skill', rarity: 'basic', cost: 1, target: 'none',
    desc: 'Gain 5 Block.',
    effects: [{ op: 'block', value: 5 }],
    plus: { desc: 'Gain 8 Block.', effects: [{ op: 'block', value: 8 }] }
  });
  card('scrap', {
    name: 'Scrap', cls: 'neutral', type: 'status', rarity: 'status', cost: null, target: 'none',
    unplayable: true, desc: 'Unplayable. Clutters your deck.',
    effects: [], plus: null
  });

  /* ------------------------------------------------------------------ */
  /* Vanguard — block, retaliation, heavy hits                           */
  /* ------------------------------------------------------------------ */
  card('shield_bash', {
    name: 'Shield Bash', cls: 'vanguard', type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    desc: 'Deal 5 damage. Gain 4 Block.',
    effects: [{ op: 'dmg', value: 5 }, { op: 'block', value: 4 }],
    plus: { desc: 'Deal 7 damage. Gain 6 Block.', effects: [{ op: 'dmg', value: 7 }, { op: 'block', value: 6 }] }
  });
  card('hold_line', {
    name: 'Hold the Line', cls: 'vanguard', type: 'skill', rarity: 'common', cost: 1, target: 'none',
    desc: 'Gain 7 Block.',
    effects: [{ op: 'block', value: 7 }],
    plus: { desc: 'Gain 10 Block.', effects: [{ op: 'block', value: 10 }] }
  });
  card('counterstrike', {
    name: 'Counterstrike', cls: 'vanguard', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    desc: 'Deal 5 damage. If you have Block, deal 4 more.',
    effects: [{ op: 'dmg', value: 5 }, { op: 'dmg', value: 4, if: 'hasBlock' }],
    plus: {
      desc: 'Deal 7 damage. If you have Block, deal 5 more.',
      effects: [{ op: 'dmg', value: 7 }, { op: 'dmg', value: 5, if: 'hasBlock' }]
    }
  });
  card('bulwark_protocol', {
    name: 'Bulwark Protocol', cls: 'vanguard', type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    desc: 'At the start of your turn, gain 2 Block.',
    effects: [{ op: 'power', id: 'bulwark', value: 2 }],
    plus: { desc: 'At the start of your turn, gain 3 Block.', effects: [{ op: 'power', id: 'bulwark', value: 3 }] }
  });
  card('breach', {
    name: 'Breach', cls: 'vanguard', type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy',
    desc: 'Deal 12 damage. Apply 2 Vulnerable.',
    effects: [{ op: 'dmg', value: 12 }, { op: 'apply', status: 'vulnerable', value: 2, target: 'enemy' }],
    plus: {
      desc: 'Deal 16 damage. Apply 3 Vulnerable.',
      effects: [{ op: 'dmg', value: 16 }, { op: 'apply', status: 'vulnerable', value: 3, target: 'enemy' }]
    }
  });
  card('iron_skin', {
    name: 'Iron Skin', cls: 'vanguard', type: 'power', rarity: 'rare', cost: 2, target: 'none',
    desc: 'Gain 2 Dexterity and 2 Thorns.',
    effects: [
      { op: 'apply', status: 'dexterity', value: 2, target: 'self' },
      { op: 'apply', status: 'thorns', value: 2, target: 'self' }
    ],
    plus: {
      desc: 'Gain 3 Dexterity and 3 Thorns.',
      effects: [
        { op: 'apply', status: 'dexterity', value: 3, target: 'self' },
        { op: 'apply', status: 'thorns', value: 3, target: 'self' }
      ]
    }
  });
  card('reinforce', {
    name: 'Reinforce', cls: 'vanguard', type: 'skill', rarity: 'rare', cost: 2, target: 'none',
    desc: 'Double your Block.',
    effects: [{ op: 'doubleBlock' }],
    plus: { cost: 1, desc: 'Double your Block.', effects: [{ op: 'doubleBlock' }] }
  });

  /* ------------------------------------------------------------------ */
  /* Ghost — speed, vulnerability, first-strike damage                   */
  /* ------------------------------------------------------------------ */
  card('backstab', {
    name: 'Backstab', cls: 'ghost', type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    desc: 'Deal 7 damage. If the target is Vulnerable, deal 4 more.',
    effects: [{ op: 'dmg', value: 7 }, { op: 'dmg', value: 4, if: 'targetVulnerable' }],
    plus: {
      desc: 'Deal 9 damage. If the target is Vulnerable, deal 5 more.',
      effects: [{ op: 'dmg', value: 9 }, { op: 'dmg', value: 5, if: 'targetVulnerable' }]
    }
  });
  card('evade', {
    name: 'Evade', cls: 'ghost', type: 'skill', rarity: 'common', cost: 1, target: 'none',
    desc: 'Gain 5 Block. Draw 1 card.',
    effects: [{ op: 'block', value: 5 }, { op: 'draw', value: 1 }],
    plus: { desc: 'Gain 8 Block. Draw 1 card.', effects: [{ op: 'block', value: 8 }, { op: 'draw', value: 1 }] }
  });
  card('fan_knives', {
    name: 'Fan of Knives', cls: 'ghost', type: 'attack', rarity: 'common', cost: 1, target: 'all',
    desc: 'Deal 3 damage to all enemies 2 times.',
    effects: [{ op: 'dmg', value: 3, hits: 2, target: 'all' }],
    plus: { desc: 'Deal 4 damage to all enemies 2 times.', effects: [{ op: 'dmg', value: 4, hits: 2, target: 'all' }] }
  });
  card('smoke_bomb', {
    name: 'Smoke Bomb', cls: 'ghost', type: 'skill', rarity: 'uncommon', cost: 0, target: 'none', exhaust: true,
    desc: 'Apply 1 Weak to all enemies. Draw 1 card. Exhaust.',
    effects: [
      { op: 'apply', status: 'weak', value: 1, target: 'all' },
      { op: 'draw', value: 1 }
    ],
    plus: {
      desc: 'Apply 2 Weak to all enemies. Draw 1 card. Exhaust.',
      effects: [
        { op: 'apply', status: 'weak', value: 2, target: 'all' },
        { op: 'draw', value: 1 }
      ]
    }
  });
  card('assassinate', {
    name: 'Assassinate', cls: 'ghost', type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy', exhaust: true,
    desc: 'Deal 18 damage. Exhaust.',
    effects: [{ op: 'dmg', value: 18 }],
    plus: { desc: 'Deal 24 damage. Exhaust.', effects: [{ op: 'dmg', value: 24 }] }
  });
  card('preparation', {
    name: 'Preparation', cls: 'ghost', type: 'skill', rarity: 'uncommon', cost: 0, target: 'none', exhaust: true,
    desc: 'Gain 1 NRG. Draw 1 card. Exhaust.',
    effects: [{ op: 'energy', value: 1 }, { op: 'draw', value: 1 }],
    plus: { desc: 'Gain 1 NRG. Draw 2 cards. Exhaust.', effects: [{ op: 'energy', value: 1 }, { op: 'draw', value: 2 }] }
  });
  card('shadow_step', {
    name: 'Shadow Step', cls: 'ghost', type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    desc: 'Whenever you play an Attack, gain 1 Block.',
    effects: [{ op: 'power', id: 'shadowStep', value: 1 }],
    plus: {
      desc: 'Whenever you play an Attack, gain 2 Block.',
      effects: [{ op: 'power', id: 'shadowStep', value: 2 }]
    }
  });
  card('thousand_cuts', {
    name: 'Thousand Cuts', cls: 'ghost', type: 'power', rarity: 'rare', cost: 2, target: 'none',
    desc: 'Whenever you play an Attack, deal 2 damage to a random enemy.',
    effects: [{ op: 'power', id: 'cuts', value: 2 }],
    plus: {
      desc: 'Whenever you play an Attack, deal 3 damage to a random enemy.',
      effects: [{ op: 'power', id: 'cuts', value: 3 }]
    }
  });
  card('death_mark', {
    name: 'Death Mark', cls: 'ghost', type: 'skill', rarity: 'rare', cost: 1, target: 'enemy', exhaust: true,
    desc: 'Apply 2 Vulnerable and 2 Weak to an enemy. Exhaust.',
    effects: [
      { op: 'apply', status: 'vulnerable', value: 2, target: 'enemy' },
      { op: 'apply', status: 'weak', value: 2, target: 'enemy' }
    ],
    plus: {
      desc: 'Apply 3 Vulnerable and 3 Weak to an enemy. Exhaust.',
      effects: [
        { op: 'apply', status: 'vulnerable', value: 3, target: 'enemy' },
        { op: 'apply', status: 'weak', value: 3, target: 'enemy' }
      ]
    }
  });

  /* ------------------------------------------------------------------ */
  /* Cipher — debuffs, tech damage, energy tricks                        */
  /* ------------------------------------------------------------------ */
  card('fault_line', {
    name: 'Fault Line', cls: 'cipher', type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    desc: 'Deal 6 damage. If the target has a debuff, deal 3 more.',
    effects: [{ op: 'dmg', value: 6 }, { op: 'dmg', value: 3, if: 'targetDebuffed' }],
    plus: {
      desc: 'Deal 8 damage. If the target has a debuff, deal 4 more.',
      effects: [{ op: 'dmg', value: 8 }, { op: 'dmg', value: 4, if: 'targetDebuffed' }]
    }
  });
  card('pulse', {
    name: 'Pulse', cls: 'cipher', type: 'skill', rarity: 'common', cost: 1, target: 'none',
    desc: 'Apply 1 Weak to all enemies. Draw 1 card.',
    effects: [
      { op: 'apply', status: 'weak', value: 1, target: 'all' },
      { op: 'draw', value: 1 }
    ],
    plus: {
      desc: 'Apply 2 Weak to all enemies. Draw 1 card.',
      effects: [
        { op: 'apply', status: 'weak', value: 2, target: 'all' },
        { op: 'draw', value: 1 }
      ]
    }
  });
  card('firewall', {
    name: 'Firewall', cls: 'cipher', type: 'skill', rarity: 'common', cost: 1, target: 'none',
    desc: 'Gain 5 Block. Draw 1 card.',
    effects: [{ op: 'block', value: 5 }, { op: 'draw', value: 1 }],
    plus: { desc: 'Gain 8 Block. Draw 1 card.', effects: [{ op: 'block', value: 8 }, { op: 'draw', value: 1 }] }
  });
  card('burn_notice', {
    name: 'Burn Notice', cls: 'cipher', type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    desc: 'Deal 4 damage. Apply 2 Burn.',
    effects: [{ op: 'dmg', value: 4 }, { op: 'apply', status: 'burn', value: 2, target: 'enemy' }],
    plus: {
      desc: 'Deal 6 damage. Apply 3 Burn.',
      effects: [{ op: 'dmg', value: 6 }, { op: 'apply', status: 'burn', value: 3, target: 'enemy' }]
    }
  });
  card('data_leak', {
    name: 'Data Leak', cls: 'cipher', type: 'skill', rarity: 'uncommon', cost: 2, target: 'none',
    desc: 'Apply 2 Vulnerable and 2 Weak to all enemies.',
    effects: [
      { op: 'apply', status: 'vulnerable', value: 2, target: 'all' },
      { op: 'apply', status: 'weak', value: 2, target: 'all' }
    ],
    plus: {
      desc: 'Apply 3 Vulnerable and 3 Weak to all enemies.',
      effects: [
        { op: 'apply', status: 'vulnerable', value: 3, target: 'all' },
        { op: 'apply', status: 'weak', value: 3, target: 'all' }
      ]
    }
  });
  card('overclock', {
    name: 'Overclock', cls: 'cipher', type: 'skill', rarity: 'uncommon', cost: 0, target: 'none', exhaust: true,
    desc: 'Gain 1 NRG. Exhaust.',
    effects: [{ op: 'energy', value: 1 }],
    plus: { desc: 'Gain 2 NRG. Exhaust.', effects: [{ op: 'energy', value: 2 }] }
  });
  card('drones', {
    name: 'Drones', cls: 'cipher', type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    desc: 'At the start of your turn, deal 3 damage to a random enemy.',
    effects: [{ op: 'power', id: 'drones', value: 3 }],
    plus: {
      desc: 'At the start of your turn, deal 4 damage to a random enemy.',
      effects: [{ op: 'power', id: 'drones', value: 4 }]
    }
  });
  card('emp', {
    name: 'EMP', cls: 'cipher', type: 'skill', rarity: 'rare', cost: 2, target: 'none', exhaust: true,
    desc: 'Apply 2 Weak, 2 Frail, and 2 Vulnerable to all enemies. Exhaust.',
    effects: [
      { op: 'apply', status: 'weak', value: 2, target: 'all' },
      { op: 'apply', status: 'frail', value: 2, target: 'all' },
      { op: 'apply', status: 'vulnerable', value: 2, target: 'all' }
    ],
    plus: {
      desc: 'Apply 3 Weak, 3 Frail, and 3 Vulnerable to all enemies. Exhaust.',
      effects: [
        { op: 'apply', status: 'weak', value: 3, target: 'all' },
        { op: 'apply', status: 'frail', value: 3, target: 'all' },
        { op: 'apply', status: 'vulnerable', value: 3, target: 'all' }
      ]
    }
  });
  card('neural_spike', {
    name: 'Neural Spike', cls: 'cipher', type: 'attack', rarity: 'rare', cost: 2, target: 'enemy',
    desc: 'Deal 10 damage. Apply 5 Toxin.',
    effects: [{ op: 'dmg', value: 10 }, { op: 'apply', status: 'toxin', value: 5, target: 'enemy' }],
    plus: {
      desc: 'Deal 14 damage. Apply 7 Toxin.',
      effects: [{ op: 'dmg', value: 14 }, { op: 'apply', status: 'toxin', value: 7, target: 'enemy' }]
    }
  });

  /* ------------------------------------------------------------------ */
  /* Wraith — burn, toxin, attrition                                     */
  /* ------------------------------------------------------------------ */
  card('toxin_dart', {
    name: 'Toxin Dart', cls: 'wraith', type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    desc: 'Deal 3 damage. Apply 3 Toxin.',
    effects: [{ op: 'dmg', value: 3 }, { op: 'apply', status: 'toxin', value: 3, target: 'enemy' }],
    plus: {
      desc: 'Deal 5 damage. Apply 4 Toxin.',
      effects: [{ op: 'dmg', value: 5 }, { op: 'apply', status: 'toxin', value: 4, target: 'enemy' }]
    }
  });
  card('ember', {
    name: 'Ember', cls: 'wraith', type: 'attack', rarity: 'common', cost: 1, target: 'enemy',
    desc: 'Deal 4 damage. Apply 2 Burn.',
    effects: [{ op: 'dmg', value: 4 }, { op: 'apply', status: 'burn', value: 2, target: 'enemy' }],
    plus: {
      desc: 'Deal 6 damage. Apply 3 Burn.',
      effects: [{ op: 'dmg', value: 6 }, { op: 'apply', status: 'burn', value: 3, target: 'enemy' }]
    }
  });
  card('ashen_veil', {
    name: 'Ashen Veil', cls: 'wraith', type: 'skill', rarity: 'common', cost: 1, target: 'none',
    desc: 'Gain 5 Block. Apply 1 Weak to all enemies.',
    effects: [
      { op: 'block', value: 5 },
      { op: 'apply', status: 'weak', value: 1, target: 'all' }
    ],
    plus: {
      desc: 'Gain 7 Block. Apply 2 Weak to all enemies.',
      effects: [
        { op: 'block', value: 7 },
        { op: 'apply', status: 'weak', value: 2, target: 'all' }
      ]
    }
  });
  card('creeping_blight', {
    name: 'Creeping Blight', cls: 'wraith', type: 'skill', rarity: 'uncommon', cost: 1, target: 'none',
    desc: 'Apply 3 Toxin to all enemies.',
    effects: [{ op: 'apply', status: 'toxin', value: 3, target: 'all' }],
    plus: { desc: 'Apply 5 Toxin to all enemies.', effects: [{ op: 'apply', status: 'toxin', value: 5, target: 'all' }] }
  });
  card('kindle', {
    name: 'Kindle', cls: 'wraith', type: 'skill', rarity: 'uncommon', cost: 1, target: 'none', exhaust: true,
    desc: 'Double the Burn on all enemies. Exhaust.',
    effects: [{ op: 'doubleStatus', status: 'burn', target: 'all' }],
    plus: {
      cost: 0,
      desc: 'Double the Burn on all enemies. Exhaust.',
      effects: [{ op: 'doubleStatus', status: 'burn', target: 'all' }]
    }
  });
  card('reap', {
    name: 'Reap', cls: 'wraith', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy',
    desc: 'Deal 6 damage. Heal 2 HP.',
    effects: [{ op: 'dmg', value: 6 }, { op: 'heal', value: 2 }],
    plus: { desc: 'Deal 9 damage. Heal 3 HP.', effects: [{ op: 'dmg', value: 9 }, { op: 'heal', value: 3 }] }
  });
  card('plague_bearer', {
    name: 'Plague Bearer', cls: 'wraith', type: 'power', rarity: 'uncommon', cost: 1, target: 'none',
    desc: 'At the start of your turn, apply 1 Toxin to all enemies.',
    effects: [{ op: 'power', id: 'plague', value: 1 }],
    plus: {
      desc: 'At the start of your turn, apply 2 Toxin to all enemies.',
      effects: [{ op: 'power', id: 'plague', value: 2 }]
    }
  });
  card('cataclysm', {
    name: 'Cataclysm', cls: 'wraith', type: 'attack', rarity: 'rare', cost: 2, target: 'all',
    desc: 'Deal 8 damage to all enemies. Apply 2 Toxin and 2 Burn to all enemies.',
    effects: [
      { op: 'dmg', value: 8, target: 'all' },
      { op: 'apply', status: 'toxin', value: 2, target: 'all' },
      { op: 'apply', status: 'burn', value: 2, target: 'all' }
    ],
    plus: {
      desc: 'Deal 12 damage to all enemies. Apply 3 Toxin and 3 Burn to all enemies.',
      effects: [
        { op: 'dmg', value: 12, target: 'all' },
        { op: 'apply', status: 'toxin', value: 3, target: 'all' },
        { op: 'apply', status: 'burn', value: 3, target: 'all' }
      ]
    }
  });

  /* ------------------------------------------------------------------ */
  /* Neutral — available to every loadout                                */
  /* ------------------------------------------------------------------ */
  card('quick_jab', {
    name: 'Quick Jab', cls: 'neutral', type: 'attack', rarity: 'common', cost: 0, target: 'enemy',
    desc: 'Deal 3 damage.',
    effects: [{ op: 'dmg', value: 3 }],
    plus: { desc: 'Deal 5 damage.', effects: [{ op: 'dmg', value: 5 }] }
  });
  card('brace', {
    name: 'Brace', cls: 'neutral', type: 'skill', rarity: 'common', cost: 1, target: 'none',
    desc: 'Gain 4 Block. Draw 1 card.',
    effects: [{ op: 'block', value: 4 }, { op: 'draw', value: 1 }],
    plus: { desc: 'Gain 6 Block. Draw 1 card.', effects: [{ op: 'block', value: 6 }, { op: 'draw', value: 1 }] }
  });
  card('field_dressing', {
    name: 'Field Dressing', cls: 'neutral', type: 'skill', rarity: 'uncommon', cost: 1, target: 'none', exhaust: true,
    desc: 'Heal 5 HP. Exhaust.',
    effects: [{ op: 'heal', value: 5 }],
    plus: { desc: 'Heal 8 HP. Exhaust.', effects: [{ op: 'heal', value: 8 }] }
  });
  card('flashbang', {
    name: 'Flashbang', cls: 'neutral', type: 'skill', rarity: 'uncommon', cost: 1, target: 'none',
    desc: 'Apply 2 Weak to all enemies.',
    effects: [{ op: 'apply', status: 'weak', value: 2, target: 'all' }],
    plus: { desc: 'Apply 3 Weak to all enemies.', effects: [{ op: 'apply', status: 'weak', value: 3, target: 'all' }] }
  });
  card('tactical_strike', {
    name: 'Tactical Strike', cls: 'neutral', type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy',
    desc: 'Deal 12 damage. Draw 1 card.',
    effects: [{ op: 'dmg', value: 12 }, { op: 'draw', value: 1 }],
    plus: { desc: 'Deal 16 damage. Draw 1 card.', effects: [{ op: 'dmg', value: 16 }, { op: 'draw', value: 1 }] }
  });
  card('adrenaline', {
    name: 'Adrenaline', cls: 'neutral', type: 'skill', rarity: 'rare', cost: 0, target: 'none', exhaust: true,
    desc: 'Gain 1 NRG. Draw 2 cards. Exhaust.',
    effects: [{ op: 'energy', value: 1 }, { op: 'draw', value: 2 }],
    plus: {
      desc: 'Gain 1 NRG. Draw 3 cards. Exhaust.',
      effects: [{ op: 'energy', value: 1 }, { op: 'draw', value: 3 }]
    }
  });
  card('overwatch', {
    name: 'Overwatch', cls: 'neutral', type: 'power', rarity: 'uncommon', cost: 2, target: 'none',
    desc: 'At the end of your turn, deal 4 damage to a random enemy.',
    effects: [{ op: 'power', id: 'overwatch', value: 4 }],
    plus: {
      desc: 'At the end of your turn, deal 6 damage to a random enemy.',
      effects: [{ op: 'power', id: 'overwatch', value: 6 }]
    }
  });
  card('second_wind', {
    name: 'Second Wind', cls: 'neutral', type: 'skill', rarity: 'rare', cost: 2, target: 'none',
    desc: 'Gain 10 Block. Heal 5 HP.',
    effects: [{ op: 'block', value: 10 }, { op: 'heal', value: 5 }],
    plus: { desc: 'Gain 14 Block. Heal 8 HP.', effects: [{ op: 'block', value: 14 }, { op: 'heal', value: 8 }] }
  });
  card('artillery', {
    name: 'Artillery', cls: 'neutral', type: 'attack', rarity: 'rare', cost: 3, target: 'all',
    desc: 'Deal 20 damage to all enemies.',
    effects: [{ op: 'dmg', value: 20, target: 'all' }],
    plus: { desc: 'Deal 26 damage to all enemies.', effects: [{ op: 'dmg', value: 26, target: 'all' }] }
  });
  card('perfect_plan', {
    name: 'Perfect Plan', cls: 'neutral', type: 'skill', rarity: 'rare', cost: 2, target: 'none',
    desc: 'Draw 3 cards. Gain 1 NRG.',
    effects: [{ op: 'draw', value: 3 }, { op: 'energy', value: 1 }],
    plus: { desc: 'Draw 4 cards. Gain 1 NRG.', effects: [{ op: 'draw', value: 4 }, { op: 'energy', value: 1 }] }
  });

  /* ------------------------------------------------------------------ */
  /* Signatures — granted by weapons and doctrines (not in rewards)      */
  /* ------------------------------------------------------------------ */
  card('quickdraw', {
    name: 'Quickdraw', cls: 'neutral', type: 'attack', rarity: 'basic', cost: 0, target: 'enemy',
    desc: 'Deal 4 damage. Draw 1 card.',
    effects: [{ op: 'dmg', value: 4 }, { op: 'draw', value: 1 }],
    plus: { desc: 'Deal 6 damage. Draw 1 card.', effects: [{ op: 'dmg', value: 6 }, { op: 'draw', value: 1 }] }
  });
  card('burst_fire', {
    name: 'Burst Fire', cls: 'neutral', type: 'attack', rarity: 'basic', cost: 1, target: 'enemy',
    desc: 'Deal 3 damage 2 times.',
    effects: [{ op: 'dmg', value: 3, hits: 2 }],
    plus: { desc: 'Deal 4 damage 2 times.', effects: [{ op: 'dmg', value: 4, hits: 2 }] }
  });
  card('point_blank', {
    name: 'Point Blank', cls: 'neutral', type: 'attack', rarity: 'basic', cost: 2, target: 'enemy',
    desc: 'Deal 13 damage. Apply 1 Vulnerable.',
    effects: [{ op: 'dmg', value: 13 }, { op: 'apply', status: 'vulnerable', value: 1, target: 'enemy' }],
    plus: {
      desc: 'Deal 17 damage. Apply 2 Vulnerable.',
      effects: [{ op: 'dmg', value: 17 }, { op: 'apply', status: 'vulnerable', value: 2, target: 'enemy' }]
    }
  });
  card('breach_charge', {
    name: 'Breach Charge', cls: 'neutral', type: 'attack', rarity: 'basic', cost: 1, target: 'enemy',
    desc: 'Deal 8 damage. Apply 1 Vulnerable.',
    effects: [{ op: 'dmg', value: 8 }, { op: 'apply', status: 'vulnerable', value: 1, target: 'enemy' }],
    plus: {
      desc: 'Deal 11 damage. Apply 2 Vulnerable.',
      effects: [{ op: 'dmg', value: 11 }, { op: 'apply', status: 'vulnerable', value: 2, target: 'enemy' }]
    }
  });
  card('bastion_field', {
    name: 'Bastion Field', cls: 'neutral', type: 'skill', rarity: 'basic', cost: 1, target: 'none',
    desc: 'Gain 7 Block.',
    effects: [{ op: 'block', value: 7 }],
    plus: { desc: 'Gain 10 Block.', effects: [{ op: 'block', value: 10 }] }
  });
  card('ghost_round', {
    name: 'Ghost Round', cls: 'neutral', type: 'attack', rarity: 'basic', cost: 0, target: 'enemy', exhaust: true,
    desc: 'Deal 4 damage. Exhaust.',
    effects: [{ op: 'dmg', value: 4 }],
    plus: { desc: 'Deal 6 damage. Exhaust.', effects: [{ op: 'dmg', value: 6 }] }
  });

  /* Return a merged view of a card for the requested upgrade state. */
  R.cardData = function (id, upgraded) {
    const base = CARDS[id];
    if (!base) return null;
    const out = Object.assign({}, base);
    delete out.plus;
    if (upgraded && base.plus) {
      Object.assign(out, base.plus);
      out.upgraded = true;
    }
    out.id = id;
    out.baseName = base.name;
    out.rarity = base.rarity;
    out.cls = base.cls;
    out.type = base.type;
    out.target = base.target || 'none';
    return out;
  };

  R.hasPlus = function (id) {
    const c = CARDS[id];
    return !!(c && c.plus && c.rarity !== 'status');
  };

  R.cardPool = function (cls, opts) {
    opts = opts || {};
    return Object.keys(CARDS).filter(function (id) {
      const c = CARDS[id];
      if (c.rarity === 'basic' || c.rarity === 'status') return false;
      if (cls && c.cls !== 'neutral' && c.cls !== cls) return false;
      if (opts.rarity && c.rarity !== opts.rarity) return false;
      return true;
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
