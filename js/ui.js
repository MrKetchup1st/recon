/* RECON — renderer and interaction layer. */
(function (global) {
  'use strict';
  const R = global.Recon;
  const E = R.engine;
  const U = R.util;

  const SAVE_KEY = 'recon.save.v1';
  const SAVE_VERSION = 1;
  const ROMAN = ['0', 'I', 'II', 'III'];
  const TAG_LABELS = { normal: 'HOSTILE', elite: 'ELITE', boss: 'BOSS' };
  const ICON_STROKE = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  const ATTACK_LUNGE_MS = 400;
  const ATTACK_WINDUP_MS = 1000;
  const ATTACK_RETURN_MS = 300;
  const ATTACK_HIT_GAP_MS = 85;
  const ATTACK_IMPACT_HOLD_MS = 90;
  const ATTACK_GROUP_GAP_MS = 75;
  const ENEMY_PRE_APPROACH_MS = 260;
  const TURN_LEAD_MS = 220;

  const state = {
    meta: R.defaultMeta(),
    run: null,
    settings: { sound: true },
    screen: 'title',
    loadout: { classId: 'vanguard', affinityId: 'none', doctrineId: 'training_wheel', starterCardId: 'sword_toss' },
    modal: null,
    rewardPick: { ref: null, gearId: null, gearSkipped: false },
    selectedAction: null,
    actionHint: null,
    busy: false,
    animating: false,
    blockWindow: null,
    endSummary: null
  };

  let appEl = null;
  let toastEl = null;
  let toastTimer = null;
  let lastViewKey = null;
  let resizeTimer = null;
  let reviveDecisionResolver = null;

  /* ------------------------------------------------------------------ */
  /* Icons                                                               */
  /* ------------------------------------------------------------------ */
  function svg(body, viewBox) {
    return '<svg viewBox="' + (viewBox || '0 0 24 24') + '" ' + ICON_STROKE + ' aria-hidden="true">' + body + '</svg>';
  }

  const ICONS = {
    menu: svg('<path d="M3 6h18M3 12h18M3 18h18"/>'),
    sound: svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/>'),
    mute: svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9l5 6M21 9l-5 6"/>'),
    close: svg('<path d="M5 5l14 14M19 5L5 19"/>'),
    help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 115 0c0 1.8-2.5 1.8-2.5 3.6"/><circle cx="12" cy="16.8" r=".7" fill="currentColor" stroke="none"/>'),
    shield: svg('<path d="M12 3l7 3v6c0 4.2-2.9 7.4-7 9-4.1-1.6-7-4.8-7-9V6z"/>'),
    lock: svg('<rect x="5" y="10" width="14" height="10" rx="1.5"/><path d="M8 10V7a4 4 0 018 0v3"/>'),
    gear: svg('<circle cx="12" cy="12" r="3.3"/><path d="M12 2.5v3M12 18.5v3M4.8 6.3l2.1 2.1M17.1 15.6l2.1 2.1M2.5 12h3M18.5 12h3M4.8 17.7l2.1-2.1M17.1 8.4l2.1-2.1"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    coin: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M9.5 9.7c1.2-1.1 5-1.2 5 .9 0 1.7-5 1.2-5 3 0 2 3.8 2.2 5 .9"/>'),
    intel: svg('<path d="M12 2.5l9 7-9 12-9-12z"/><circle cx="12" cy="9.5" r="2"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    skull: svg('<path d="M12 3a7 7 0 00-7 7c0 2.5 1.3 4.1 3 5.1V19h8v-3.9c1.7-1 3-2.6 3-5.1a7 7 0 00-7-7z"/><circle cx="9.3" cy="10.5" r="1.2"/><circle cx="14.7" cy="10.5" r="1.2"/><path d="M11 15h2"/>'),
    crown: svg('<path d="M3 8l4.5 3.5L12 5l4.5 6.5L21 8l-1.5 10h-15z"/>'),
    sword: svg('<path d="M14.5 4.5l5 5-9.5 9.5-5-5z"/><path d="M4 20l3-3M3 16.5l4.5 4.5"/>'),
    arrowLeft: svg('<path d="M20 12H4M10 6l-6 6 6 6"/>'),
    arrowRight: svg('<path d="M4 12h16M14 6l6 6-6 6"/>'),
    play: svg('<path d="M7 4l13 8-13 8z"/>'),
    bolt: svg('<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>'),
    check: svg('<path d="M4 12l5 5L20 6"/>'),
    star: svg('<path d="M12 3l2.6 5.8 6.4.6-4.8 4.2 1.4 6.2L12 16.9 6.4 19.8l1.4-6.2L3 9.4l6.4-.6z"/>'),
    pulse: svg('<path d="M3 12h3l2-6 4 12 3-8 2 4h4"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".7" fill="currentColor" stroke="none"/>'),
    exit: svg('<path d="M10 4H5v16h5M14 8l4 4-4 4M8 12h10"/>')
  };

  const NODE_ICONS = {
    combat: svg('<path d="M4 20L20 4M4 4l16 16"/><path d="M15 4h5v5M15 20h5v-5M4 15v5h5M4 9V4h5"/>'),
    elite: svg('<path d="M12 3a7 7 0 00-7 7c0 2.5 1.3 4.1 3 5.1V19h8v-3.9c1.7-1 3-2.6 3-5.1a7 7 0 00-7-7z"/><circle cx="9.3" cy="10.5" r="1.2"/><circle cx="14.7" cy="10.5" r="1.2"/><path d="M11 15h2"/>'),
    rest: svg('<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 8v8M8 12h8"/>'),
    shop: svg('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 016 0v2"/>'),
    event: svg('<path d="M12 2l10 10-10 10L2 12z"/><path d="M9.5 9.5a2.6 2.6 0 115 0c0 1.8-2.5 1.8-2.5 3.5"/><circle cx="12" cy="16.4" r=".7" fill="currentColor" stroke="none"/>'),
    boss: svg('<path d="M3 8l4.5 3.5L12 5l4.5 6.5L21 8l-1.5 10h-15z"/>')
  };

  function ico(name, cls) {
    return '<span class="ico ' + (cls || '') + '">' + (ICONS[name] || '') + '</span>';
  }

  function nodeIcon(type) {
    return NODE_ICONS[type] || '';
  }

  function radarSVG() {
    return (
      '<svg class="radar" viewBox="0 0 600 600" aria-hidden="true" focusable="false">' +
      '<defs>' +
      '<linearGradient id="reconSweep" x1="300" y1="300" x2="520" y2="100" gradientUnits="userSpaceOnUse">' +
      '<stop offset="0" stop-color="#4fe3d0" stop-opacity="0.34"/>' +
      '<stop offset="1" stop-color="#4fe3d0" stop-opacity="0"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<circle class="radar-ring" cx="300" cy="300" r="280"/>' +
      '<circle class="radar-ring" cx="300" cy="300" r="210"/>' +
      '<circle class="radar-ring" cx="300" cy="300" r="140"/>' +
      '<circle class="radar-ring hot" cx="300" cy="300" r="70"/>' +
      '<path class="radar-line" d="M300 20v560M20 300h560M102 102l396 396M498 102L102 498"/>' +
      '<g class="radar-sweep"><path d="M300 300L300 20A280 280 0 0 1 496 160Z" fill="url(#reconSweep)"/></g>' +
      '<circle class="radar-blip" cx="394" cy="206" r="4"/>' +
      '<circle class="radar-blip b2" cx="228" cy="172" r="3"/>' +
      '<circle class="radar-blip b3" cx="438" cy="382" r="5"/>' +
      '<circle class="radar-blip b2" cx="190" cy="410" r="3"/>' +
      '<circle class="radar-blip" cx="306" cy="300" r="3"/>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Small helpers                                                       */
  /* ------------------------------------------------------------------ */
  function esc(value) { return U.escapeHtml(value); }

  function hpPct(cur, max) {
    if (!max) return 0;
    return Math.max(0, Math.min(100, Math.round((cur / max) * 100)));
  }

  function hpBarHTML(cur, max, label) {
    const pct = hpPct(cur, max);
    return (
      '<span class="hp-bar" role="img" aria-label="' + esc(label || 'HP') + ' ' + cur + ' / ' + max + '">' +
      '<span class="hp-fill" style="width:' + pct + '%"></span>' +
      '<span class="hp-num">' + cur + ' / ' + max + '</span>' +
      '</span>'
    );
  }

  function blockBadgeHTML(value, showZero) {
    if (!value && !showZero) return '';
    return '<span class="block-badge' + (value ? '' : ' zero') + '" title="Block absorbs incoming damage until your next turn.">' + ico('shield') + ' ' + value + '</span>';
  }

  function defenseBadgeHTML(value) {
    if (!value) return '';
    return '<span class="block-badge defense-badge" title="Defense: every incoming hit deals ' + value + ' less damage.">DEF ' + value + '</span>';
  }

  function statusPills(unit) {
    const list = E.getStatuses(unit);
    if (!list.length) return '';
    return list.map(function (s) {
      const info = R.statusInfo[s.key] || { name: s.key, debuff: false, desc: '' };
      let title = info.name + ' — ' + info.desc;
      let value;
      if (s.key === 'burn' || s.key === 'poison') {
        const perTurn = s.key === 'burn' ? (E.BURN_DAMAGE || 1) : 1;
        value = esc(info.name) + ' <b>' + perTurn + '</b><span class="status-suffix">/turn · ' + s.value + 't</span>';
        title = info.name + ' — Deals ' + perTurn + ' damage per turn, ignoring Block. ' + s.value + (s.value === 1 ? ' turn' : ' turns') + ' remaining.';
      } else {
        value = esc(info.name) + ' <b>' + s.value + '</b>';
      }
      return '<span class="status-pill ' + (info.debuff ? 'debuff' : 'buff') + '" title="' + esc(title) + '">' + value + '</span>';
    }).join('');
  }

  function classEmblem(cls, extra) {
    return '<span class="emblem ' + (extra || '') + '" style="--cc:' + cls.color + '">' + esc(cls.glyph) + '</span>';
  }

  function hpBarMini(cur, max) {
    return '<span class="mini-bar" aria-hidden="true"><span style="width:' + hpPct(cur, max) + '%"></span></span>';
  }

  function currentAct(run) {
    return R.acts[run.act] || R.acts[0];
  }

  function roomLabel(run) {
    if (!run) return '';
    if (run.phase === 'actClear' || run.phase === 'victory') return 'ACT COMPLETE';
    if (!run.map) return '';
    const idx = Math.min(run.map.stageIndex + 1, E.STAGES + 1);
    return 'ROOM ' + idx + ' / ' + (E.STAGES + 1);
  }

  function roomEyebrow(run) {
    const act = currentAct(run);
    if (run.phase === 'actClear') return (R.acts[run.actClear ? run.actClear.fromAct : run.act] || act).tag + ' COMPLETE';
    if (run.phase === 'reward') return act.tag + ' // ' + act.name + ' // CLEARED';
    return act.tag + ' // ' + act.name + ' // ' + roomLabel(run);
  }

  function titleForLevel(run) {
    return run.phase === 'reward' ? 'Rewards' : 'RECON';
  }

  function activeRunLine() {
    if (!state.run) return '';
    const run = state.run;
    const cls = R.classes[run.classId];
    return '<p class="title-active">RUN IN PROGRESS <span>·</span> ' + esc(cls.name) + ' <span>·</span> ' + esc(currentAct(run).tag) + ' ' + esc(currentAct(run).name) + ' <span>·</span> ' + esc(roomLabel(run)) + '</p>';
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function gearHTML(gear, opts) {
    opts = opts || {};
    const rarity = R.rarityInfo[gear.rarity] || { label: gear.rarity, color: '#8a98ad' };
    const classes = ['gear-card'];
    if (opts.selected) classes.push('selected');
    if (opts.unavailable) classes.push('unavailable');
    if (opts.extraClass) classes.push(opts.extraClass);
    const inner =
      '<span class="gear-icon" style="--gc:' + rarity.color + '">' + ico('gear') + '</span>' +
      '<span class="gear-body">' +
        '<span class="gear-name">' + esc(gear.name) + '</span>' +
        '<span class="gear-rarity">' + (opts.spent ? 'SPENT' : esc(rarity.label)) + '</span>' +
        '<span class="gear-desc">' + esc(gear.desc) + '</span>' +
      '</span>';
    if (opts.action) {
      const attrs = opts.attrs || '';
      const disabled = opts.unavailable ? ' disabled' : '';
      const aria = opts.ariaLabel ? ' aria-label="' + esc(opts.ariaLabel) + '"' : '';
      const pressed = opts.selected != null ? ' aria-pressed="' + (opts.selected ? 'true' : 'false') + '"' : '';
      return '<button type="button" class="' + classes.join(' ') + '" data-action="' + esc(opts.action) + '" ' + attrs + pressed + aria + disabled + '>' + inner + '</button>';
    }
    return '<div class="' + classes.join(' ') + '">' + inner + '</div>';
  }

  function moveCardHTML(action) {
    const cat = (R.actionCategoriesById && R.actionCategoriesById[action.category]) || { label: action.category, tone: action.tone };
    const art = ACTION_ART[action.id] || ACTION_ART[action.category] || '';
    return (
      '<div class="move-card tone-' + esc(action.tone || cat.tone) + '">' +
        '<span class="move-card-art">' + art + '</span>' +
        '<span class="move-card-body">' +
          '<span class="move-card-head"><b>' + esc(action.name) + '</b><em>' + (action.spCost ? action.spCost + ' SP' : 'FREE') + '</em></span>' +
          '<span class="move-card-kind">' + esc(cat.label) + ' move card</span>' +
          '<span class="move-card-desc">' + esc(action.desc) + '</span>' +
        '</span>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Persistence                                                         */
  /* ------------------------------------------------------------------ */
  function formatIntel(value) {
    const n = Math.round((Number(value) || 0) * 100) / 100;
    return String(n);
  }

  function normalizeMeta(meta) {
    const src = meta && typeof meta === 'object' ? meta : {};
    const def = R.defaultMeta();
    const out = {
      intel: Math.max(0, Math.round((Number(src.intel) || 0) * 100) / 100),
      unlocked: Array.isArray(src.unlocked) ? src.unlocked.filter(function (id) { return !!R.classes[id]; }) : def.unlocked.slice(),
      runs: Math.max(0, Math.floor(Number(src.runs) || 0)),
      wins: Math.max(0, Math.floor(Number(src.wins) || 0)),
      bestAct: Math.max(0, Math.min(3, Math.floor(Number(src.bestAct) || 0)))
    };
    ['vanguard', 'ghost'].forEach(function (id) { if (out.unlocked.indexOf(id) === -1) out.unlocked.push(id); });
    return out;
  }

  function saveState() {
    try {
      const data = {
        v: SAVE_VERSION,
        meta: state.meta,
        run: state.run,
        settings: state.settings,
        loadout: state.loadout
      };
      global.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (err) {
      /* Storage can be unavailable (private mode / quotas); the run still works in memory. */
    }
  }

  function validPhase(phase) {
    return ['map', 'combat', 'reward', 'shop', 'rest', 'event', 'eventResult', 'actClear', 'victory', 'defeat'].indexOf(phase) !== -1;
  }

  function loadState() {
    let saved = null;
    try {
      const raw = global.localStorage.getItem(SAVE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (err) { saved = null; }
    if (saved && saved.v === SAVE_VERSION) {
      if (saved.meta) state.meta = normalizeMeta(saved.meta);
      if (saved.settings && typeof saved.settings.sound === 'boolean') state.settings.sound = saved.settings.sound;
      if (saved.loadout && R.classes[saved.loadout.classId] && R.doctrines[saved.loadout.doctrineId]) {
        state.loadout.classId = saved.loadout.classId;
        if (R.affinities && R.affinities[saved.loadout.affinityId]) {
          state.loadout.affinityId = saved.loadout.affinityId;
        }
        state.loadout.doctrineId = saved.loadout.doctrineId;
        if (R.starterCardIds && R.starterCardIds.indexOf(saved.loadout.starterCardId) !== -1) {
          state.loadout.starterCardId = saved.loadout.starterCardId;
        }
      }
      if (saved.run && saved.run.v === 5 && R.classes[saved.run.classId] && R.affinities[saved.run.affinityId] && R.doctrines[saved.run.doctrineId] && validPhase(saved.run.phase)) {
        state.run = saved.run;
        if (typeof state.run.sp !== 'number' || !isFinite(state.run.sp)) {
          state.run.sp = E.bankedSp ? E.bankedSp(state.run) : 0;
        }
        /* Older saves may have combat enemies without the new permanent
         * Defense field; fill it from the enemy definition. */
        if (state.run.combat && Array.isArray(state.run.combat.enemies)) {
          state.run.combat.enemies.forEach(function (e) {
            const def = R.enemies[e.defId];
            if (def && typeof e.defense !== 'number') e.defense = def.defense || 0;
          });
        }
        /* Drop gear that no longer exists from older saves (for example a
         * removed Frag Grenade) and clean any offered reward or shop stock. */
        if (Array.isArray(state.run.gear)) {
          state.run.gear = state.run.gear.filter(function (gid) { return !!R.gearById[gid]; });
        }
        if (state.run.rewards && Array.isArray(state.run.rewards.gears)) {
          state.run.rewards.gears = state.run.rewards.gears.filter(function (gid) { return !!R.gearById[gid]; });
        }
        if (state.run.shop && state.run.shop.gear && !R.gearById[state.run.shop.gear.gearId]) {
          state.run.shop.gear = null;
        }
        if (state.run.phase === 'victory' || state.run.phase === 'defeat') {
          let summary = state.run.summary;
          if (!state.run.completed) summary = E.completeRun(state.run, state.meta);
          state.endSummary = summary;
          state.run = null;
          state.screen = 'end';
        }
      }
    }
    if (!state.meta.unlocked.includes(state.loadout.classId)) state.loadout.classId = 'vanguard';
  }

  /* ------------------------------------------------------------------ */
  /* Title                                                              */
  /* ------------------------------------------------------------------ */
  function soundButton() {
    const on = state.settings.sound;
    return '<button type="button" class="icon-btn" data-action="toggleSound" aria-label="' + (on ? 'Mute sound' : 'Enable sound') + '" title="' + (on ? 'Sound on' : 'Sound off') + '">' + ico(on ? 'sound' : 'mute') + '</button>';
  }

  function helpButton() {
    return '<button type="button" class="icon-btn" data-action="openHelp" aria-label="How to play" title="Field manual">' + ico('help') + '</button>';
  }

  /* Hand-drawn category cards for the top-left action panel. */
  const ACTION_ART = {
    ball: '<svg viewBox="0 0 64 72" aria-hidden="true"><rect x="6" y="4" width="52" height="64" rx="7" fill="#7d2bb0" stroke="#201827" stroke-width="4"/><rect x="11" y="9" width="42" height="54" rx="4" fill="none" stroke="#e0b4f2" stroke-width="2" stroke-dasharray="2 3"/><path d="M22 31c5-10 19-12 26-5" fill="none" stroke="#fff4e6" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="38" r="13" fill="#fff4e6" stroke="#201827" stroke-width="2.5"/><circle cx="28" cy="40" r="2.6" fill="#d16be8"/><path d="M38 28c3 2 5 5 6 8" fill="none" stroke="#e8c8f7" stroke-width="2.5" stroke-linecap="round"/></svg>',
    sword: '<svg viewBox="0 0 64 72" aria-hidden="true"><rect x="6" y="4" width="52" height="64" rx="7" fill="#b51d5b" stroke="#201827" stroke-width="4"/><rect x="11" y="9" width="42" height="54" rx="4" fill="none" stroke="#f0b6d4" stroke-width="2" stroke-dasharray="2 3"/><path d="M43 15l7 7-26 27-8-8z" fill="#fff6e3" stroke="#201827" stroke-width="2.5"/><path d="M14 48l8 8M19 52l-3 3M27 44l7 7" fill="none" stroke="#ffd56b" stroke-width="4" stroke-linecap="round"/></svg>',
    other: '<svg viewBox="0 0 64 72" aria-hidden="true"><rect x="6" y="4" width="52" height="64" rx="7" fill="#e39a19" stroke="#201827" stroke-width="4"/><rect x="11" y="9" width="42" height="54" rx="4" fill="none" stroke="#ffe0a0" stroke-width="2" stroke-dasharray="2 3"/><circle cx="22" cy="37" r="6" fill="none" stroke="#fff6e3" stroke-width="3"/><circle cx="32" cy="37" r="6" fill="none" stroke="#fff6e3" stroke-width="3"/><circle cx="42" cy="37" r="6" fill="none" stroke="#fff6e3" stroke-width="3"/><path d="M16 23l6 6M48 23l-6 6" stroke="#fff6e3" stroke-width="2.5" stroke-linecap="round"/></svg>',
    launcher: '<img src="assets/cards/launcher.png" alt="" aria-hidden="true" draggable="false">',
    strategies: '<svg viewBox="0 0 64 72" aria-hidden="true"><rect x="6" y="4" width="52" height="64" rx="7" fill="#24b3d5" stroke="#201827" stroke-width="4"/><rect x="11" y="9" width="42" height="54" rx="4" fill="none" stroke="#b8f1fb" stroke-width="2" stroke-dasharray="2 3"/><rect x="18" y="20" width="28" height="25" rx="2" fill="none" stroke="#fff6e3" stroke-width="2.5"/><path d="M18 30h13v-10M31 30l7 7M38 37h8M27 45l7-7" fill="none" stroke="#fff6e3" stroke-width="2.5" stroke-linecap="round"/></svg>',
    linebounce: '<svg viewBox="0 0 64 72" aria-hidden="true"><rect x="6" y="4" width="52" height="64" rx="7" fill="#6b2a9f" stroke="#201827" stroke-width="4"/><rect x="11" y="9" width="42" height="54" rx="4" fill="none" stroke="#e0b4f2" stroke-width="2" stroke-dasharray="2 3"/><path d="M16 48L27 29L38 48L49 29" fill="none" stroke="#ffd56b" stroke-width="4" stroke-linejoin="miter"/><circle cx="16" cy="48" r="6" fill="#fff4e6" stroke="#201827" stroke-width="2.5"/><circle cx="27" cy="29" r="6" fill="#fff4e6" stroke="#201827" stroke-width="2.5"/><circle cx="38" cy="48" r="6" fill="#fff4e6" stroke="#201827" stroke-width="2.5"/><circle cx="49" cy="29" r="6" fill="#fff4e6" stroke="#201827" stroke-width="2.5"/></svg>',
    power_stab: '<img src="assets/cards/power-stab.png" alt="" aria-hidden="true" draggable="false">',
    sword_toss: '<img src="assets/cards/sword-toss.png" alt="" aria-hidden="true" draggable="false">',
    infect: '<img src="assets/cards/infect.png" alt="" aria-hidden="true" draggable="false">',
    fireball: '<img src="assets/cards/fireball.png" alt="" aria-hidden="true" draggable="false">',
    focus: '<img src="assets/cards/focus.png" alt="" aria-hidden="true" draggable="false">',
    rocket_boots: '<svg viewBox="0 0 64 72" aria-hidden="true"><rect x="6" y="4" width="52" height="64" rx="7" fill="#d87d12" stroke="#201827" stroke-width="4"/><rect x="11" y="9" width="42" height="54" rx="4" fill="none" stroke="#ffe0a0" stroke-width="2" stroke-dasharray="2 3"/><path d="M25 19h12v18h10l7 8v8H25z" fill="#7a4a32" stroke="#201827" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 52c-5 3-5 10-12 13 7 2 12-2 15-8M39 52c4 4 3 9 9 13 2-6-1-10-4-13" fill="#ffd24a" stroke="#201827" stroke-width="2" stroke-linejoin="round"/><path d="M30 23h4v13h-4z" fill="#ffd56b"/><path d="M47 30h9v3h-9z" fill="#c9d5e0" stroke="#201827" stroke-width="1.5"/></svg>',
    extra_fire: '<img src="assets/cards/extra-fire.png" alt="" aria-hidden="true" draggable="false">',
    venom: '<img src="assets/cards/venom.png" alt="" aria-hidden="true" draggable="false">',
    dodge: '<img src="assets/cards/dodge.png" alt="" aria-hidden="true" draggable="false">'
  };

  function actionPanelHTML(run) {
    const inCombat = run.phase === 'combat' && !!run.combat;
    const locked = state.busy || state.animating || !!state.modal;
    const movesLeft = inCombat ? Math.max(0, E.MAX_MOVES - (run.combat.movesThisTurn || 0)) : 0;
    const categories = R.actionCategoriesFor ? R.actionCategoriesFor(run.classId) : R.actionCategories;
    const selectedAction = state.selectedAction && R.actions[state.selectedAction] ? R.actions[state.selectedAction] : null;
    const buttons = categories.map(function (cat) {
      const label = cat.label;
      if (cat.menu) {
        const inCategory = R.actionsInCategory ? R.actionsInCategory(run, cat.id) : [];
        const canUseWithoutMove = inCategory.some(function (a) { return a.usesMove === false; });
        const available = inCombat && !locked && inCategory.length > 0 && (movesLeft > 0 || canUseWithoutMove);
        const selected = !!(selectedAction && selectedAction.category === cat.id);
        const classes = ['action-btn', 'tone-' + cat.tone, 'has-menu'];
        if (selected) classes.push('is-selected');
        if (!available) classes.push('is-unavailable');
        let title = 'Open ' + label + ' moves';
        if (inCategory.length) title += ': ' + inCategory.map(function (a) { return a.name; }).join(', ');
        if (!inCombat) title += ' (combat only)';
        else if (movesLeft <= 0) title += canUseWithoutMove ? '. Extra Fire is still usable without a move.' : '. You already used both moves this turn.';
        return (
          '<button type="button" class="' + classes.join(' ') + '" data-action="openActionMenu" data-id="' + esc(cat.id) + '"' +
            ' aria-label="' + esc('Open ' + label + ' moves') + '" aria-haspopup="dialog" aria-pressed="' + (selected ? 'true' : 'false') + '"' +
            (available ? '' : ' disabled') + ' title="' + esc(title) + '">' +
            '<span class="action-btn-label">' + esc(label) + '</span>' +
            '<span class="action-btn-token" data-tone="' + esc(cat.tone) + '">' + (ACTION_ART[cat.actionId] || ACTION_ART[cat.id] || '') +
              '<span class="action-menu-flag" aria-hidden="true">▾</span></span>' +
          '</button>'
        );
      }
      const actionId = cat.actionId || cat.id;
      const action = cat.actionId && R.actions[cat.actionId];
      const can = action && inCombat ? E.canUseAction(run, cat.actionId) : { ok: false };
      const available = cat.empty ? (inCombat && !locked && movesLeft > 0) : (!!action && !locked && can.ok);
      const selected = !!action && state.selectedAction === cat.actionId;
      const classes = ['action-btn', 'tone-' + cat.tone];
      if (selected) classes.push('is-selected');
      if (!action || cat.empty) classes.push('is-empty');
      if (!available) classes.push('is-unavailable');
      const cost = action ? '<span class="action-cost" aria-label="Costs ' + action.spCost + ' SP">' + action.spCost + '</span>' : '';
      let title = cat.empty ? 'Strategies — empty for now.' : (action ? action.desc : label);
      if (action && !inCombat) title += ' (combat only)';
      else if (action && inCombat && movesLeft <= 0) title += ' You already used both moves this turn.';
      else if (action && inCombat && !can.ok && can.error) title += ' ' + can.error;
      return (
        '<button type="button" class="' + classes.join(' ') + '" data-action="useAction" data-id="' + esc(actionId) + '"' +
          ' aria-label="' + esc(label + (action ? ' — ' + action.name : '')) + '" aria-pressed="' + (selected ? 'true' : 'false') + '"' +
          (available ? '' : ' disabled') + ' title="' + esc(title) + '">' +
          '<span class="action-btn-label">' + esc(label) + '</span>' +
          '<span class="action-btn-token" data-tone="' + esc(cat.tone) + '">' + (ACTION_ART[cat.actionId] || ACTION_ART[cat.id] || '') + cost + '</span>' +
        '</button>'
      );
    }).join('');
    return '<nav class="action-panel" aria-label="Combat actions">' + buttons + '</nav>';
  }

  /* Pixel-RPG HUD pieces. */
  function dockHTML(items, ariaLabel) {
    return (
      '<nav class="pix-dock" aria-label="' + esc(ariaLabel || 'Menu') + '">' +
        items.map(function (it) {
          const badge = it.badge != null ? '<span class="dock-badge">' + esc(it.badge) + '</span>' : '';
          const action = it.action ? ' data-action="' + esc(it.action) + '"' : '';
          return (
            '<button type="button" class="dock-btn tone-' + esc(it.tone || 'blue') + (it.primary ? ' is-primary' : '') + '"' + action +
              ' title="' + esc(it.title || it.label) + '">' +
              '<span class="dock-label">' + esc(it.label) + '</span>' +
              '<span class="dock-icon">' + ico(it.icon, 'ico-lg') + badge + '</span>' +
            '</button>'
          );
        }).join('') +
      '</nav>'
    );
  }

  function titleDockItems() {
    const hasRun = !!state.run;
    return [
      { label: 'Play', icon: 'play', action: hasRun ? 'continueRun' : 'startNewRun', tone: 'purple', primary: true, title: hasRun ? 'Continue saved run' : 'Start a new run' },
      { label: 'Help', icon: 'help', action: 'openHelp', tone: 'gray', title: 'Field manual' },
      { label: 'Sound', icon: state.settings.sound ? 'sound' : 'mute', action: 'toggleSound', tone: 'red', title: state.settings.sound ? 'Sound on' : 'Sound off' },
      { label: 'New', icon: 'plus', action: hasRun ? 'requestNewRun' : 'startNewRun', tone: 'blue', title: 'Start a fresh run' }
    ];
  }

  function titleSwordSVG() {
    return (
      '<svg class="title-sword" viewBox="0 0 190 430" aria-hidden="true" focusable="false">' +
        '<polygon points="95,8 122,70 122,286 68,286 68,70" fill="#eaf6ff" stroke="#2d2431" stroke-width="12" stroke-linejoin="miter"/>' +
        '<rect x="83" y="70" width="12" height="214" fill="#ffffff"/>' +
        '<rect x="74" y="108" width="42" height="32" fill="#c1ddff"/>' +
        '<rect x="101" y="140" width="10" height="142" fill="#b6d8f6"/>' +
        '<rect x="48" y="284" width="94" height="28" rx="5" fill="#ffc83d" stroke="#2d2431" stroke-width="12"/>' +
        '<rect x="58" y="290" width="74" height="8" fill="#fff0a6"/>' +
        '<rect x="80" y="312" width="30" height="70" rx="4" fill="#7b4b2b" stroke="#2d2431" stroke-width="12"/>' +
        '<rect x="88" y="322" width="8" height="44" fill="#a86c42"/>' +
        '<rect x="68" y="382" width="54" height="26" rx="8" fill="#ffe082" stroke="#2d2431" stroke-width="12"/>' +
        '<rect x="76" y="388" width="38" height="7" fill="#fff4c2"/>' +
      '</svg>'
    );
  }

  function titleRecordsHTML() {
    const records = [
      ['RUNS', state.meta.runs],
      ['WINS', state.meta.wins],
      ['BEST ACT', state.meta.bestAct ? ROMAN[state.meta.bestAct] : '—'],
      ['INTEL', formatIntel(state.meta.intel)]
    ];
    return (
      '<div class="title-records" aria-label="Save records">' +
        records.map(function (r) {
          return '<span class="trec"><em>' + esc(r[0]) + '</em><b>' + esc(r[1]) + '</b></span>';
        }).join('') +
      '</div>'
    );
  }

  function titleActorsHTML(classId) {
    const foeIds = R.titleFoes || ['nooblet', 'banished_knight', 'cruel_king'];
    const foes = foeIds.map(function (id) {
      const def = R.enemies[id];
      return (
        '<div class="title-foe foe-' + R.sprites.enemyArt(id) + '">' +
          '<div class="title-foe-art">' + R.sprites.enemySVG(id) + '</div>' +
          '<div class="title-foe-hp"><span class="mini-hp" aria-hidden="true"><span style="width:100%"></span></span><b>' + E.enemyDisplayHp(def) + '</b></div>' +
        '</div>'
      );
    }).join('');
    return (
      '<div class="title-actors" aria-hidden="true">' +
        '<div class="title-hero">' + R.sprites.classSVG(classId) + '</div>' +
        '<div class="title-foes">' + foes + '</div>' +
      '</div>'
    );
  }

  function runCardConfig(run) {
    const c = run.combat;
    const inCombat = !!c && run.phase === 'combat';
    return {
      classId: run.classId,
      hp: c ? c.player.hp : run.hp,
      maxHp: run.maxHp,
      sp: inCombat ? c.player.sp : (E.bankedSp ? E.bankedSp(run) : E.startingSp(run)),
      maxSp: inCombat ? c.player.maxSp : E.MAX_SP,
      movesLeft: inCombat ? Math.max(0, E.MAX_MOVES - (c.movesThisTurn || 0)) : null,
      maxMoves: E.MAX_MOVES,
      revivesLeft: run.revivesLeft == null ? E.REVIVES_PER_RUN : run.revivesLeft,
      maxRevives: E.REVIVES_PER_RUN
    };
  }

  function runCardMeta(run) {
    const act = currentAct(run);
    if (run.combat) return act.tag + ' · ' + roomLabel(run) + ' · TURN ' + run.combat.turn;
    return act.tag + ' · ' + act.name + ' · ' + roomLabel(run);
  }

  function titleCardConfig() {
    if (state.run) return runCardConfig(state.run);
    const cls = R.classes[state.loadout.classId];
    const doctrine = R.doctrines[state.loadout.doctrineId] || {};
    const maxHp = cls.hp + (doctrine.maxHp || 0);
    const sp = E.startingSp({
      doctrineId: state.loadout.doctrineId,
      gear: []
    });
    return { classId: state.loadout.classId, hp: maxHp, maxHp: maxHp, sp: sp, maxSp: E.MAX_SP, movesLeft: null, maxMoves: E.MAX_MOVES };
  }

  function playerCardHTML(cfg, opts) {
    opts = opts || {};
    const cls = R.classes[cfg.classId];
    const pct = hpPct(cfg.hp, cfg.maxHp);
    const totalPips = Math.max(cfg.maxSp || 0, cfg.sp || 0, 1);
    let pips = '';
    for (let i = 0; i < totalPips; i++) pips += '<span class="pc-pip' + (i < cfg.sp ? ' filled' : '') + '"></span>';
    let moves = '';
    if (cfg.movesLeft != null) {
      let movePips = '';
      for (let i = 0; i < (cfg.maxMoves || 2); i++) movePips += '<span class="pc-pip pc-move-pip' + (i < cfg.movesLeft ? ' filled' : '') + '"></span>';
      moves =
        '<div class="pc-row pc-moves-row">' +
          '<span class="pc-label">MOVES</span>' +
          '<span class="pc-pips" aria-label="' + cfg.movesLeft + ' of ' + (cfg.maxMoves || 2) + ' moves left" title="Moves left this turn. Enemies act after your second move.">' + movePips + '</span>' +
          '<span class="pc-num">' + cfg.movesLeft + '/' + (cfg.maxMoves || 2) + '</span>' +
        '</div>';
    }
    let reviveBadge = '';
    if (cfg.maxRevives) {
      const left = Math.max(0, Math.min(cfg.maxRevives, Number(cfg.revivesLeft) || 0));
      reviveBadge =
        '<span class="pc-revive-badge' + (left > 0 ? '' : ' spent') + '" aria-label="' + left + ' of ' + cfg.maxRevives + ' revives left" title="At 0 HP you can choose to self revive at 50% of maximum HP or bleed out. Each run includes ' + cfg.maxRevives + ' revive.">' +
          'REVIVE <b>' + left + '</b>' +
        '</span>';
    }
    return (
      '<div class="player-hud' + (opts.title ? ' title-hud' : '') + '" id="player-panel">' +
        '<div class="player-card pix-checker">' +
          (opts.meta ? '<div class="pc-meta">' + esc(opts.meta) + '</div>' : '') +
          '<div class="pc-name">' + esc(cls.name) + '</div>' +
          reviveBadge +
          '<div class="pc-row pc-hp-row">' +
            '<span class="pc-label">HP</span>' +
            '<span class="pc-bar' + (pct <= 35 ? ' low' : '') + '" role="img" aria-label="HP ' + cfg.hp + ' of ' + cfg.maxHp + '">' +
              '<span class="pc-bar-fill" style="width:' + pct + '%"></span><b>' + cfg.hp + ' / ' + cfg.maxHp + '</b>' +
            '</span>' +
          '</div>' +
          '<div class="pc-row">' +
            '<span class="pc-label">SP</span>' +
            '<span class="pc-pips" aria-label="' + cfg.sp + ' of ' + cfg.maxSp + ' SP" title="SP: special points. Max ' + cfg.maxSp + '; saved between turns and battles, and you gain 1 at the start of turns 3, 5, 7…">' + pips + '</span>' +
            '<span class="pc-num">' + cfg.sp + '/' + cfg.maxSp + '</span>' +
          '</div>' +
          moves +
        '</div>' +
      '</div>'
    );
  }

  function actPillHTML(run) {
    const act = currentAct(run);
    return (
      '<div class="act-pill">' +
        '<span class="act-pill-tag">' + esc(act.tag) + '</span>' +
        '<span class="act-pill-name">' + esc(act.name) + '</span>' +
        '<span class="act-pill-room">' + esc(roomLabel(run)) + (run.combat ? ' · TURN ' + run.combat.turn : '') + '</span>' +
      '</div>'
    );
  }

  function runPurseHTML(run) {
    const soundLabel = state.settings.sound ? 'Sound on' : 'Sound off';
    return (
      '<div class="run-purse">' +
        '<span class="purse-chip" title="Credits">' + ico('coin', 'ico-sm') + '<b>' + run.credits + '</b><em>CRED</em></span>' +
        '<span class="purse-chip" title="Intel earned this run">' + ico('intel', 'ico-sm') + '<b>' + formatIntel(run.intelEarned) + '</b><em>INTEL</em></span>' +
        (run.combat
          ? '<button type="button" class="pix-icon-btn" data-action="openLog" aria-label="Combat log" title="Combat log">' + ico('pulse') + '</button>'
          : '') +
        '<button type="button" class="pix-icon-btn" data-action="openMenu" aria-label="Menu" title="Menu">' + ico('menu') + '</button>' +
        '<button type="button" class="pix-icon-btn" data-action="toggleSound" aria-label="' + soundLabel + '" title="' + soundLabel + '">' + ico(state.settings.sound ? 'sound' : 'mute') + '</button>' +
      '</div>'
    );
  }

  function runTickHTML(run) {
    if (!run.combat || !run.combat.log.length) return '';
    const lines = run.combat.log.filter(function (line) {
      const text = String(line).trim();
      return !/^—\s*Turn\s+\d+\s*—$/.test(text) && !/^—\s*.+\s+enters the room\s*—$/.test(text);
    });
    if (!lines.length) return '';
    return '<div class="run-ticker" title="' + esc(lines.slice(-6).join('\n')) + '">' + esc(lines[lines.length - 1]) + '</div>';
  }

  function heroBadgesHTML(run) {
    const p = run.combat.player;
    let html = '';
    html += defenseBadgeHTML(p.defense || 0);
    if (p.block > 0) html += blockBadgeHTML(p.block, false);
    html += statusPills(p);
    html += p.powers.map(function (pw) {
      const info = R.powerInfo[pw.id] || { name: pw.id, desc: '' };
      const desc = (info.desc || '').replace(/N/g, String(pw.value));
      return '<span class="power-chip" title="' + esc(info.name + ' — ' + desc) + '">' + esc(info.name) + ' <b>' + pw.value + '</b></span>';
    }).join('');
    return '<div class="hero-badges">' + html + '</div>';
  }

  function foeUnitHTML(run, e, labels, targeting) {
    const def = R.enemies[e.defId];
    const alive = e.alive;
    const intent = alive ? E.getIntent(run, e) : null;
    const targetable = targeting && alive;
    const art = R.sprites.enemyArt(e.defId);
    const classes = ['foe', 'tag-' + def.tag, 'art-' + art, 'foe-' + e.defId];
    if (!alive) classes.push('dead');
    if (targetable) classes.push('targetable');
    if (e.phase2) classes.push('enraged');
    const status = alive ? statusPills(e) : '';
    const badges = (alive && e.defense ? defenseBadgeHTML(e.defense) : '') +
      (alive && e.block > 0 ? blockBadgeHTML(e.block, false) : '') + status;
    return (
      '<button type="button" class="' + classes.join(' ') + '" data-action="targetEnemy" data-uid="' + e.uid + '" data-unit="' + e.uid + '"' +
        (alive ? '' : ' disabled') + ' aria-label="' + esc(labels[e.uid] + (targetable ? ', select as target' : '')) + '">' +
        '<span class="foe-intent">' + (alive ? intentChipsHTML(intent) : '<span class="intent-none">KO</span>') + '</span>' +
        '<span class="foe-art">' + R.sprites.enemySVG(e.defId) + '</span>' +
        '<span class="foe-plate">' +
          (def.tag !== 'normal' ? '<span class="foe-tag tag-' + esc(def.tag) + '">' + esc(TAG_LABELS[def.tag] || def.tag) + '</span>' : '') +
          '<span class="foe-name">' + esc(labels[e.uid]) + '</span>' +
          (e.phase2 ? '<span class="foe-rage">ENRAGED</span>' : '') +
        '</span>' +
        '<span class="foe-hp">' + hpBarHTML(e.hp, e.maxHp, labels[e.uid] + ' HP') + '</span>' +
        (badges ? '<span class="foe-status">' + badges + '</span>' : '') +
        (targetable ? '<span class="foe-target-flag" aria-hidden="true">TARGET</span>' : '') +
      '</button>'
    );
  }

  function renderTitle() {
    const hasRun = !!state.run;
    const classId = hasRun ? state.run.classId : state.loadout.classId;
    return (
      '<div class="screen title-screen">' +
        dockHTML(titleDockItems(), 'Main menu') +
        titleRecordsHTML() +
        '<main class="title-main">' +
          '<div class="title-copy">' +
            '<p class="title-kicker">AN ORIGINAL ROGUELIKE ACTION GAME</p>' +
            '<div class="title-logo">' +
              titleSwordSVG() +
              '<h1 class="pix-logo" aria-label="RECON">RECON</h1>' +
            '</div>' +
            '<p class="title-sub">SHADOWS OF THE SPIRE</p>' +
            '<p class="title-tagline">Pick a loadout. Time your actions. Break the spire.</p>' +
            activeRunLine() +
          '</div>' +
          titleActorsHTML(classId) +
        '</main>' +
        playerCardHTML(titleCardConfig(), { title: true }) +
        '<footer class="title-footer">' +
          '<span>BUILD 2.0 // LOCAL SAVE</span>' +
          '<span>An original game inspired by RENPŌ. <a href="https://github.com/MrKetchup1st/recon" target="_blank" rel="noopener">SOURCE</a></span>' +
        '</footer>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Loadout                                                            */
  /* ------------------------------------------------------------------ */
  function renderLoadout() {
    const lo = state.loadout;
    const cls = R.classes[lo.classId];
    const affinity = R.affinities[lo.affinityId] || R.affinities.none;
    const doctrine = R.doctrines[lo.doctrineId] || {};
    const maxHp = cls.hp + (doctrine.maxHp || 0);

    const classCards = R.classIds.map(function (id) {
      const c = R.classes[id];
      const unlocked = state.meta.unlocked.indexOf(id) !== -1;
      const selected = lo.classId === id;
      const affordable = state.meta.intel >= c.unlockCost;
      return (
        '<div class="option-card class-card' + (selected ? ' selected' : '') + (unlocked ? '' : ' locked') + '">' +
          '<button type="button" class="option-main" data-action="pickClass" data-id="' + id + '" aria-pressed="' + (selected ? 'true' : 'false') + '"' + (unlocked ? '' : ' disabled') + '>' +
            '<span class="option-top">' +
              '<span class="option-art" style="--cc:' + c.color + '">' + R.sprites.classSVG(id) + '</span>' +
              '<span class="option-titles"><span class="option-name">' + esc(c.name) + '</span><span class="option-role">' + esc(c.role) + ' · ' + c.hp + ' HP</span></span>' +
              (selected ? '<span class="option-check">EQUIPPED</span>' : '') +
            '</span>' +
            '<span class="option-passive"><strong>' + esc(c.passive.name) + '</strong> — ' + esc(c.passive.desc) + '</span>' +
            '<span class="option-blurb">' + esc(c.blurb) + '</span>' +
          '</button>' +
          (unlocked ? '' :
            '<div class="option-lock"><span class="lock-label">' + ico('lock', 'ico-sm') + ' Locked</span>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="unlockClass" data-id="' + id + '"' + (affordable ? '' : ' disabled') + '>' +
            'UNLOCK — ' + c.unlockCost + ' INTEL</button></div>') +
        '</div>'
      );
    }).join('');

    const affinityCards = R.affinityIds.map(function (id) {
      const a = R.affinities[id];
      const selected = lo.affinityId === id;
      return (
        '<div class="option-card option-compact' + (selected ? ' selected' : '') + '">' +
          '<button type="button" class="option-main" data-action="pickAffinity" data-id="' + id + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
            '<span class="option-top">' +
              '<span class="emblem' + (a.art ? ' affinity-card-icon' : '') + '" style="--cc:' + a.color + '">' +
                (a.art ? '<img src="' + esc(a.art) + '" alt="">' : esc(a.glyph)) +
              '</span>' +
              '<span class="option-titles"><span class="option-name">' + esc(a.name) + '</span><span class="option-role">Affinity</span></span>' +
              (selected ? '<span class="option-check">ATTUNED</span>' : '') +
            '</span>' +
            '<span class="option-blurb">' + esc(a.bonus) + '</span>' +
          '</button>' +
        '</div>'
      );
    }).join('');

    const doctrineCards = R.doctrineIds.map(function (id) {
      const d = R.doctrines[id];
      const selected = lo.doctrineId === id;
      return (
        '<div class="option-card option-compact' + (selected ? ' selected' : '') + '">' +
          '<button type="button" class="option-main" data-action="pickDoctrine" data-id="' + id + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
            '<span class="option-top">' +
              '<span class="emblem" style="--cc:' + d.color + '">' + esc(d.glyph) + '</span>' +
              '<span class="option-titles"><span class="option-name">' + esc(d.name) + '</span><span class="option-role">Doctrine</span></span>' +
              (selected ? '<span class="option-check">EQUIPPED</span>' : '') +
            '</span>' +
            '<span class="option-blurb">' + esc(d.bonus) + '</span>' +
          '</button>' +
        '</div>'
      );
    }).join('');

    const starterGlyphs = { sword_toss: '↗', fireball: '●', focus: '◎', infect: '☣' };
    const starterCardCards = lo.doctrineId === 'card_choice'
      ? '<div class="starter-card-picker">' +
          '<div class="starter-card-head">Choose 1 of 4 starting cards.</div>' +
          '<div class="option-grid starter-grid">' +
            (R.starterCardIds || []).map(function (id) {
              const a = R.actions[id];
              if (!a) return '';
              const selected = lo.starterCardId === id;
              const category = a.category === 'strategies' ? 'Strategy' : a.category === 'ball' ? 'Ball' : 'Sword';
              return (
                '<div class="option-card option-compact starter-option' + (selected ? ' selected' : '') + '">' +
                  '<button type="button" class="option-main" data-action="pickStarterCard" data-id="' + id + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
                    '<span class="option-top">' +
                      '<span class="emblem starter-card-icon" style="--cc:' + a.tone + '">' + (ACTION_ART[id] || esc(starterGlyphs[id] || '✦')) + '</span>' +
                      '<span class="option-titles"><span class="option-name">' + esc(a.name) + '</span><span class="option-role">' + category + ' · ' + (a.spCost ? a.spCost + ' SP' : 'FREE') + '</span></span>' +
                      (selected ? '<span class="option-check">STARTING</span>' : '') +
                    '</span>' +
                    '<span class="option-blurb">' + esc(a.desc) + '</span>' +
                  '</button>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      : '';
    const startingCard = R.actions[lo.starterCardId];
    const kitActions = R.actionCategoriesFor(lo.classId).map(function (cat) {
      if (cat.actionId && R.actions[cat.actionId]) {
        return { label: cat.label, action: R.actions[cat.actionId], tone: cat.tone };
      }
      if (cat.id === 'strategies') {
        if (cls.strategyAction && R.actions[cls.strategyAction]) {
          return { label: 'Strategies', action: R.actions[cls.strategyAction], tone: cat.tone };
        }
        if (startingCard && startingCard.category === 'strategies') {
          return { label: 'Strategies', action: startingCard, tone: cat.tone };
        }
      }
      return null;
    }).filter(function (entry) { return !!entry; });
    const affinityAction = affinity.strategyAction ? R.actions[affinity.strategyAction] : null;
    if (affinityAction && !kitActions.some(function (entry) { return entry.action.id === affinityAction.id; })) {
      kitActions.push({ label: 'Strategies', action: affinityAction, tone: 'cyan' });
    }
    if (lo.doctrineId === 'card_choice' && startingCard && !kitActions.some(function (entry) { return entry.action.id === startingCard.id; })) {
      kitActions.push({ label: startingCard.category === 'strategies' ? 'Strategies' : startingCard.category === 'ball' ? 'Ball' : 'Sword', action: startingCard, tone: startingCard.tone });
    }

    return (
      '<div class="screen loadout-screen">' +
        '<header class="subpage-top">' +
          '<div class="subpage-left">' +
            '<span class="brand-mark"><span class="brand-dot"></span> RECON // LOADOUT</span>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="backToTitle">' + ico('arrowLeft', 'ico-sm') + ' BACK</button>' +
          '</div>' +
          '<div class="subpage-right">' + helpButton() + soundButton() + '</div>' +
        '</header>' +
        '<main class="loadout-wrap">' +
          '<div class="page-heading">' +
            '<p class="eyebrow">INSERTION PREP</p>' +
            '<h2>Build your operative</h2>' +
            '<p class="lead">Choose a class, an affinity, and a doctrine. Every operative starts at 15 HP, gets free Sword and Ball basic attacks, makes 2 moves a turn, blocks enemy attacks with a timed SPACE/tap, and uses SP for special moves. At 0 HP you can choose to self revive or bleed out. No Affinity adds 1% INTEL; Fire, Poison and Wind each add a Strategies move. Elite fights can also contain a squad of regular enemies and drop new move cards.</p>' +
          '</div>' +
          '<div class="loadout-grid">' +
            '<div class="loadout-main">' +
              '<section class="builder-step">' +
                '<div class="step-head"><span class="step-num">1</span><span class="step-title">Class</span><span class="step-desc">Sets your HP and class ability.</span></div>' +
                '<div class="option-grid class-grid">' + classCards + '</div>' +
              '</section>' +
              '<section class="builder-step">' +
                '<div class="step-head"><span class="step-num">2</span><span class="step-title">Affinity</span><span class="step-desc">No Affinity, Fire, Poison or Wind — permanent for the run.</span></div>' +
                '<div class="option-grid four">' + affinityCards + '</div>' +
              '</section>' +
              '<section class="builder-step">' +
                '<div class="step-head"><span class="step-num">3</span><span class="step-title">Doctrine</span><span class="step-desc">Choose a training aid, more HP, or a starting card.</span></div>' +
                '<div class="option-grid three">' + doctrineCards + '</div>' +
                starterCardCards +
              '</section>' +
            '</div>' +
            '<aside class="summary-panel panel" aria-label="Loadout summary">' +
              '<div class="summary-head">' +
                '<span class="summary-art" style="--cc:' + cls.color + '">' + R.sprites.classSVG(lo.classId) + '</span>' +
                '<div class="summary-ident"><div class="summary-class">' + esc(cls.name) + '</div><div class="summary-role">' + esc(cls.role) + '</div></div>' +
              '</div>' +
              '<div class="summary-block">' +
                '<span class="summary-label">Operative</span>' +
                '<div class="summary-statline">' +
                  '<span><b>' + maxHp + '</b>HP' + (doctrine.maxHp ? ' (incl. +' + doctrine.maxHp + ')' : '') + '</span>' +
                  (cls.defense ? '<span><b>' + cls.defense + '</b>DEF</span>' : '') +
                  '<span><b>2</b>moves / turn</span>' +
                  '<span><b>' + E.MAX_SP + '</b>max SP</span>' +
                '</div>' +
              '</div>' +
              '<div class="summary-block"><span class="summary-label">Class ability</span><div class="summary-value"><strong>' + esc(cls.passive.name) + '</strong> — ' + esc(cls.passive.desc) + '</div></div>' +
              '<div class="summary-block"><span class="summary-label">Affinity</span><div class="summary-value"><strong>' + esc(affinity.name) + '</strong> — ' + esc(affinity.bonus) + '</div></div>' +
              '<div class="summary-block"><span class="summary-label">Doctrine</span><div class="summary-value"><strong>' + esc(doctrine.name) + '</strong> — ' + esc(doctrine.bonus) +
                (lo.doctrineId === 'card_choice' && startingCard
                  ? '<div class="summary-starting">Starting card: <strong>' + esc(startingCard.name) + '</strong> — ' + esc(startingCard.desc) + '</div>'
                  : '') +
                '</div></div>' +
              '<div class="summary-block"><span class="summary-label">Action kit</span><div class="loadout-actions">' +
                kitActions.map(function (entry) {
                  const a = entry.action;
                  return '<span class="loadout-action-chip tone-' + entry.tone + '"><b>' + esc(entry.label) + '</b><em>' + esc(a.name) + ' · ' + (a.spCost ? a.spCost + ' SP' : 'FREE') + '</em></span>';
                }).join('') +
              '</div></div>' +
              '<div class="summary-actions">' +
                '<button type="button" class="btn btn-primary btn-lg btn-block" data-action="deploy">' + ico('play') + ' DEPLOY</button>' +
                '<div class="summary-note">INTEL BANK: <strong style="color:var(--amber)">' + formatIntel(state.meta.intel) + '</strong> — unlock Cipher and Wraith in the class list. Unlocks are permanent and saved locally.</div>' +
              '</div>' +
            '</aside>' +
          '</div>' +
        '</main>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* HUD                                                                */
  /* ------------------------------------------------------------------ */
  function hudHTML(run) {
    return (
      '<div class="run-hud">' +
        actionPanelHTML(run) +
        '<div class="run-center">' + actPillHTML(run) + runTickHTML(run) + '</div>' +
        runPurseHTML(run) +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Map                                                                */
  /* ------------------------------------------------------------------ */
  const MAP_STAGE_X = [0.145, 0.258, 0.371, 0.484, 0.597, 0.71, 0.823];
  const MAP_LANE_Y = [
    [0.17, 0.155, 0.18, 0.16, 0.17, 0.155, 0.17],
    [0.38, 0.395, 0.37, 0.4, 0.38, 0.39, 0.375],
    [0.615, 0.63, 0.61, 0.64, 0.62, 0.63, 0.615],
    [0.825, 0.84, 0.815, 0.84, 0.83, 0.84, 0.82]
  ];
  const MAP_START = { x: 0.048, y: 0.5 };
  const MAP_BOSS = { x: 0.945, y: 0.5 };
  const MAP_START_ART = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 10v44" fill="none" stroke="#4a2e1b" stroke-width="5" stroke-linecap="round"/><path d="M20 12h26l-7 10 7 10H20z" fill="#c84335" stroke="#4a2e1b" stroke-width="4" stroke-linejoin="round"/><path d="M27 21h7" stroke="#ffe6c0" stroke-width="3" stroke-linecap="round"/></svg>';
  const MAP_DECOR_SVG =
    '<svg class="map-decor" viewBox="0 0 1000 440" preserveAspectRatio="none" aria-hidden="true">' +
      '<g class="map-contours">' +
        '<path d="M18 96C128 44 242 108 350 76S602 112 744 68"/>' +
        '<path d="M26 338C152 292 268 352 396 316S640 342 794 298"/>' +
        '<path d="M60 252C166 214 222 260 310 236S438 252 520 228"/>' +
        '<path d="M690 344C748 318 820 340 884 318S934 330 980 314"/>' +
      '</g>' +
      '<g class="map-compass" transform="translate(925 74)">' +
        '<circle cx="0" cy="0" r="27"/><circle cx="0" cy="0" r="18"/>' +
        '<path d="M0-34V34M-34 0H34M0-34L7-7L34 0L7 7L0 34L-7 7L-34 0L-7-7Z"/>' +
        '<circle cx="0" cy="0" r="4" class="map-compass-core"/>' +
      '</g>' +
      '<path class="map-fold" d="M500 0V440"/>' +
      '<path class="map-ridge" d="M58 401l18-23 15 23M87 401l15-17 14 17M891 122l14-18 12 18"/>' +
    '</svg>';

  function mapBoardPoint(frac) {
    return { x: frac.x * 1000, y: frac.y * 440, left: frac.x * 100, top: frac.y * 100 };
  }

  function mapNodePoint(stage, lane) {
    return mapBoardPoint({ x: MAP_STAGE_X[stage], y: MAP_LANE_Y[lane][stage] });
  }

  function mapCurve(from, to) {
    const dx = to.x - from.x;
    return 'C ' + (from.x + dx * 0.45).toFixed(1) + ' ' + from.y.toFixed(1) + ' ' +
      (to.x - dx * 0.45).toFixed(1) + ' ' + to.y.toFixed(1) + ' ' + to.x.toFixed(1) + ' ' + to.y.toFixed(1);
  }

  function mapPathD(points) {
    if (!points || points.length < 2) return '';
    return 'M ' + points[0].x.toFixed(1) + ' ' + points[0].y.toFixed(1) + ' ' +
      points.slice(1).map(function (point, i) { return mapCurve(points[i], point); }).join(' ');
  }

  function renderMap(run) {
    const act = currentAct(run);
    const map = run.map;
    const pathMap = {};
    map.path.forEach(function (p) { pathMap[p.stage] = p; });
    const stageIndex = map.stageIndex;
    const lanes = R.mapLanes || [
      { id: 'danger', label: 'Red Route', risk: 'Danger' },
      { id: 'safe', label: 'Yellow Route', risk: 'Safest' }
    ];
    const startPoint = mapBoardPoint(MAP_START);
    const bossPoint = mapBoardPoint(MAP_BOSS);
    const lanePaths = lanes.map(function (lane, laneIndex) {
      const points = [startPoint];
      for (let s = 0; s < E.STAGES; s++) points.push(mapNodePoint(s, laneIndex));
      points.push(bossPoint);
      return mapPathD(points);
    });
    let crossPaths = '';
    for (let s = 0; s < E.STAGES - 1; s++) {
      for (let lane = 0; lane < lanes.length; lane++) {
        for (let nextLane = 0; nextLane < lanes.length; nextLane++) {
          if (lane === nextLane) continue;
          const kind = Math.abs(lane - nextLane) === 1 ? 'cross-adjacent' : 'cross-long';
          const from = mapNodePoint(s, lane);
          const to = mapNodePoint(s + 1, nextLane);
          crossPaths += '<path class="' + kind + '" d="M ' + from.x.toFixed(1) + ' ' + from.y.toFixed(1) + ' ' +
            mapCurve(from, to) + '"/>';
        }
      }
    }
    const trailPoints = [startPoint];
    map.path.forEach(function (p) {
      if (p.stage < E.STAGES) trailPoints.push(mapNodePoint(p.stage, p.index));
      else if (p.stage === E.STAGES) trailPoints.push(bossPoint);
    });
    const trailPath = trailPoints.length > 1 ? mapPathD(trailPoints) : '';

    let nodes = '';
    let sectorMarks = '';
    for (let s = 0; s < E.STAGES; s++) {
      const active = s === stageIndex;
      const done = s < stageIndex;
      sectorMarks += '<span class="map-sector-index" style="left:' + (MAP_STAGE_X[s] * 100).toFixed(2) + '%">' + pad2(s + 1) + '</span>';
      for (let k = 0; k < map.stages[s].length; k++) {
        const type = map.stages[s][k];
        const info = R.nodeInfo[type] || { label: type, code: '', desc: '', glyph: '' };
        const lane = lanes[k] || lanes[0];
        const entry = pathMap[s];
        const visited = !!entry && entry.index === k;
        const available = active && !visited;
        const skipped = done && !visited;
        const future = !done && !active;
        const point = mapNodePoint(s, k);
        const classes = ['map-node', 'lane-' + lane.id, 'type-' + type];
        if (available) classes.push('available');
        if (visited) classes.push('visited');
        if (skipped) classes.push('skipped');
        if (future) classes.push('future');
        nodes += (
          '<button type="button" class="' + classes.join(' ') + '" style="left:' + point.left.toFixed(2) + '%;top:' + point.top.toFixed(2) + '%"' +
            (available ? ' data-action="enterNode" data-idx="' + k + '"' : ' disabled') +
            ' title="' + esc((lane.label || '') + ' — ' + info.label + ' — ' + info.desc) + '"' +
            ' aria-label="' + esc(info.label + ' on the ' + (lane.label || '') + ' route') + '">' +
            '<span class="map-node-medal"><span class="node-icon">' + nodeIcon(type) + '</span></span>' +
            '<span class="map-node-label">' + esc(info.label) + '</span>' +
            '<span class="map-node-code">' + esc(info.code || '') + '</span>' +
          '</button>'
        );
      }
    }

    const bossEntry = pathMap[E.STAGES];
    const bossVisited = !!bossEntry;
    const bossAvailable = stageIndex === E.STAGES && !bossVisited;
    const bossFuture = stageIndex < E.STAGES;
    const bossClass = 'map-node map-boss-node type-boss' +
      (bossAvailable ? ' available' : '') +
      (bossVisited ? ' visited' : '') +
      (bossFuture ? ' future' : '');
    const bossInfo = R.nodeInfo.boss;
    nodes += (
      '<button type="button" class="' + bossClass + '" style="left:' + bossPoint.left.toFixed(2) + '%;top:' + bossPoint.top.toFixed(2) + '%"' +
        (bossAvailable ? ' data-action="enterNode" data-idx="0"' : ' disabled') +
        ' title="' + esc(bossInfo.label + ' — ' + bossInfo.desc) + '" aria-label="Act boss on every route">' +
        '<span class="map-node-medal"><span class="node-icon">' + nodeIcon('boss') + '</span></span>' +
        '<span class="map-node-label">' + esc(bossInfo.label) + '</span>' +
        '<span class="map-node-code">' + esc(bossInfo.code) + '</span>' +
      '</button>'
    );

    const legendTypes = ['combat', 'elite', 'rest', 'shop', 'event', 'boss'].map(function (type) {
      const info = R.nodeInfo[type];
      return '<span class="map-legend-item" title="' + esc(info.desc) + '"><span class="map-legend-icon">' + nodeIcon(type) + '</span><span>' + esc(info.label) + '</span></span>';
    }).join('');
    const laneLegend = lanes.map(function (lane, laneIndex) {
      const types = map.stages.map(function (stage) { return stage[laneIndex]; });
      const eliteCount = types.filter(function (type) { return type === 'elite'; }).length;
      const detail = (lane.risk || (laneIndex === 0 ? 'Danger' : 'Safest')) + ' · ' + eliteCount + (eliteCount === 1 ? ' elite' : ' elites');
      return (
        '<div class="map-route-key lane-' + lane.id + '" title="' + esc(lane.blurb || '') + '">' +
          '<span class="map-route-swatch"></span>' +
          '<span class="map-route-copy"><b>' + esc(lane.label) + '</b><small>' + esc(detail) + '</small></span>' +
        '</div>'
      );
    }).join('');

    const progress = Math.min(stageIndex, E.STAGES) / E.STAGES * 100;
    return (
      '<div class="map-head">' +
        '<div>' +
          '<p class="eyebrow">ROUTE SELECT</p>' +
          '<h2>' + (stageIndex >= E.STAGES ? 'Enter the boss chamber' : 'Choose your route') + '</h2>' +
          '<p class="map-blurb">' + esc(act.blurb) + '</p>' +
        '</div>' +
        '<div class="map-progress">' +
          '<div class="progress-meta"><span>' + (stageIndex >= E.STAGES ? 'BOSS AHEAD' : 'SECTOR ' + pad2(stageIndex + 1) + ' / ' + pad2(E.STAGES + 1)) + '</span><span>' + Math.round(progress) + '%</span></div>' +
          '<div class="progress-track"><span style="width:' + progress + '%"></span></div>' +
        '</div>' +
      '</div>' +
      '<div class="map-layout">' +
        '<div class="map-board-wrap">' +
          '<div class="map-board-scroll">' +
            '<div class="map-board">' +
              MAP_DECOR_SVG +
              '<svg class="map-routes" viewBox="0 0 1000 440" preserveAspectRatio="none" aria-hidden="true">' +
                lanePaths.map(function (d) { return '<path class="map-route-under" d="' + d + '"/>'; }).join('') +
                '<g class="map-cross-links">' + crossPaths + '</g>' +
                lanePaths.map(function (d, i) {
                  return '<path class="map-route lane-' + (lanes[i] ? lanes[i].id : 'danger') + '" d="' + d + '"/>';
                }).join('') +
                (trailPath ? '<path class="map-route-trail" d="' + trailPath + '"/>' : '') +
              '</svg>' +
              sectorMarks +
              '<span class="map-start" style="left:' + startPoint.left.toFixed(2) + '%;top:' + startPoint.top.toFixed(2) + '%" aria-label="Route start">' +
                '<span class="map-start-medal">' + MAP_START_ART + '</span>' +
                '<span class="map-start-label">START</span>' +
              '</span>' +
              nodes +
            '</div>' +
          '</div>' +
        '</div>' +
        '<aside class="map-legend-panel" aria-label="Map legend">' +
          '<div class="map-legend-title">LEGEND</div>' +
          '<div class="map-route-keys">' + laneLegend + '</div>' +
          '<div class="map-legend-list">' + legendTypes + '</div>' +
          '<p class="map-legend-note">All paths converge on the act boss.</p>' +
        '</aside>' +
      '</div>' +
      '<p class="map-footnote">Four lanes criss-cross the chart. The red route is the most dangerous, the yellow route is the safest, and you can switch lanes at any sector — every path ends at the boss.</p>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Combat                                                             */
  /* ------------------------------------------------------------------ */
  function enemyLabels(combat) {
    const counts = {};
    combat.enemies.forEach(function (e) { counts[e.name] = (counts[e.name] || 0) + 1; });
    const seen = {};
    const labels = {};
    combat.enemies.forEach(function (e) {
      if (counts[e.name] > 1) {
        seen[e.name] = (seen[e.name] || 0) + 1;
        labels[e.uid] = e.name + ' ' + String.fromCharCode(64 + seen[e.name]);
      } else {
        labels[e.uid] = e.name;
      }
    });
    return labels;
  }

  function intentChipsHTML(intent) {
    if (!intent) return '<span class="intent-none">—</span>';
    const chips = intent.parts.map(function (p) {
      if (p.kind === 'atk') {
        return '<span class="intent-chip atk">ATK ' + p.value + ((p.hits || 1) > 1 ? '×' + p.hits : '') + '</span>';
      }
      if (p.kind === 'blk') return '<span class="intent-chip blk">BLOCK ' + p.value + '</span>';
      if (p.kind === 'buff') return '<span class="intent-chip buff">' + esc((R.statusInfo[p.status] || { name: p.status }).name) + ' +' + p.value + '</span>';
      if (p.kind === 'debuff') return '<span class="intent-chip debuff">' + esc((R.statusInfo[p.status] || { name: p.status }).name) + ' ' + p.value + '</span>';
      if (p.kind === 'heal') return '<span class="intent-chip heal">HEAL ' + p.value + '</span>';
      return '';
    }).join(' ');
    return '<span class="intent-chip-row">' + chips + '</span>' +
      (intent.name ? '<span class="intent-name">' + esc(intent.name) + '</span>' : '');
  }

  function renderCombat(run) {
    const c = run.combat;
    const labels = enemyLabels(c);
    const selected = state.selectedAction && R.actions[state.selectedAction] ? R.actions[state.selectedAction] : null;
    const targetingEnemy = !!(selected && selected.target === 'enemy' && !state.busy && !state.animating);
    const targetingAny = !!(selected && selected.target === 'any' && !state.busy && !state.animating);
    const targeting = targetingEnemy || targetingAny;
    const playerTargetable = targetingAny && c.player.hp > 0;
    const eligibleUids = {};
    if (targeting) {
      E.eligibleTargets(run, state.selectedAction).forEach(function (e) { eligibleUids[e.uid] = true; });
    }

    const enemiesHTML = c.enemies.map(function (e) {
      return foeUnitHTML(run, e, labels, targeting && !!eligibleUids[e.uid]);
    }).join('');

    let hint;
    if (state.busy) hint = 'Hostile action in progress…';
    else if (state.animating) hint = state.actionHint || 'Action in progress…';
    else if (targetingEnemy && selected.closestOnly) hint = 'Select the closest enemy for <strong>' + esc(selected.name) + '</strong> — only the closest can be targeted. <span class="fineprint">Esc cancels.</span>';
    else if (targetingAny) hint = 'Select a target for <strong>' + esc(selected.name) + '</strong> — choose an enemy or yourself. <span class="fineprint">Esc cancels.</span>';
    else if (targeting) hint = 'Select a target for <strong>' + esc(selected.name) + '</strong> — choose an enemy. <span class="fineprint">Esc cancels.</span>';
    else if ((c.movesThisTurn || 0) >= E.MAX_MOVES) hint = 'Both moves used. <strong>Enemies act now.</strong>';
    else hint = 'Open a move menu from the top-left. Sword and Ball are free; special moves spend SP. You get <strong>2 moves</strong> before the enemies act. <span class="fineprint">E passes.</span>';

    return (
      '<div class="combat-stage">' +
        '<div class="stage-floor" aria-hidden="true"></div>' +
        '<div class="hero-unit' + (playerTargetable ? ' targetable' : '') + '" data-unit="player"' + (playerTargetable ? ' data-action="targetPlayer" role="button" tabindex="0" aria-label="Select yourself as the target"' : '') + '>' +
          (playerTargetable ? '<span class="hero-target-flag" aria-hidden="true">TARGET</span>' : '') +
          heroBadgesHTML(run) +
          '<div class="hero-art">' + R.sprites.classSVG(run.classId) + '</div>' +
        '</div>' +
        '<div class="foe-side" role="group" aria-label="Enemies">' + enemiesHTML + '</div>' +
      '</div>' +
      '<div class="combat-hint-area">' +
        '<div class="hand-hint">' + hint + '</div>' +
      '</div>' +
      '<button type="button" class="btn btn-primary end-turn end-turn-fab" data-action="endTurn"' + ((state.busy || state.animating) ? ' disabled' : '') + '>END TURN <kbd>E</kbd></button>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Rewards                                                            */
  /* ------------------------------------------------------------------ */
  function resetRewardPick(ref) {
    state.rewardPick = { ref: ref, gearId: null, gearSkipped: false };
  }

  function rewardCanClaim() {
    const rew = state.run && state.run.rewards;
    if (!rew) return false;
    return !rew.gears.length || state.rewardPick.gearId || state.rewardPick.gearSkipped;
  }

  function renderReward(run) {
    const rew = run.rewards;
    if (!rew) return '<p class="fineprint">No rewards on record.</p>';
    if (state.rewardPick.ref !== rew) resetRewardPick(rew);
    const pick = state.rewardPick;

    const titles = { combat: 'Skirmish cleared', elite: 'Elite neutralized', boss: 'Boss down' };
    const title = titles[rew.kind] || 'Room cleared';

    const gearGroup = rew.gears.length ? (
      '<section class="reward-group">' +
        '<div class="group-head"><h3>Gear reward</h3><button type="button" class="text-btn" data-action="rewardSkipGear">' + (pick.gearSkipped ? 'UNDO SKIP' : 'SKIP GEAR') + '</button></div>' +
        (pick.gearSkipped
          ? '<p class="skip-note">Gear reward skipped.</p>'
          : '<div class="gear-grid">' + rew.gears.map(function (gid) {
              const gear = R.gearById[gid];
              return gearHTML(gear, {
                action: 'rewardGear',
                attrs: 'data-id="' + gid + '"',
                selected: pick.gearId === gid,
                ariaLabel: 'Take ' + gear.name
              });
            }).join('') + '</div>') +
      '</section>'
    ) : '';

    const moveGroup = rew.moveId && R.actions[rew.moveId] ? (
      '<section class="reward-group move-drop">' +
        '<div class="group-head"><h3>Elite move card</h3></div>' +
        moveCardHTML(R.actions[rew.moveId]) +
        '<p class="fineprint">This move card is added to your move menus when you claim rewards.</p>' +
      '</section>'
    ) : '';

    const claimable = rewardCanClaim();
    const pickPhrase = rew.gears.length ? 'Choose one gear — or skip it — before claiming.' : '';
    return (
      '<section class="reward-head">' +
        '<p class="eyebrow">REWARD</p>' +
        '<h2>' + title + '</h2>' +
        '<div class="reward-gains">' +
          '<span class="gain-chip cred">+' + rew.credits + ' CRED</span>' +
          '<span class="gain-chip intel">+' + formatIntel(rew.intel) + ' INTEL</span>' +
          '<span class="gain-chip">' + rew.turns + ' TURN' + (rew.turns === 1 ? '' : 'S') + '</span>' +
        '</div>' +
      '</section>' +
      gearGroup +
      moveGroup +
      '<div class="reward-actions">' +
        '<button type="button" class="btn btn-primary btn-lg" data-action="claimRewards"' + (claimable ? '' : ' disabled') + '>CLAIM REWARDS</button>' +
        '<p class="fineprint">' + (claimable ? 'Rewards are added to your run immediately.' : pickPhrase) + '</p>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Shop                                                               */
  /* ------------------------------------------------------------------ */
  function renderShop(run, act) {
    const shop = run.shop;
    const discountNote = run.gear.indexOf('ledger') !== -1 ? ' Lucky Ledger is cutting prices by 20%.' : '';

    let gearHTMLPart = '<p class="fineprint">No gear in stock.</p>';
    if (shop.gear) {
      const gear = R.gearById[shop.gear.gearId];
      const gAffordable = run.credits >= shop.gear.price;
      const gDisabled = shop.gear.sold || !gAffordable;
      gearHTMLPart =
        '<div class="shop-gear-item">' +
          gearHTML(gear, { unavailable: shop.gear.sold, spent: gear.id === 'beacon' && run.gearState && run.gearState.beacon }) +
          '<button type="button" class="btn btn-primary btn-sm btn-block" data-action="shopBuyGear"' + (gDisabled ? ' disabled' : '') + ' title="' + (shop.gear.sold ? 'Sold' : (gAffordable ? 'Buy ' + gear.name : 'Not enough CRED')) + '">' +
            (shop.gear.sold ? 'SOLD' : 'BUY — ' + shop.gear.price + ' CRED') +
          '</button>' +
        '</div>';
    }

    const svc = shop.services;
    const healAmount = Math.max(1, Math.floor(run.maxHp * 0.3));
    const canHeal = !svc.heal.used && run.hp < run.maxHp && run.credits >= svc.heal.price;

    const servicesHTML =
      '<div class="shop-panel panel">' +
        '<h3>Field services</h3>' +
        '<div class="services">' +
          '<div class="service-row">' +
            '<div class="service-info"><span class="service-name">Patch Up</span><span class="service-desc">Restore ' + healAmount + ' HP. You are at ' + run.hp + ' / ' + run.maxHp + '.</span></div>' +
            '<button type="button" class="btn btn-ghost service-btn" data-action="shopHeal"' + (canHeal ? '' : ' disabled') + '>' + (svc.heal.used ? 'USED' : svc.heal.price + ' CRED') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    return (
      '<div class="page-head">' +
        '<div>' +
          '<p class="eyebrow">MARKET</p>' +
          '<h2>Black Market</h2>' +
          '<p class="page-blurb">Everything is negotiable. Nothing is refundable.' + discountNote + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="shop-grid">' +
        '<section class="shop-section">' +
          '<h3>Requisitions</h3>' +
          '<div class="shop-panel panel"><h3>Gear</h3>' + gearHTMLPart + '</div>' +
        '</section>' +
        '<aside class="shop-side">' + servicesHTML + '</aside>' +
      '</div>' +
      '<div class="screen-actions">' +
        '<button type="button" class="btn btn-ghost" data-action="leaveShop">' + ico('arrowRight', 'ico-sm') + ' LEAVE MARKET</button>' +
        '<span class="fineprint">Spend what you have. The next sector will not wait.</span>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Rest                                                               */
  /* ------------------------------------------------------------------ */
  function renderRest(run, act) {
    const healAmount = Math.max(1, Math.floor(run.maxHp * 0.3));
    const after = Math.min(run.maxHp, run.hp + healAmount);
    const canHeal = run.hp < run.maxHp;
    return (
      '<div class="page-head">' +
        '<div>' +
          '<p class="eyebrow">SAFE ROOM</p>' +
          '<h2>Safehouse</h2>' +
          '<p class="page-blurb">No hostile signatures. One quiet room, one choice, then back into the dark.</p>' +
        '</div>' +
        '<div class="wallet"><span class="hud-label">Operative HP</span><span class="wallet-val">' + run.hp + ' / ' + run.maxHp + '</span></div>' +
      '</div>' +
      '<div class="rest-grid">' +
        '<button type="button" class="choice-card" data-action="restHeal"' + (canHeal ? '' : ' disabled') + '>' +
          '<span class="choice-icon">' + ico('plus') + '</span>' +
          '<span class="choice-title">Patch Up</span>' +
          '<span class="choice-desc">Restore ' + healAmount + ' HP. You are at ' + run.hp + ' / ' + run.maxHp + '.</span>' +
          '<span class="choice-meta">' + (canHeal ? 'HEAL TO ' + after : 'HP IS FULL') + '</span>' +
        '</button>' +
        '<button type="button" class="choice-card" data-action="restSkip">' +
          '<span class="choice-icon">' + ico('arrowRight') + '</span>' +
          '<span class="choice-title">Move On</span>' +
          '<span class="choice-desc">Leave the safehouse untouched and keep moving.</span>' +
          '<span class="choice-meta">NO BENEFIT</span>' +
        '</button>' +
      '</div>' +
      '<p class="fineprint rest-note">A safehouse allows one action. Your run is saved automatically.</p>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                             */
  /* ------------------------------------------------------------------ */
  function renderEvent(run, act) {
    if (run.phase === 'eventResult' && run.eventResult) {
      const er = run.eventResult;
      return (
        '<section class="event-panel panel">' +
          '<p class="eyebrow">ANOMALY // RESOLUTION</p>' +
          '<h2>' + esc(er.title) + '</h2>' +
          '<p class="event-body">' + esc(er.text || '') + '</p>' +
          (er.lines && er.lines.length
            ? '<ul class="result-lines">' + er.lines.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('') + '</ul>'
            : '') +
          '<div class="event-result"><button type="button" class="btn btn-primary event-continue" data-action="eventContinue">CONTINUE</button></div>' +
        '</section>'
      );
    }
    const ev = R.events.find(function (e) { return run.event && e.id === run.event.id; });
    if (!ev) return '<p class="fineprint">The signal fades. Nothing happens.</p>';
    const choices = ev.choices.map(function (choice, i) {
      const locked = !!choice.requireCredits && run.credits < choice.requireCredits;
      return (
        '<button type="button" class="event-choice" data-action="eventChoice" data-idx="' + i + '"' + (locked ? ' disabled' : '') + '>' +
          '<span>' + esc(choice.label) + '</span>' +
          (choice.requireCredits ? '<span class="event-requirement">Requires ' + choice.requireCredits + ' CRED — you have ' + run.credits + '</span>' : '') +
        '</button>'
      );
    }).join('');
    return (
      '<section class="event-panel panel">' +
        '<p class="eyebrow">ANOMALY</p>' +
        '<h2>' + esc(ev.title) + '</h2>' +
        '<p class="event-body">' + esc(ev.body) + '</p>' +
        '<div class="event-choices">' + choices + '</div>' +
      '</section>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Act clear                                                          */
  /* ------------------------------------------------------------------ */
  function renderActClear(run) {
    const ac = run.actClear || { fromAct: run.act, healed: 0, intel: 0 };
    const from = R.acts[ac.fromAct];
    const next = R.acts[ac.fromAct + 1];
    if (!next) return '';
    return (
      '<section class="actclear-panel panel">' +
        '<p class="eyebrow">' + esc(from.tag) + ' COMPLETE</p>' +
        '<h2>Act cleared</h2>' +
        '<p class="lead">' + esc(from.name) + ' is behind you. ' + (ac.healed > 0 ? 'You patch your wounds before the next descent.' : 'You are already at full strength.') + '</p>' +
        '<div class="act-stats">' +
          '<div class="act-stat"><span class="hud-label">HP RESTORED</span><b>+' + ac.healed + '</b></div>' +
          '<div class="act-stat"><span class="hud-label">INTEL</span><b>+' + formatIntel(ac.intel) + '</b></div>' +
          '<div class="act-stat"><span class="hud-label">NEXT</span><b class="next-act">' + esc(next.tag) + '</b></div>' +
        '</div>' +
        '<p class="lead"><span class="next-act">' + esc(next.name) + '</span> — ' + esc(next.blurb) + '</p>' +
        '<div class="act-actions">' +
          '<button type="button" class="btn btn-primary btn-lg" data-action="actContinue">ENTER ' + esc(next.tag) + ' // ' + esc(next.name) + '</button>' +
          '<span class="fineprint">Enemies grow tougher in later acts.</span>' +
        '</div>' +
      '</section>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* End                                                                */
  /* ------------------------------------------------------------------ */
  function renderEnd() {
    const s = state.endSummary;
    if (!s) {
      return '<div class="screen"><div class="run-body"><p class="fineprint">No debrief available.</p></div></div>';
    }
    const cls = R.classes[s.classId];
    const affinity = R.affinities[s.affinityId] || R.affinities.none;
    const doctrine = R.doctrines[s.doctrineId];
    const title = s.victory ? 'Extraction complete' : (s.abandoned ? 'Run abandoned' : 'Operative down');
    const eyebrow = s.victory ? 'MISSION COMPLETE' : 'SIGNAL LOST';
    const lead = s.victory
      ? 'The last guardian is down. The spire goes quiet, and for the first time in a long time, the channel is clear.'
      : 'The spire keeps its secrets. What you learned, you keep.';
    const stats = [
      ['ACTS CLEARED', s.actsCleared + ' / 3'],
      ['ROOMS CLEARED', s.roomsCleared],
      ['HOSTILES DOWN', s.enemiesKilled],
      ['ACTIONS USED', s.actionsUsed],
      ['DAMAGE DEALT', s.damageDealt],
      ['DAMAGE TAKEN', s.damageTaken],
      ['INTEL EARNED', '+' + formatIntel(s.intel), true],
      ['TIME', U.formatTime(s.durationMs)]
    ].map(function (st) {
      return '<div class="summary-stat"><div class="summary-label">' + st[0] + '</div><div class="summary-value' + (st[2] ? ' amber' : '') + '">' + st[1] + '</div></div>';
    }).join('');
    const lockedAvailable = R.classIds.filter(function (id) {
      return state.meta.unlocked.indexOf(id) === -1 && state.meta.intel >= R.classes[id].unlockCost;
    });
    const unlockHint = lockedAvailable.length
      ? '<div class="unlock-hint">INTEL ready at base: <strong>' + lockedAvailable.map(function (id) { return esc(R.classes[id].name) + ' (' + R.classes[id].unlockCost + ')'; }).join(', ') + '</strong></div>'
      : '';
    return (
      '<div class="screen end-screen">' +
        '<header class="subpage-top">' +
          '<div class="subpage-left"><span class="brand-mark"><span class="brand-dot"></span> RECON // DEBRIEF</span></div>' +
          '<div class="subpage-right">' + helpButton() + soundButton() + '</div>' +
        '</header>' +
        '<div class="end-wrap">' +
          '<section class="end-panel panel">' +
            '<p class="eyebrow">' + eyebrow + '</p>' +
            '<h2>' + title + '</h2>' +
            '<p class="lead">' + lead + '</p>' +
            '<p class="fineprint" style="margin-top:12px">' + esc(cls.name) + ' · ' + esc(affinity.name) + ' · ' + esc(doctrine.name) + '</p>' +
            '<div class="end-summary">' + stats + '</div>' +
            unlockHint +
            '<div class="end-actions">' +
              '<button type="button" class="btn btn-primary btn-lg" data-action="endTitle">RETURN TO BASE</button>' +
              '<button type="button" class="btn btn-ghost btn-lg" data-action="endLoadout">RUN IT BACK</button>' +
            '</div>' +
          '</section>' +
        '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Modals                                                             */
  /* ------------------------------------------------------------------ */
  function modalWrap(title, body, size, options) {
    const closable = !options || options.closable !== false;
    return (
      '<div class="modal-backdrop">' +
        '<div class="modal panel ' + (size || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '" tabindex="-1">' +
          '<div class="modal-head"><h2>' + esc(title) + '</h2>' +
            (closable ? '<button type="button" class="icon-btn" data-action="closeModal" aria-label="Close">' + ico('close') + '</button>' : '') +
          '</div>' +
          '<div class="modal-body">' + body + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function gearModal() {
    const run = state.run;
    if (!run) return '';
    const gearCards = run.gear.length
      ? '<div class="gear-grid">' + run.gear.map(function (gid) {
          const gear = R.gearById[gid];
          const spent = gear.id === 'beacon' && run.gearState && run.gearState.beacon;
          return gearHTML(gear, { spent: spent });
        }).join('') + '</div>'
      : '<p class="fineprint">No gear acquired yet. Elite fights always offer a gear reward.</p>';
    return modalWrap('Gear',
      '<div class="modal-deck-label"><b>' + run.gear.length + '</b> passive item' + (run.gear.length === 1 ? '' : 's') + '</div>' +
      gearCards +
      '<p class="fineprint" style="margin-top:14px">Gear is passive and lasts the whole run.</p>',
      'modal-lg');
  }

  function movesModal() {
    const run = state.run;
    if (!run) return '';
    const moves = (run.moves || []).map(function (id) { return R.actions[id]; }).filter(Boolean);
    const body = moves.length
      ? '<div class="move-card-grid">' + moves.map(moveCardHTML).join('') + '</div>' +
        '<p class="fineprint" style="margin-top:14px">Move cards are permanent for this run. Elite fights drop new cards. Use them from their category menu.</p>'
      : '<p class="fineprint">No move cards acquired yet. Elite fights can drop move cards in addition to gear.</p>';
    return modalWrap('Move Cards',
      '<div class="modal-deck-label"><b>' + moves.length + '</b> move card' + (moves.length === 1 ? '' : 's') + '</div>' + body,
      'modal-lg');
  }

  function helpModal() {
    const rules = [
      ['Turns', 'You get 2 moves each turn. After your second move, the enemies act automatically. The End Turn button or E lets you pass the rest of the turn early.'],
      ['SP', 'Special points, max 3. SP carries over between turns and battles. Each battle starts with your saved SP, or with your gear starting SP if that is higher. You also gain 1 SP at the start of turns 3, 5, 7… Sword, Ball, Launcher, Sword Toss and Focus cost 0 SP; linebounce, Power Stab, Rocket Boots, Fireball, Infect, Extra Fire, Venom, Dodge and Defense Down cost 1 SP; Dynamite costs 2 SP.'],
      ['Move menus', 'Click Ball/Launcher, Sword, Other or Strategies in the top-left panel to open a menu containing only that category’s moves. Pick a move, then a target if needed. Move cards appear in their category menu. Affinity moves appear in Strategies; Extra Fire does not use a move.'],
      ['Targets', 'When more than one enemy is alive, targeted moves ask you to click a target first. With one enemy alive they start immediately. Sword, Power Stab and Infect can only target the closest living enemy. Sword Toss and Fireball can target any enemy, including one behind others. Extra Fire and Dodge can target any unit, including yourself — click the hero to target yourself. Linebounce, Venom, Focus and Defense Down need no target.'],
      ['Blocking', 'Every enemy attack has a 1-second block window. Press SPACE or click/tap anywhere during the window to block that enemy action’s attack damage. Debuffs from the move still apply. Training Wheel puts a red ! above you only while the window is open and you are not already invincible from Dodge 1; without Training Wheel, you must time the block from the attack animation. You start with 15 HP.'],
      ['Revive', 'Each run gives you one revive. When your HP reaches 0, combat pauses so you can choose SELF REVIVE, which returns you at 50% maximum HP and keeps the run going, or BLEED OUT, which ends the run. Emergency Beacon still triggers automatically first if you own it, leaving the run revive available afterward.'],
      ['Recovery', 'Winning any battle — skirmish, elite or boss — restores 1 HP automatically, up to your maximum, before rewards. Ration Pack adds 4 more HP to every victory.'],
      ['Routes', 'Each act has a parchment route map with four lanes and criss-cross intersections. The red lane carries three elites and no safehouses or shops; orange has two elites; green has one elite and more recovery; yellow has no elites and is the safest. Pick any lane each sector; every path converges on the act boss.'],
      ['Doctrines', 'Training Wheel reveals the block window with a red !. HP+ adds 10 max HP. Card Choice starts you with one of four cards: Sword Toss, Fireball, Focus or Infect. The other three starter cards remain in the elite drop pool, and Training Wheel or HP+ can find all four from elites.'],
      ['Affinities', 'Weapons are gone. Choose one affinity instead. No Affinity banks 1% more INTEL on every run. Fire adds Extra Fire, Poison adds Venom, and Wind adds Dodge to Strategies; affinity moves last the whole run.'],
      ['Ball', 'The first hit lands for 1 damage after a 1-second flight. Click during that flight to bounce it back, catch it and throw it again; the second hit also deals 1 damage. Wraith replaces Ball with the Launcher.'],
      ['Launcher', 'Wraith fires a rocket launcher at the chosen target for 2 damage. The closest enemy on each side of the target takes 1 splash damage. The rocket fires immediately after you pick the target and costs 0 SP.'],
      ['Sword', 'The operative walks in with the sword. Tap or click when the marker is in the green area to deal 3 damage; otherwise it deals 2. Only targets the closest enemy. Basic Sword costs 0 SP.'],
      ['Dynamite', 'Other is a stick of dynamite. Pick it up, aim, then spam left click or Space for 2 seconds. Each click or Space press adds 10% to the bar. Below 25% deals 1 base damage; 25–74% deals 2, 75–99% deals 3, and 100% deals 4. Dynamite pierces Defense and Block, so neither reduces its damage. Dynamite costs 2 SP.'],
      ['Linebounce', 'Move card. Bounce through every living enemy, hitting each one once for 2 damage in turn. A lone enemy takes only 2 damage. Costs 1 SP; no target choice.'],
      ['Power Stab', 'Move card. The green window is half the size of Sword’s. Tap in the green for 3 damage; otherwise deal 2. Only targets the closest enemy. Costs 1 SP.'],
      ['Rocket Boots', 'Move card. The operative wears both rocket boots, flies to the target, then kicks with them. Uses the same green window as Sword. Tap in the green for 1 damage and 2 turns of Burn; otherwise deal 0. Costs 1 SP.'],
      ['Sword Toss', 'Move card. Pick any enemy, then use the Sword timing. A perfect tap sends the sword in a bent line to the target for 2 damage; a miss sends it straight past for 0. Costs 0 SP.'],
      ['Infect', 'Move card. Closest enemy only; uses the Sword timing. A perfect tap deals 2 damage and 2 turns of Poison; a miss deals 1 and applies no Poison. Costs 1 SP.'],
      ['Fireball', 'Move card. Hurl a fireball at the targeted enemy, hitting and igniting only that target with 2 turns of Burn. It deals no direct damage. Costs 1 SP.'],
      ['Focus', 'Strategy move card. Trade the rest of your turn for 1 SP. Focus ends your turn immediately. Costs 0 SP.'],
      ['Extra Fire', 'Fire Affinity strategy. Costs 1 SP and targets any unit, including yourself or an enemy. Give it Extra Fire 1: its next attack inflicts Burn for 3 turns. One stack is spent when the attack triggers. Extra Fire does not use one of your two moves.'],
      ['Venom', 'Poison Affinity strategy. Costs 1 SP and uses one move. Inflict Poison for 2 turns on every enemy. Poison deals 1 damage at the start of its turn and ignores Defense and Block.'],
      ['Dodge', 'Wind Affinity strategy. Costs 1 SP and uses one move. Choose any unit. It gains Dodge 1 and is invincible to all damage until the end of the enemy phase. The player guards and dodges with a block animation.'],
      ['Strategies', 'The Strategies menu holds Cipher’s Defense Down, your affinity move (Extra Fire, Venom or Dodge), and any owned Strategy cards. Defense Down costs 1 SP and affects all enemies for 2 turns.'],
      ['Class abilities', 'Vanguard has 1 Defense: every incoming enemy hit deals 1 less damage. Ghost’s first hit in each fight deals +2 damage. Cipher uses Defense Down from Strategies. Wraith’s Ball is replaced by the free Launcher.'],
      ['Block points', 'Block points absorb incoming attack damage before HP. They are removed at the start of your turn. Dexterity adds to Block gained; Frail reduces it. Active blocking is a separate timed action and does not spend these points.'],
      ['Burn, Poison & Toxin', 'Burn deals 1 damage at the end of the afflicted unit’s turn, ignoring Block, for its remaining number of turns. Poison deals 1 damage at the start of its turn, ignoring Defense and Block, for its remaining number of turns. Their badges show damage per turn and remaining turns (for example, Burn 1/turn · 3t). Toxin deals its stacks at the start of the turn, ignoring Block.'],
      ['Enemy attacks', 'Enemies use three attack styles: instant rushes, stand-off rushes and jump slams, each with a 1-second block window. Some enemy attacks also inflict Weak, Vulnerable, Frail, Burn or Toxin.'],
      ['Elites & gear', 'Elite rooms contain either one lone elite or four regular enemies, never a mixed group. Elite and boss rooms guarantee a gear choice. Elite rooms also drop one random unowned move card your class can use; claim rewards to learn it. Gear and move cards last the whole run.'],
      ['Hostiles', 'The roster uses Block Tales Enemy Index enemies at 51 base HP or below. Every enemy has 50% more HP in combat and deals 30% less attack damage. Enemies over 20 base HP are bosses; the official bosses below that line fill the elite slots.'],
      ['Enemy Defense', 'Act II and Act III bosses have Defense 1: each incoming hit deals 1 less damage. Enemy Defense is shown as a DEF badge. It reduces normal attacks but not Burn, Poison, Toxin, Thorns or Dynamite, which pierces Defense and Block.'],
      ['Shops & CRED', 'CRED is earned from fights and spent at Black Markets on gear and healing.'],
      ['Safehouses', 'A safehouse lets you heal 30% of max HP or move on.'],
      ['Meta', 'INTEL earned during a run is banked when the run ends. Spend it at the loadout screen to unlock Cipher and Wraith. Unlocks persist locally.'],
      ['Bosses', 'Each act ends with one boss drawn from an act-specific pool. Every boss changes its pattern at low HP. Act II and Act III bosses have Defense 1. Act III bosses also summon one low-tier Act I enemy every fourth turn; newcomers act starting on the next enemy turn.']
    ];
    const statusRules = Object.keys(R.statusInfo).map(function (key) {
      const s = R.statusInfo[key];
      return '<div class="rule"><h4>' + esc(s.name) + '</h4><p>' + esc(s.desc) + '</p></div>';
    }).join('');
    return modalWrap('Field Manual',
      '<p>RECON is a turn-based roguelike action game. Pick a class, an affinity and a doctrine, then cross three acts, fight through each sector and defeat the act boss. Death ends the run; INTEL is kept.</p>' +
      '<h3>Rules of engagement</h3><div class="help-rules">' + rules.map(function (r) {
        return '<div class="rule"><h4>' + esc(r[0]) + '</h4><p>' + esc(r[1]) + '</p></div>';
      }).join('') + '</div>' +
      '<h3>Status effects</h3><div class="help-rules">' + statusRules + '</div>' +
      '<p class="help-note">Hover or tap statuses, intents and gear for details. RECON is a fan-made game inspired by RENPŌ’s class / affinity structure and the Block Tales Enemy Index; its action mechanics, original sprites, setting and code are its own.</p>',
      'modal-lg');
  }

  function actionMenuModal() {
    const run = state.run;
    const modal = state.modal;
    if (!run || !run.combat || !modal) return '';
    const cat = R.actionCategoriesFor(run.classId).find(function (c) { return c.id === modal.category; });
    if (!cat) return '';
    const actions = R.actionsInCategory(run, cat.id);
    const moves = actions.map(function (action) {
      const can = E.canUseAction(run, action.id);
      const cost = action.spCost ? action.spCost + ' SP' : 'FREE';
      const title = action.desc + (can.ok ? '' : ' ' + (can.error || 'Unavailable.'));
      const art = actionMenuArt(action, cat);
      return (
        '<button type="button" class="move-option tone-' + esc(action.tone || cat.tone) + (can.ok ? '' : ' is-unavailable') + '"' +
          ' data-action="pickMove" data-id="' + esc(action.id) + '"' + (can.ok ? '' : ' disabled') +
          ' title="' + esc(title) + '">' +
          '<span class="move-option-art">' + art + '</span>' +
          '<span class="move-option-info">' +
            '<span class="move-option-head"><b>' + esc(action.name) + '</b><em class="move-cost">' + esc(cost) + '</em>' +
              (action.moveCard ? '<span class="move-card-tag">MOVE CARD</span>' : '') +
              (action.affinity ? '<span class="move-card-tag">AFFINITY</span>' : '') + '</span>' +
            '<span class="move-option-desc">' + esc(action.desc) + '</span>' +
            (can.ok ? '' : '<span class="move-option-error">' + esc(can.error || 'Unavailable.') + '</span>') +
          '</span>' +
        '</button>'
      );
    }).join('');
    const body =
      '<p class="move-menu-lead">Only <strong>' + esc(cat.label) + '</strong> moves appear here. Choose a move to use.</p>' +
      (moves || '<p class="fineprint">No ' + esc(cat.label) + ' moves are available.</p>');
    return modalWrap(cat.label + ' Moves', body, 'modal-md');
  }

  function actionMenuArt(action, cat) {
    return ACTION_ART[action.id] || ACTION_ART[cat.actionId] || ACTION_ART[cat.id] || '';
  }

  function pauseModal() {
    const run = state.run;
    if (!run) return '';
    const logBtn = run.combat ? '<button type="button" class="btn btn-ghost" data-action="openLog">' + ico('pulse') + ' COMBAT LOG</button>' : '';
    return modalWrap('Operational Pause',
      '<div class="pause-actions">' +
        '<button type="button" class="btn btn-primary" data-action="closeModal">RESUME RUN</button>' +
        '<button type="button" class="btn btn-ghost" data-action="openGear">' + ico('gear') + ' VIEW GEAR (' + run.gear.length + ')</button>' +
        '<button type="button" class="btn btn-ghost" data-action="openMoves">' + ico('sword') + ' MOVE CARDS (' + ((run.moves && run.moves.length) || 0) + ')</button>' +
        logBtn +
        '<button type="button" class="btn btn-ghost" data-action="openHelp">' + ico('help') + ' FIELD MANUAL</button>' +
        '<button type="button" class="btn btn-ghost" data-action="gotoTitle">' + ico('exit') + ' SAVE & QUIT TO TITLE</button>' +
        '<button type="button" class="btn btn-danger" data-action="requestAbandon">ABANDON RUN</button>' +
      '</div>' +
      '<p class="fineprint" style="margin-top:14px">Progress saves automatically. Quitting to title keeps this run ready to continue.</p>',
      'modal-sm');
  }

  function logModal() {
    const run = state.run;
    const lines = run && run.combat ? run.combat.log : [];
    const body = lines.length
      ? '<div class="log-list">' + lines.map(function (line) { return '<div class="log-line">' + esc(line) + '</div>'; }).join('') + '</div>'
      : '<p class="log-empty">No transmissions yet.</p>';
    return modalWrap('Combat Log', body, 'modal-sm');
  }

  function confirmModal() {
    const modal = state.modal;
    if (!modal || modal.type !== 'confirm') return '';
    return modalWrap(modal.title || 'Confirm',
      '<p class="confirm-text">' + esc(modal.text || '') + '</p>' +
      '<div class="modal-actions">' +
        '<button type="button" class="btn btn-ghost" data-action="closeModal">CANCEL</button>' +
        '<button type="button" class="btn btn-danger" data-action="confirmModal">' + esc(modal.confirmLabel || 'CONFIRM') + '</button>' +
      '</div>',
      'modal-sm');
  }

  function reviveModal() {
    const run = state.run;
    if (!run || !run.combat) return '';
    const left = run.revivesLeft == null ? E.REVIVES_PER_RUN : Math.max(0, run.revivesLeft);
    const heal = Math.max(1, Math.ceil(run.maxHp * 0.5));
    return modalWrap('Bleeding Out',
      '<p class="confirm-text">You are bleeding out at 0 HP.</p>' +
      '<p><b>' + left + '</b> revive' + (left === 1 ? '' : 's') + ' remaining. Choose whether to get back up.</p>' +
      '<div class="modal-actions revive-actions">' +
        '<button type="button" class="btn btn-primary" data-action="reviveSelf">SELF REVIVE · ' + heal + ' HP</button>' +
        '<button type="button" class="btn btn-ghost" data-action="reviveBleed">BLEED OUT · END RUN</button>' +
      '</div>' +
      '<p class="fineprint">Self Revive spends your run revive and restores 50% of maximum HP. Bleed Out ends the run and banks the INTEL earned so far. Emergency Beacon still triggers automatically first if you own it.</p>',
      'modal-md', { closable: false });
  }

  function renderModal() {
    if (!state.modal) return '';
    switch (state.modal.type) {
      case 'gear': return state.run ? gearModal() : '';
      case 'moves': return state.run ? movesModal() : '';
      case 'actionMenu': return actionMenuModal();
      case 'help': return helpModal();
      case 'pause': return state.run ? pauseModal() : '';
      case 'log': return state.run ? logModal() : '';
      case 'confirm': return confirmModal();
      case 'revive': return state.run ? reviveModal() : '';
      default: return '';
    }
  }

  /* ------------------------------------------------------------------ */
  /* Run rendering                                                       */
  /* ------------------------------------------------------------------ */
  function renderRun() {
    const run = state.run;
    const act = currentAct(run);
    let inner = '';
    let phaseClass = '';
    switch (run.phase) {
      case 'map': phaseClass = 'map-screen'; inner = renderMap(run); break;
      case 'combat': phaseClass = 'combat-screen'; inner = renderCombat(run); break;
      case 'reward': phaseClass = 'reward-screen'; inner = renderReward(run); break;
      case 'shop': phaseClass = 'shop-screen'; inner = renderShop(run, act); break;
      case 'rest': phaseClass = 'rest-screen'; inner = renderRest(run, act); break;
      case 'event':
      case 'eventResult': phaseClass = 'event-screen'; inner = renderEvent(run, act); break;
      case 'actClear': phaseClass = 'actclear-screen'; inner = renderActClear(run); break;
      default: inner = '<p class="fineprint">The signal is unclear.</p>';
    }
    return (
      '<div class="screen run-screen phase-' + esc(run.phase) + '">' +
        hudHTML(run) +
        '<main class="run-body ' + phaseClass + '">' + inner + '</main>' +
        playerCardHTML(runCardConfig(run), { meta: runCardMeta(run) }) +
      '</div>'
    );
  }

  function syncCombatBackdrop() {
    const root = document.documentElement;
    if (!root) return;
    const active = state.screen === 'run' && state.run && state.run.phase === 'combat';
    if (document.body) document.body.classList.toggle('combat-phase', !!active);
    if (!active) {
      root.style.removeProperty('--combat-ground-top');
      return;
    }
    const floor = appEl ? appEl.querySelector('.stage-floor') : null;
    if (!floor) return;
    const top = Math.round(floor.getBoundingClientRect().top);
    root.style.setProperty('--combat-ground-top', Math.max(0, top) + 'px');
  }

  function render() {
    if (!appEl) return;
    if (state.screen === 'run' && state.run && (state.run.phase === 'victory' || state.run.phase === 'defeat')) {
      settleEndIfNeeded();
      saveState();
    }
    if (state.screen === 'end' && !state.endSummary) state.screen = 'title';
    if (state.screen === 'run' && !state.run) state.screen = 'title';

    let html = '';
    if (state.screen === 'title') html = renderTitle();
    else if (state.screen === 'loadout') html = renderLoadout();
    else if (state.screen === 'end') html = renderEnd();
    else if (state.screen === 'run') html = renderRun();
    appEl.innerHTML = html + renderModal();

    const viewKey = state.screen + ':' + (state.run ? state.run.phase + ':' + (state.run.map ? state.run.map.stageIndex : '-') : '-');
    if (lastViewKey !== viewKey) {
      lastViewKey = viewKey;
      try { global.scrollTo(0, 0); } catch (err) { /* ignore */ }
    }
    syncCombatBackdrop();
    const modal = appEl.querySelector('.modal');
    if (modal) {
      try { modal.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Feedback                                                           */
  /* ------------------------------------------------------------------ */
  function showToast(message, isError) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.toggle('error', !!isError);
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  function sfx(name) {
    if (!state.settings.sound) return;
    try {
      if (R.audio && typeof R.audio.play === 'function') R.audio.play(name);
    } catch (err) { /* sound is optional */ }
  }

  function captureSnapshot() {
    const run = state.run;
    if (!run || !run.combat) return null;
    const c = run.combat;
    return {
      player: { hp: c.player.hp, block: c.player.block },
      enemies: c.enemies.map(function (e) { return { uid: e.uid, hp: e.hp, block: e.block, alive: e.alive }; })
    };
  }

  function floatAt(el, text, cls) {
    if (!el) return;
    const layer = document.getElementById('float-layer');
    if (!layer) return;
    const r = el.getBoundingClientRect();
    const node = document.createElement('span');
    node.className = 'float-number ' + cls;
    node.textContent = text;
    node.style.left = (r.left + r.width / 2) + 'px';
    node.style.top = (r.top + Math.min(r.height * 0.35, 42)) + 'px';
    layer.appendChild(node);
    setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 1000);
  }

  function spawnFloaters(before) {
    const run = state.run;
    if (!before || !run || run.phase !== 'combat' || !run.combat) return;
    const c = run.combat;
    const playerBefore = before.player.hp;
    if (c.player.hp !== playerBefore) {
      const diff = c.player.hp - playerBefore;
      const hero = document.querySelector('.hero-unit');
      const panel = document.getElementById('player-panel');
      const target = hero
        ? (hero.querySelector('.hero-art') || hero)
        : (panel ? (panel.querySelector('.pc-bar') || panel) : null);
      floatAt(target, (diff > 0 ? '+' : '') + diff, diff < 0 ? 'dmg' : 'heal');
    }
    before.enemies.forEach(function (b) {
      const e = c.enemies.find(function (x) { return x.uid === b.uid; });
      if (!e) return;
      if (e.hp !== b.hp) {
        const diff = e.hp - b.hp;
        const unit = document.querySelector('[data-unit="' + e.uid + '"]');
        const anchor = unit ? (unit.querySelector('.foe-art') || unit.querySelector('.foe-hp') || unit) : null;
        floatAt(anchor, (diff > 0 ? '+' : '') + diff, diff < 0 ? 'dmg' : 'heal');
      }
    });
  }

  function shakeCombat() {
    const el = appEl ? appEl.querySelector('.combat-screen') : null;
    if (!el) return;
    el.classList.remove('shake');
    /* Force a reflow so repeat shakes restart the animation. */
    void el.offsetWidth;
    el.classList.add('shake');
    setTimeout(function () { el.classList.remove('shake'); }, 320);
  }

  /* ------------------------------------------------------------------ */
  /* Attack movement and impact feedback                                */
  /* ------------------------------------------------------------------ */
  function prefersReducedMotion() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function waitMs(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function runAsyncSafe(promise) {
    if (!promise || typeof promise.catch !== 'function') return;
    promise.catch(function (err) {
      console.error(err);
      state.busy = false;
      state.animating = false;
      showToast('Unexpected error. Check the console for details.', true);
      sfx('error');
      render();
    });
  }

  function foeElement(uid) {
    if (!appEl) return null;
    const nodes = appEl.querySelectorAll('.foe[data-unit]');
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].getAttribute('data-unit') === uid) return nodes[i];
    }
    return null;
  }

  function heroArtElement() {
    if (!appEl) return null;
    const unit = appEl.querySelector('.hero-unit');
    return unit ? unit.querySelector('.hero-art') : null;
  }

  function attackActorDom(kind, uid) {
    if (kind === 'player') {
      const unit = appEl ? appEl.querySelector('.hero-unit') : null;
      return { unit: unit, side: null, art: unit ? unit.querySelector('.hero-art') : null };
    }
    const unit = foeElement(uid);
    return { unit: unit, side: unit ? unit.closest('.foe-side') : null, art: unit ? unit.querySelector('.foe-art') : null };
  }

  function spriteContentBox(art) {
    if (!art) return null;
    const svg = art.querySelector ? art.querySelector('svg') : null;
    if (!svg) {
      const rect = art.getBoundingClientRect();
      return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, center: (rect.left + rect.right) / 2 };
    }
    const rect = svg.getBoundingClientRect();
    const vb = svg.viewBox && svg.viewBox.baseVal;
    let box = null;
    if (vb && vb.width && vb.height && typeof svg.getBBox === 'function') {
      try {
        const bounds = svg.getBBox();
        if (bounds.width > 0 && bounds.height > 0) {
          const scale = Math.min(rect.width / vb.width, rect.height / vb.height);
          const offX = rect.left + (rect.width - vb.width * scale) / 2;
          const offY = rect.top + (rect.height - vb.height * scale);
          box = {
            left: offX + (bounds.x - vb.x) * scale,
            right: offX + (bounds.x + bounds.width - vb.x) * scale,
            top: offY + (bounds.y - vb.y) * scale,
            bottom: offY + (bounds.y + bounds.height - vb.y) * scale
          };
        }
      } catch (err) { /* fall back to the viewbox rect */ }
    }
    if (!box) box = { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
    box.center = (box.left + box.right) / 2;
    return box;
  }

  function beginLunge(kind, attackerUid, targetEls) {
    const result = { kind: kind, actor: null, targetEl: null, moved: false, done: false };
    if (!appEl) return result;
    const actor = attackActorDom(kind, attackerUid);
    result.actor = actor;
    if (!actor.art) return result;
    const targets = (targetEls || []).map(function (el) {
      return { el: el, box: spriteContentBox(el) };
    }).filter(function (entry) { return !!entry.box; });
    if (!targets.length) return result;
    targets.sort(function (a, b) { return a.box.left - b.box.left; });
    const target = targets[0];
    result.targetEl = target.el;
    const targetBox = target.box;
    const actorBox = spriteContentBox(actor.art);
    if (!actorBox) return result;

    const screenWidth = global.innerWidth || 1000;
    const gap = Math.max(8, Math.min(18, screenWidth * 0.012));
    const targetOnLeft = targetBox.center < actorBox.center;
    const dx = targetOnLeft
      ? (targetBox.right + gap) - actorBox.left
      : (targetBox.left - gap) - actorBox.right;
    if (!dx || Math.abs(dx) < 1) return result;

    if (actor.unit) actor.unit.classList.add('is-attacking');
    if (actor.side) actor.side.classList.add('is-attacking');
    actor.art.classList.add('lunging');
    actor.art.classList.add('walking');
    actor.art.style.setProperty('--attack-ms', ATTACK_LUNGE_MS + 'ms');
    actor.art.style.setProperty('--walk-ms', ATTACK_LUNGE_MS + 'ms');
    void actor.art.offsetWidth;
    actor.art.style.transition = 'transform ' + ATTACK_LUNGE_MS + 'ms cubic-bezier(0.2, 0.75, 0.3, 1)';
    actor.art.style.transform = 'translate(' + dx.toFixed(2) + 'px, 0px)';
    result.moved = true;
    return result;
  }

  function stopWalking(lunge) {
    if (lunge && lunge.actor && lunge.actor.art) lunge.actor.art.classList.remove('walking');
  }

  async function finishLunge(lunge) {
    if (!lunge || !lunge.moved || lunge.done) return;
    lunge.done = true;
    const actor = lunge.actor;
    if (actor && actor.art) {
      actor.art.classList.add('walking');
      actor.art.style.setProperty('--attack-ms', ATTACK_RETURN_MS + 'ms');
      actor.art.style.setProperty('--walk-ms', ATTACK_RETURN_MS + 'ms');
      actor.art.style.transition = 'transform ' + ATTACK_RETURN_MS + 'ms ease-in';
      actor.art.style.transform = 'translate(0px, 0px)';
    }
    await waitMs(ATTACK_RETURN_MS);
    if (actor && actor.art) {
      actor.art.style.transition = '';
      actor.art.style.transform = '';
      actor.art.style.removeProperty('--attack-ms');
      actor.art.style.removeProperty('--walk-ms');
      actor.art.classList.remove('walking');
      actor.art.classList.remove('lunging');
    }
    if (actor && actor.unit) actor.unit.classList.remove('is-attacking');
    if (actor && actor.side) actor.side.classList.remove('is-attacking');
  }

  function patchBlockBadge(root, value) {
    if (!root) return;
    const badge = root.querySelector('.block-badge');
    if (!badge) return;
    if (value > 0) badge.innerHTML = ico('shield') + ' ' + value;
    else badge.remove();
  }

  function patchEnemyHp(uid, hp, maxHp) {
    const unit = foeElement(uid);
    if (!unit) return;
    const bar = unit.querySelector('.foe-hp .hp-bar');
    if (!bar) return;
    const fill = bar.querySelector('.hp-fill');
    if (fill) fill.style.width = hpPct(hp, maxHp) + '%';
    const num = bar.querySelector('.hp-num');
    if (num) num.textContent = hp + ' / ' + maxHp;
    bar.setAttribute('aria-label', 'HP ' + hp + ' / ' + maxHp);
  }

  function patchPlayerHp(hp, maxHp) {
    const bar = appEl ? appEl.querySelector('#player-panel .pc-bar') : null;
    if (!bar) return;
    const fill = bar.querySelector('.pc-bar-fill');
    if (fill) fill.style.width = hpPct(hp, maxHp) + '%';
    const num = bar.querySelector('b');
    if (num) num.textContent = hp + ' / ' + maxHp;
    bar.classList.toggle('low', hpPct(hp, maxHp) <= 35);
    bar.setAttribute('aria-label', 'HP ' + hp + ' of ' + maxHp);
  }

  function pulseHit(el) {
    if (!el || prefersReducedMotion()) return;
    el.classList.remove('hit');
    void el.offsetWidth;
    el.classList.add('hit');
    setTimeout(function () { el.classList.remove('hit'); }, 240);
  }

  function attackEventAnchor(ev) {
    if (ev.targetKind === 'player') {
      return heroArtElement() || (appEl ? appEl.querySelector('#player-panel .pc-bar') : null);
    }
    const dom = attackActorDom('enemy', ev.targetUid);
    if (dom.art) return dom.art;
    return dom.unit ? (dom.unit.querySelector('.foe-hp') || dom.unit) : null;
  }

  function patchReviveBadge() {
    const badge = appEl ? appEl.querySelector('.pc-revive-badge') : null;
    const stored = state.run ? state.run.revivesLeft : null;
    const left = stored == null ? (E.REVIVES_PER_RUN || 1) : stored;
    if (!badge) return;
    badge.classList.toggle('spent', left <= 0);
    badge.innerHTML = 'REVIVE <b>' + left + '</b>';
    badge.setAttribute('aria-label', left + ' of ' + (E.REVIVES_PER_RUN || 1) + ' revives left');
  }

  function showAttackEvent(ev) {
    const anchor = attackEventAnchor(ev);
    if (anchor) {
      if (ev.revived) floatAt(anchor, 'REVIVE', 'revive');
      else if (ev.dodged) floatAt(anchor, 'DODGED', 'dodge');
      else if (ev.hpLoss > 0) floatAt(anchor, '-' + ev.hpLoss, 'dmg');
      else if (ev.blocked > 0) floatAt(anchor, '-' + ev.blocked, 'block');
    }
    if (ev.targetKind === 'player') {
      patchPlayerHp(ev.hpAfter, ev.maxHp);
      patchBlockBadge(appEl ? appEl.querySelector('.hero-badges') : null, ev.blockAfter);
      patchReviveBadge();
      if (ev.dodged) playHeroDodge();
    } else {
      patchEnemyHp(ev.targetUid, ev.hpAfter, ev.maxHp);
      const unit = foeElement(ev.targetUid);
      patchBlockBadge(unit ? unit.querySelector('.foe-status') : null, ev.blockAfter);
    }
    if (anchor && !ev.dodged) pulseHit(anchor);
  }

  async function showAttackEvents(events) {
    if (!events || !events.length) return;
    let hitPlayer = false;
    for (let i = 0; i < events.length; i++) {
      showAttackEvent(events[i]);
      if (events[i].targetKind === 'player' && events[i].hpLoss > 0) hitPlayer = true;
      if (i < events.length - 1) await waitMs(ATTACK_HIT_GAP_MS);
    }
    if (hitPlayer) shakeCombat();
  }

  function groupAttackEvents(events) {
    const groups = [];
    const byId = {};
    (events || []).forEach(function (ev) {
      const id = ev.groupId == null ? 'x' : String(ev.groupId);
      let group = byId[id];
      if (!group) {
        group = { id: id, attackerKind: ev.attackerKind, attackerUid: ev.attackerUid || null, events: [] };
        byId[id] = group;
        groups.push(group);
      }
      group.events.push(ev);
    });
    return groups;
  }

  function adjustSnapshotForAttackFx(before, events) {
    if (!before || !events || !events.length) return before;
    const adjusted = {
      player: { hp: before.player.hp, block: before.player.block },
      enemies: before.enemies.map(function (e) {
        return { uid: e.uid, hp: e.hp, block: e.block, alive: e.alive };
      })
    };
    events.forEach(function (ev) {
      if (ev.targetKind === 'player') {
        adjusted.player.hp = ev.hpAfter != null ? ev.hpAfter : adjusted.player.hp - ev.hpLoss;
      } else {
        const enemy = adjusted.enemies.find(function (e) { return e.uid === ev.targetUid; });
        if (enemy) enemy.hp = ev.hpAfter != null ? ev.hpAfter : enemy.hp - ev.hpLoss;
      }
    });
    return adjusted;
  }

  async function animateEnemyTurnFx(events) {
    const groups = groupAttackEvents(events).filter(function (group) {
      return group.attackerKind === 'enemy' && group.events.length;
    });
    for (let i = 0; i < groups.length; i++) {
      const group = groups[i];
      const heroArt = heroArtElement();
      const lunge = beginLunge('enemy', group.attackerUid, heroArt ? [heroArt] : []);
      sfx('enemy');
      try {
        await waitMs(ATTACK_LUNGE_MS);
        stopWalking(lunge);
        await waitMs(ATTACK_WINDUP_MS);
        await showAttackEvents(group.events);
        await waitMs(ATTACK_IMPACT_HOLD_MS);
      } finally {
        await finishLunge(lunge);
      }
      await waitMs(ATTACK_GROUP_GAP_MS);
    }
  }

  function playerIsInvincible() {
    const run = state.run;
    const c = run && run.combat;
    const p = c && c.player;
    return !!(p && p.statuses && p.statuses.dodge > 0);
  }

  function blockIndicatorEnabled() {
    const run = state.run;
    const doctrine = run && R.doctrines ? R.doctrines[run.doctrineId] : null;
    /* Dodge 1 already makes the operative invincible. Do not prompt for a
     * timed dodge/block when there is no incoming damage to avoid. */
    if (playerIsInvincible()) return false;
    return !!(doctrine && doctrine.blockIndicator);
  }

  function showBlockGuard() {
    const heroArt = heroArtElement();
    if (!heroArt) return;
    const layer = actionLayer();
    const box = actionDomBox(heroArt);
    if (!box) return;
    const ring = document.createElement('span');
    ring.className = 'fx-block-guard';
    ring.style.left = box.cx + 'px';
    ring.style.top = (box.top + box.height * 0.5) + 'px';
    layer.appendChild(ring);
    setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 460);
  }

  let lastHeroDodgeAt = 0;

  function playHeroDodge() {
    const heroArt = heroArtElement();
    if (!heroArt) return;
    const now = Date.now();
    if (now - lastHeroDodgeAt < 320) return;
    lastHeroDodgeAt = now;
    setHeroAction('action-dodge', 640);
    sfx('block');
  }

  function showBlockAlert() {
    const heroArt = heroArtElement();
    if (!heroArt) return null;
    const layer = actionLayer();
    const box = actionDomBox(heroArt);
    if (!box) return null;
    const alert = document.createElement('span');
    alert.className = 'fx-block-alert';
    alert.textContent = '!';
    alert.title = 'Block now! Press SPACE or click/tap anywhere.';
    alert.setAttribute('aria-hidden', 'true');
    alert.style.left = box.cx + 'px';
    alert.style.top = Math.max(34, box.top - 34) + 'px';
    layer.appendChild(alert);
    return alert;
  }

  function waitForBlockWindow(windowMs, uid) {
    return new Promise(function (resolve) {
      let alert = blockIndicatorEnabled() ? showBlockAlert() : null;
      let done = false;
      let blocked = false;
      const ref = {
        uid: uid,
        startedAt: typeof performance !== 'undefined' ? performance.now() : Date.now(),
        duration: windowMs,
        blocked: false,
        indicator: !!alert
      };
      state.blockWindow = ref;

      function removeAlert() {
        if (alert && alert.parentNode) alert.parentNode.removeChild(alert);
        alert = null;
      }
      function finish() {
        if (done) return;
        done = true;
        clearTimeout(timer);
        global.removeEventListener('keydown', onKey, true);
        document.removeEventListener('keydown', onKey, true);
        document.removeEventListener('pointerdown', onPointer, true);
        document.removeEventListener('mousedown', onMouseDown, true);
        document.removeEventListener('touchstart', onTouchStart, true);
        document.removeEventListener('click', onClick, true);
        removeAlert();
        if (state.blockWindow === ref) state.blockWindow = null;
        resolve(blocked);
      }
      function attempt(ev) {
        if (done || blocked) return;
        blocked = true;
        ref.blocked = true;
        if (ev) {
          if (typeof ev.preventDefault === 'function') ev.preventDefault();
          if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
        }
        removeAlert();
        showBlockGuard();
        updateActionHint('Blocked!');
        sfx('block');
        finish();
      }
      function isPrimaryPress(ev) {
        return ev.button == null || ev.button === 0;
      }
      function onKey(ev) {
        if (ev.code === 'Space' || ev.key === ' ' || ev.key === 'Spacebar') attempt(ev);
      }
      function onPointer(ev) {
        if (isPrimaryPress(ev)) attempt(ev);
      }
      function onMouseDown(ev) {
        if (isPrimaryPress(ev)) attempt(ev);
      }
      function onTouchStart(ev) {
        attempt(ev);
      }
      function onClick(ev) {
        attempt(ev);
      }

      /* The window is short, so any primary click/tap anywhere counts and a
       * held Space key is accepted through key repeat. */
      global.addEventListener('keydown', onKey, true);
      document.addEventListener('keydown', onKey, true);
      document.addEventListener('pointerdown', onPointer, true);
      document.addEventListener('mousedown', onMouseDown, true);
      document.addEventListener('touchstart', onTouchStart, { capture: true, passive: false });
      document.addEventListener('click', onClick, true);
      const timer = setTimeout(finish, Math.max(1, windowMs));
    });
  }

  function enemyAttackGeometry(uid) {
    const actor = attackActorDom('enemy', uid);
    const heroArt = heroArtElement();
    if (!actor || !actor.art || !heroArt) return null;
    const targetBox = spriteContentBox(heroArt);
    const actorBox = spriteContentBox(actor.art);
    if (!targetBox || !actorBox) return null;
    const targetOnLeft = targetBox.center < actorBox.center;
    const gap = Math.max(8, Math.min(18, (global.innerWidth || 1000) * 0.012));
    const fullDx = targetOnLeft
      ? (targetBox.right + gap) - actorBox.left
      : (targetBox.left - gap) - actorBox.right;
    if (!fullDx || Math.abs(fullDx) < 1) return null;
    return {
      actor: actor,
      art: actor.art,
      heroArt: heroArt,
      fullDx: fullDx,
      standoffDx: fullDx * 0.58
    };
  }

  async function beginEnemyAttackMotion(uid, preview) {
    const runAtStart = state.run;
    const styleId = preview.attackStyle || 'rush';
    const windowMs = Math.max(1, preview.blockMs || (R.attackStyles && R.attackStyles[styleId] && R.attackStyles[styleId].blockMs) || 1000);
    const geometry = enemyAttackGeometry(uid);
    if (!geometry) {
      const blocked = await waitForBlockWindow(windowMs, uid);
      return { blocked: blocked, motion: null };
    }

    const actor = geometry.actor;
    const art = geometry.art;
    if (actor.unit) actor.unit.classList.add('is-attacking');
    if (actor.side) actor.side.classList.add('is-attacking');
    art.classList.add('lunging');
    updateActionHint(playerIsInvincible()
      ? 'Dodge 1 is active — this attack will be dodged automatically.'
      : 'Incoming attack — press SPACE or click/tap anywhere to block!');
    sfx('enemy');

    if (styleId !== 'instant') {
      art.classList.add('walking');
      art.style.setProperty('--walk-ms', ENEMY_PRE_APPROACH_MS + 'ms');
      art.style.transition = 'transform ' + ENEMY_PRE_APPROACH_MS + 'ms cubic-bezier(0.2, 0.75, 0.3, 1)';
      void art.offsetWidth;
      art.style.transform = 'translate(' + geometry.standoffDx.toFixed(2) + 'px, 0px)';
      await waitMs(ENEMY_PRE_APPROACH_MS);
      art.classList.remove('walking');
      art.style.setProperty('--walk-ms', '');
      art.style.transition = 'none';
      await waitMs(70);
    }

    if (state.run !== runAtStart) {
      /* The run changed while approaching; drop the animation cleanly. */
      art.style.transition = '';
      art.style.transform = '';
      art.classList.remove('lunging', 'walking');
      if (actor.unit) actor.unit.classList.remove('is-attacking');
      if (actor.side) actor.side.classList.remove('is-attacking');
      return { blocked: false, motion: null };
    }

    const blockPromise = waitForBlockWindow(windowMs, uid);
    const startDx = styleId === 'instant' ? 0 : geometry.standoffDx;
    let frames;
    let easing;
    if (styleId === 'slam') {
      frames = [
        { transform: 'translate(' + startDx.toFixed(2) + 'px, 0px)' },
        { transform: 'translate(' + ((geometry.standoffDx + geometry.fullDx) / 2).toFixed(2) + 'px, -90px)', offset: 0.52 },
        { transform: 'translate(' + geometry.fullDx.toFixed(2) + 'px, 0px)' }
      ];
      easing = 'ease-in-out';
    } else {
      frames = [
        { transform: 'translate(' + startDx.toFixed(2) + 'px, 0px)' },
        { transform: 'translate(' + geometry.fullDx.toFixed(2) + 'px, 0px)' }
      ];
      easing = styleId === 'instant' ? 'ease-in' : 'cubic-bezier(0.35, 0.05, 0.75, 0.55)';
    }
    const motionAnim = art.animate(frames, { duration: windowMs, easing: easing, fill: 'forwards' });
    const results = await Promise.all([blockPromise, motionAnim.finished.catch(function () {})]);
    const blocked = !!results[0];
    art.style.transition = '';
    art.style.transform = 'translate(' + geometry.fullDx.toFixed(2) + 'px, 0px)';
    motionAnim.cancel();
    return {
      blocked: blocked,
      motion: { geometry: geometry, styleId: styleId, windowMs: windowMs }
    };
  }

  async function finishEnemyAttackMotion(motion) {
    if (!motion || !motion.geometry) return;
    const geometry = motion.geometry;
    const actor = geometry.actor;
    const art = geometry.art;
    if (art && art.isConnected) {
      art.style.transition = 'transform ' + ATTACK_RETURN_MS + 'ms ease-in';
      void art.offsetWidth;
      art.style.transform = 'translate(0px, 0px)';
      await waitMs(ATTACK_RETURN_MS);
      art.style.transition = '';
      art.style.transform = '';
      art.style.removeProperty('--walk-ms');
      art.classList.remove('lunging', 'walking');
    }
    if (actor && actor.unit) actor.unit.classList.remove('is-attacking');
    if (actor && actor.side) actor.side.classList.remove('is-attacking');
  }

  /* ------------------------------------------------------------------ */
  /* Action commands                                                    */
  /* ------------------------------------------------------------------ */
  const BALL_FLIGHT_MS = 1000;
  const BALL_RETURN_MS = 240;
  const BALL_RETHROW_MS = 430;
  const LINEBOUNCE_HOP_MS = 300;
  const SWORD_SWEEP_MS = 1600;
  const SWORD_GREEN_START = 0.62;
  const SWORD_GREEN_END = 0.84;
  const DYNAMITE_TIME_MS = 2000;
  const LAUNCHER_AIM_MS = 420;
  const LAUNCHER_FLIGHT_MS = 520;
  const HERO_ACTION_CLASSES = ['action-throw', 'action-catch', 'action-aim', 'action-sword-ready', 'action-strike', 'action-launcher-aim', 'action-launcher-fire', 'action-scan', 'action-dodge'];
  const ACTION_SWORD_SVG = '<svg viewBox="0 0 64 160" aria-hidden="true"><polygon points="32,5 47,34 47,103 17,103 17,34" fill="#eef8ff" stroke="#2d2431" stroke-width="5" stroke-linejoin="miter"/><rect x="25" y="23" width="9" height="76" fill="#ffffff"/><rect x="37" y="42" width="7" height="34" fill="#c6e2f5"/><rect x="7" y="101" width="50" height="15" rx="4" fill="#ffc53d" stroke="#2d2431" stroke-width="5"/><rect x="25" y="116" width="14" height="34" rx="4" fill="#7a4a32" stroke="#2d2431" stroke-width="5"/></svg>';
  const ACTION_BOOT_PROP_SVG = '<svg viewBox="0 0 96 96" aria-hidden="true"><path d="M25 14h18v25h14l16 15v15H25z" fill="#7a4a32" stroke="#2d2431" stroke-width="5" stroke-linejoin="round"/><path d="M29 24h10v17H29z" fill="#c98a4b"/><path d="M25 70c-8 7-8 16-16 22 11 2 18-4 22-13M47 70c8 6 6 16 15 23 3-9-2-17-8-23" fill="#ffd24a" stroke="#2d2431" stroke-width="3.5" stroke-linejoin="round"/><path d="M56 58h10v3H56z" fill="#c9d5e0" stroke="#2d2431" stroke-width="2"/></svg>';
  const ACTION_DYNAMITE_SVG = '<svg viewBox="0 0 96 96" aria-hidden="true"><rect x="27" y="35" width="30" height="54" rx="6" transform="rotate(24 42 62)" fill="#d83b3f" stroke="#2d2431" stroke-width="5"/><rect x="30" y="48" width="24" height="7" transform="rotate(24 42 52)" fill="#f6d36a"/><rect x="32" y="70" width="20" height="7" transform="rotate(24 42 74)" fill="#8e1e26"/><path d="M57 40c4-10 12-16 22-20" fill="none" stroke="#2d2431" stroke-width="4" stroke-linecap="round"/><circle cx="80" cy="19" r="5" fill="#ffe36b" stroke="#ff8a1f" stroke-width="2"/></svg>';
  const ACTION_LAUNCHER_SVG = '<svg viewBox="0 0 200 92" aria-hidden="true"><rect x="12" y="26" width="112" height="34" rx="16" fill="#788596" stroke="#201827" stroke-width="6"/><rect x="22" y="32" width="70" height="8" fill="#b9c4d0"/><rect x="24" y="48" width="52" height="5" fill="#3f4858"/><rect x="112" y="20" width="68" height="46" rx="14" fill="#aab6c3" stroke="#201827" stroke-width="6"/><rect x="120" y="28" width="42" height="8" fill="#e2e9f0"/><rect x="120" y="50" width="38" height="8" fill="#697587"/><rect x="170" y="28" width="20" height="30" rx="7" fill="#2d2431" stroke="#201827" stroke-width="6"/><circle cx="183" cy="43" r="7" fill="#ffc83d" stroke="#201827" stroke-width="3"/><rect x="72" y="10" width="48" height="18" rx="4" fill="#3d4757" stroke="#201827" stroke-width="5"/><rect x="80" y="1" width="24" height="13" rx="3" fill="#ff8f5a" stroke="#201827" stroke-width="5"/><rect x="88" y="5" width="8" height="6" fill="#fff1a8"/><path d="M49 61h28l-5 27H55Z" fill="#3c3a4f" stroke="#201827" stroke-width="6" stroke-linejoin="round"/><path d="M60 65l-7 20" fill="none" stroke="#8f9bad" stroke-width="4" stroke-linecap="round"/><circle cx="86" cy="62" r="4" fill="#ffc83d" stroke="#201827" stroke-width="3"/><rect x="26" y="12" width="44" height="17" rx="8" fill="#7b8798" stroke="#201827" stroke-width="5"/><path d="M68 31c10-14 28-18 48-18" fill="none" stroke="#201827" stroke-width="5" stroke-linecap="round"/></svg>';
  const ACTION_ROCKET_SVG = '<svg viewBox="0 0 96 40" aria-hidden="true"><path d="M18 20 36 7h28l20 13-20 13H36Z" fill="#d7e1ec" stroke="#201827" stroke-width="5" stroke-linejoin="round"/><path d="M18 20 36 7v26Z" fill="#ff5d6c" stroke="#201827" stroke-width="5" stroke-linejoin="round"/><path d="M84 20 68 8v24Z" fill="#ffc83d" stroke="#201827" stroke-width="5" stroke-linejoin="round"/><circle cx="52" cy="20" r="5" fill="#2d2431"/><circle cx="52" cy="20" r="2" fill="#fff1a8"/><path d="M31 8 15 2l6 18-6 18 16-6" fill="#aab6c3" stroke="#201827" stroke-width="4" stroke-linejoin="round"/></svg>';

  function actionDomBox(el) {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      left: r.left, top: r.top, right: r.right, bottom: r.bottom,
      width: r.width, height: r.height,
      cx: r.left + r.width / 2, cy: r.top + r.height / 2
    };
  }

  function actionLayer() {
    let layer = document.getElementById('action-fx-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'action-fx-layer';
      layer.className = 'action-fx-layer';
      document.body.appendChild(layer);
    }
    return layer;
  }

  function clearActionLayer() {
    const layer = document.getElementById('action-fx-layer');
    if (layer) layer.remove();
  }

  function clearHeroAction() {
    const art = heroArtElement();
    if (!art) return;
    HERO_ACTION_CLASSES.forEach(function (name) { art.classList.remove(name); });
  }

  function setHeroAction(name, removeAfterMs) {
    const art = heroArtElement();
    if (!art) return;
    HERO_ACTION_CLASSES.forEach(function (cls) { art.classList.remove(cls); });
    if (!name) return;
    void art.offsetWidth;
    art.classList.add(name);
    if (removeAfterMs) {
      setTimeout(function () {
        if (art.classList.contains(name)) art.classList.remove(name);
      }, removeAfterMs);
    }
  }

  function updateActionHint(html) {
    state.actionHint = html;
    if (!appEl) return;
    const hint = appEl.querySelector('.combat-hint-area .hand-hint');
    if (hint) hint.innerHTML = html;
  }

  function actionHandPoint(box) {
    return { x: box.left + box.width * 0.64, y: box.top + box.height * 0.37 };
  }

  function animateBallFlight(ball, from, to, duration) {
    ball.style.left = from.x + 'px';
    ball.style.top = from.y + 'px';
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const arc = Math.min(96, Math.max(42, Math.abs(dx) * 0.12 + Math.abs(dy) * 0.25));
    return ball.animate([
      { transform: 'translate(0px, 0px) rotate(0deg)' },
      { transform: 'translate(' + (dx * 0.5) + 'px, ' + (dy * 0.5 - arc) + 'px) rotate(180deg)', offset: 0.5 },
      { transform: 'translate(' + dx + 'px, ' + dy + 'px) rotate(360deg)' }
    ], { duration: duration, easing: 'linear', fill: 'both' });
  }

  function placeCommandPanel(el) {
    const vw = global.innerWidth || 1000;
    const vh = global.innerHeight || 800;
    const width = Math.min(560, Math.max(246, vw * 0.48));
    el.style.width = width + 'px';
    const heroBox = actionDomBox(heroArtElement());
    const height = el.offsetHeight || 86;
    let left = heroBox ? heroBox.cx - width / 2 : (vw - width) / 2;
    left = Math.max(10, Math.min(vw - width - 10, left));
    let top = heroBox ? heroBox.bottom + 14 : vh * 0.48;
    if (top + height > vh - 84) top = Math.max(12, vh - 84 - height);
    el.style.left = left + 'px';
    el.style.top = top + 'px';
  }

  function tapCommand(opts) {
    opts = opts || {};
    const label = opts.label || 'SWORD';
    const greenStart = opts.greenStart != null ? opts.greenStart : SWORD_GREEN_START;
    const greenEnd = opts.greenEnd != null ? opts.greenEnd : SWORD_GREEN_END;
    return new Promise(function (resolve) {
      const layer = actionLayer();
      const cmd = document.createElement('div');
      cmd.className = 'action-command sword-command';
      const greenLeft = (greenStart * 100).toFixed(1);
      const greenWidth = ((greenEnd - greenStart) * 100).toFixed(1);
      cmd.innerHTML =
        '<div class="command-title"><b>' + esc(String(label).toUpperCase()) + '</b><span>Tap when the marker is in the green.</span></div>' +
        '<div class="command-bar sword-bar">' +
          '<span class="command-green" style="left:' + greenLeft + '%;width:' + greenWidth + '%"></span>' +
          '<span class="command-marker" style="left:0%"></span>' +
        '</div>';
      layer.appendChild(cmd);
      placeCommandPanel(cmd);

      const marker = cmd.querySelector('.command-marker');
      const events = new AbortController();
      const startAt = performance.now();
      let pct = 0;
      let done = false;
      let rafId = 0;

      function cleanup() {
        if (rafId) cancelAnimationFrame(rafId);
        events.abort();
        if (cmd.parentNode) cmd.parentNode.removeChild(cmd);
      }
      function finish(perfect) {
        if (done) return;
        done = true;
        cleanup();
        resolve(!!perfect);
      }
      function onDown(ev) {
        if (done || ev.button !== 0) return;
        const nowPct = Math.max(0, Math.min(1, (performance.now() - startAt) / SWORD_SWEEP_MS));
        finish(nowPct >= greenStart && nowPct <= greenEnd);
      }
      function onCancel() {
        if (!done) finish(false);
      }
      function frame(now) {
        if (done) return;
        pct = Math.max(0, Math.min(1, (now - startAt) / SWORD_SWEEP_MS));
        marker.style.left = (pct * 100).toFixed(2) + '%';
        if (pct >= 1) {
          finish(false);
          return;
        }
        rafId = requestAnimationFrame(frame);
      }

      global.addEventListener('pointerdown', onDown, true);
      global.addEventListener('pointercancel', onCancel, true);
      events.signal.addEventListener('abort', function () {
        global.removeEventListener('pointerdown', onDown, true);
        global.removeEventListener('pointercancel', onCancel, true);
      });
      sfx('select');
      rafId = requestAnimationFrame(frame);
    });
  }

  function dynamiteCommand() {
    return new Promise(function (resolve) {
      const layer = actionLayer();
      const cmd = document.createElement('div');
      cmd.className = 'action-command dynamite-command';
      cmd.innerHTML =
        '<div class="command-title"><b>DYNAMITE</b><span>Spam left click or Space!</span><em class="command-timer">2.0s</em></div>' +
        '<div class="command-bar dynamite-bar">' +
          '<span class="command-fill"></span>' +
          '<span class="command-tick" style="left:25%"><b>25</b></span>' +
          '<span class="command-tick" style="left:75%"><b>75</b></span>' +
          '<span class="command-tick" style="left:100%"><b>100</b></span>' +
        '</div>' +
        '<div class="command-readout"><span class="command-percent">0%</span><span class="fineprint">Each click or Space adds 10%</span></div>';
      layer.appendChild(cmd);
      placeCommandPanel(cmd);

      const fill = cmd.querySelector('.command-fill');
      const percentEl = cmd.querySelector('.command-percent');
      const timerEl = cmd.querySelector('.command-timer');
      const events = new AbortController();
      const startAt = performance.now();
      let percent = 0;
      let done = false;
      let rafId = 0;

      function update() {
        fill.style.width = percent + '%';
        percentEl.textContent = percent + '%';
        cmd.classList.toggle('tier-one', percent >= 25);
        cmd.classList.toggle('tier-two', percent >= 75);
        cmd.classList.toggle('tier-three', percent >= 100);
      }
      function cleanup() {
        if (rafId) cancelAnimationFrame(rafId);
        events.abort();
        if (cmd.parentNode) cmd.parentNode.removeChild(cmd);
      }
      function finish(value) {
        if (done) return;
        done = true;
        cleanup();
        resolve(value);
      }
      function addPercent() {
        if (percent < 100) {
          percent = Math.min(100, percent + 10);
          update();
        }
      }
      function onDown(ev) {
        if (done || ev.button !== 0) return;
        addPercent();
      }
      function onKey(ev) {
        if (done) return;
        if (ev.code === 'Space' || ev.key === ' ' || ev.key === 'Spacebar') {
          if (typeof ev.preventDefault === 'function') ev.preventDefault();
          if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
          addPercent();
        }
      }
      function frame(now) {
        if (done) return;
        const remaining = Math.max(0, DYNAMITE_TIME_MS - (now - startAt));
        timerEl.textContent = (remaining / 1000).toFixed(1) + 's';
        if (remaining <= 0) {
          finish(percent);
          return;
        }
        rafId = requestAnimationFrame(frame);
      }

      global.addEventListener('pointerdown', onDown, true);
      global.addEventListener('keydown', onKey, true);
      events.signal.addEventListener('abort', function () {
        global.removeEventListener('pointerdown', onDown, true);
        global.removeEventListener('keydown', onKey, true);
      });
      update();
      rafId = requestAnimationFrame(frame);
    });
  }

  function resolvePlayerAction(actionId, targetUid, outcome) {
    const run = state.run;
    if (!run || run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Combat ended.' };
    const fxEvents = [];
    const res = E.useAction(run, actionId, targetUid, outcome, fxEvents);
    if (!res.ok) {
      showToast(res.error || 'That action did not resolve.', true);
      sfx('error');
      return { ok: false, error: res.error || 'That action did not resolve.' };
    }
    return { ok: true, result: res, fxEvents: fxEvents };
  }

  async function applyPlayerActionOutcome(actionId, targetUid, outcome) {
    const resolved = resolvePlayerAction(actionId, targetUid, outcome);
    if (!resolved.ok) return { ok: false, error: resolved.error };
    await showAttackEvents(resolved.fxEvents);
    await waitMs(ATTACK_IMPACT_HOLD_MS);
    return { ok: true, result: resolved.result };
  }

  async function applyBallFirstHit(targetUid, bounceRequested) {
    const run = state.run;
    if (!run || run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Combat ended.' };
    const fxEvents = [];
    const res = E.useBallFirstHit(run, targetUid, { bounced: bounceRequested }, fxEvents);
    if (!res.ok) {
      showToast(res.error || 'That action did not resolve.', true);
      sfx('error');
      return { ok: false, error: res.error || 'That action did not resolve.' };
    }
    await showAttackEvents(fxEvents);
    await waitMs(ATTACK_IMPACT_HOLD_MS);
    return { ok: true, result: res };
  }

  async function applyBallBounceHit(targetUid) {
    const run = state.run;
    if (!run || run.phase !== 'combat' || !run.combat) return { ok: false, error: 'Combat ended.' };
    const fxEvents = [];
    const res = E.useBallBounce(run, targetUid, fxEvents);
    if (!res.ok) {
      showToast(res.error || 'The ball could not bounce back.', true);
      sfx('error');
      return { ok: false, error: res.error || 'The ball could not bounce back.' };
    }
    await showAttackEvents(fxEvents);
    await waitMs(ATTACK_IMPACT_HOLD_MS);
    return { ok: true, result: res };
  }

  async function playBallAction(targetUid) {
    const targetArt = (function () {
      const unit = foeElement(targetUid);
      return unit ? (unit.querySelector('.foe-art') || unit) : null;
    })();
    const heroArt = heroArtElement();
    if (!targetArt || !heroArt) throw new Error('Target unavailable.');
    const layer = actionLayer();
    const heroBox = actionDomBox(heroArt);
    const targetBox = actionDomBox(targetArt);
    const from = actionHandPoint(heroBox);
    const to = { x: targetBox.cx, y: targetBox.top + targetBox.height * 0.42 };

    setHeroAction('action-throw', 420);
    sfx('attack');
    const ball = document.createElement('span');
    ball.className = 'fx-ball';
    layer.appendChild(ball);
    const flight = animateBallFlight(ball, from, to, BALL_FLIGHT_MS);

    let bounced = false;
    function onDown(ev) {
      if (ev.button !== 0 || bounced) return;
      bounced = true;
      updateActionHint('Bounce set — wait for the first hit!');
      sfx('select');
    }
    global.addEventListener('pointerdown', onDown, true);
    try {
      await flight.finished.catch(function () {});
    } finally {
      global.removeEventListener('pointerdown', onDown, true);
    }

    updateActionHint(bounced ? 'First hit — bounce back!' : 'Direct hit!');
    const first = await applyBallFirstHit(targetUid, bounced);
    if (!first.ok) {
      ball.remove();
      return false;
    }
    if (!first.result.canBounce) {
      ball.remove();
      return true;
    }

    const caught = ball.getBoundingClientRect();
    flight.cancel();
    ball.style.left = caught.left + 'px';
    ball.style.top = caught.top + 'px';
    ball.style.transform = 'none';
    setHeroAction('action-catch', 360);
    updateActionHint('Caught it — throw it back!');
    sfx('select');

    const catchBox = actionDomBox(heroArtElement());
    const catchPoint = actionHandPoint(catchBox);
    const returnDx = catchPoint.x - caught.left;
    const returnDy = catchPoint.y - caught.top;
    const back = ball.animate([
      { transform: 'translate(0px, 0px) rotate(0deg)' },
      { transform: 'translate(' + (returnDx * 0.5) + 'px, ' + (returnDy * 0.5 - 44) + 'px) rotate(-180deg)', offset: 0.5 },
      { transform: 'translate(' + returnDx + 'px, ' + returnDy + 'px) rotate(-360deg)' }
    ], { duration: BALL_RETURN_MS, easing: 'ease-in', fill: 'both' });
    await back.finished.catch(function () {});
    ball.remove();
    await waitMs(80);

    const handBox = actionDomBox(heroArtElement());
    const hand = actionHandPoint(handBox);
    const targetNow = actionDomBox(targetArt);
    setHeroAction('action-throw', 420);
    updateActionHint('Catch and rethrow!');
    sfx('attack');
    const ball2 = document.createElement('span');
    ball2.className = 'fx-ball';
    layer.appendChild(ball2);
    const rethrow = animateBallFlight(ball2, hand, { x: targetNow.cx, y: targetNow.top + targetNow.height * 0.42 }, BALL_RETHROW_MS);
    await rethrow.finished.catch(function () {});
    ball2.remove();
    updateActionHint('Bounce hit!');
    const second = await applyBallBounceHit(targetUid);
    return second.ok;
  }

  function timingWindowForAction(action) {
    const width = (SWORD_GREEN_END - SWORD_GREEN_START) * (action && action.windowScale ? action.windowScale : 1);
    const center = (SWORD_GREEN_START + SWORD_GREEN_END) / 2;
    return { start: center - width / 2, end: center + width / 2 };
  }

  async function playSwordAction(targetUid, actionId) {
    const action = R.actions[actionId || 'sword'];
    const targetArt = (function () {
      const unit = foeElement(targetUid);
      return unit ? (unit.querySelector('.foe-art') || unit) : null;
    })();
    const heroArt = heroArtElement();
    if (!targetArt || !heroArt) throw new Error('Target unavailable.');

    const sword = document.createElement('div');
    sword.className = 'hero-prop hero-sword-prop';
    sword.innerHTML = ACTION_SWORD_SVG;
    heroArt.appendChild(sword);
    let lunge = null;
    let applied = false;
    try {
      lunge = beginLunge('player', 'player', [targetArt]);
      sfx('attack');
      if (lunge.moved) await waitMs(ATTACK_LUNGE_MS);
      stopWalking(lunge);
      setHeroAction('action-sword-ready');
      updateActionHint(
        actionId === 'power_stab' ? 'Tap when the marker is in the smaller green window!' :
        actionId === 'infect' ? 'Tap in the green to poison the closest enemy!' :
        'Tap when the marker is in the green!'
      );
      await waitMs(80);
      const window = timingWindowForAction(action);
      const perfect = await tapCommand({ label: action.name, greenStart: window.start, greenEnd: window.end });
      updateActionHint(
        actionId === 'infect'
          ? (perfect ? 'Perfect — poison applied!' : 'Missed the green — no poison, no damage.')
          : (perfect ? 'Perfect timing!' : 'Missed the green — base hit.')
      );
      setHeroAction('action-strike', 300);
      sword.animate([
        { transform: 'rotate(18deg) translateY(0px)' },
        { transform: 'rotate(-62deg) translateY(-6px)', offset: 0.55 },
        { transform: 'rotate(74deg) translateY(3px)' }
      ], { duration: 300, easing: 'ease-out' });
      await waitMs(135);
      const hit = await applyPlayerActionOutcome(actionId || 'sword', targetUid, { perfect: perfect });
      if (actionId === 'infect' && !perfect) floatAt(targetArt, 'MISS', 'dmg');
      applied = hit.ok;
      await waitMs(70);
    } finally {
      clearHeroAction();
      await finishLunge(lunge);
      if (sword.parentNode) sword.parentNode.removeChild(sword);
    }
    return applied;
  }

  async function playSwordTossAction(targetUid) {
    const action = R.actions.sword_toss;
    const targetArt = (function () {
      const unit = foeElement(targetUid);
      return unit ? (unit.querySelector('.foe-art') || unit) : null;
    })();
    const heroArt = heroArtElement();
    if (!targetArt || !heroArt) throw new Error('Target unavailable.');

    const sword = document.createElement('div');
    sword.className = 'hero-prop hero-sword-prop';
    sword.innerHTML = ACTION_SWORD_SVG;
    heroArt.appendChild(sword);
    let applied = false;
    try {
      setHeroAction('action-sword-ready');
      updateActionHint('Tap in the green to throw the sword!');
      await waitMs(80);
      const window = timingWindowForAction(action);
      const perfect = await tapCommand({ label: action.name, greenStart: window.start, greenEnd: window.end });
      updateActionHint(perfect ? 'Perfect — throw!' : 'Missed the green — the sword will miss!');
      setHeroAction('action-throw', 420);
      sfx('attack');
      const layer = actionLayer();
      const from = actionHandPoint(actionDomBox(heroArt));
      const targetBox = actionDomBox(targetArt);
      const to = { x: targetBox.cx, y: targetBox.top + targetBox.height * 0.35 };
      const missTo = { x: Math.min((global.innerWidth || 1200) - 40, to.x + 170), y: to.y - 70 };
      const dest = perfect ? to : missTo;
      if (sword.parentNode) sword.parentNode.removeChild(sword);
      const flying = document.createElement('div');
      flying.className = 'fx-sword-toss';
      flying.innerHTML = ACTION_SWORD_SVG;
      layer.appendChild(flying);
      flying.style.left = from.x + 'px';
      flying.style.top = from.y + 'px';
      const dx = dest.x - from.x;
      const dy = dest.y - from.y;
      let flight;
      if (perfect) {
        /* A successful throw bends through a raised midpoint before driving
         * down into the chosen enemy, making the hit read differently from
         * the straight, spinning miss. */
        const length = Math.hypot(dx, dy);
        const lift = Math.max(130, Math.min(210, length * 0.18));
        let nx = length ? dy / length : 0;
        let ny = length ? -dx / length : -1;
        if (ny > 0) { nx = -nx; ny = -ny; } else if (ny === 0) { nx = 0; ny = -1; }
        const bendDx = dx * 0.5 + nx * lift;
        const bendDy = dy * 0.5 + ny * lift;
        flight = flying.animate([
          { transform: 'translate(0px, 0px) rotate(0deg)', easing: 'ease-out' },
          { transform: 'translate(' + bendDx.toFixed(2) + 'px, ' + bendDy.toFixed(2) + 'px) rotate(300deg)', offset: 0.5, easing: 'ease-in' },
          { transform: 'translate(' + dx.toFixed(2) + 'px, ' + dy.toFixed(2) + 'px) rotate(640deg)' }
        ], { duration: 460, fill: 'both' });
      } else {
        flight = flying.animate([
          { transform: 'translate(0px, 0px) rotate(0deg)', easing: 'ease-in' },
          { transform: 'translate(' + dx.toFixed(2) + 'px, ' + dy.toFixed(2) + 'px) rotate(360deg)' }
        ], { duration: 380, fill: 'both' });
      }
      await flight.finished.catch(function () {});
      flying.remove();
      if (!perfect) floatAt(targetArt, 'MISS', 'dmg');
      const hit = await applyPlayerActionOutcome('sword_toss', targetUid, { perfect: perfect });
      applied = hit.ok;
      await waitMs(70);
    } finally {
      clearHeroAction();
      if (sword.parentNode) sword.parentNode.removeChild(sword);
    }
    return applied;
  }

  async function playFireballAction(targetUid) {
    const targetArt = enemyTargetArt(targetUid);
    const heroArt = heroArtElement();
    if (!targetArt || !heroArt) throw new Error('Target unavailable.');
    const layer = actionLayer();
    const from = actionHandPoint(actionDomBox(heroArt));
    const box = actionDomBox(targetArt);
    if (!box) throw new Error('Target unavailable.');
    const to = { x: box.cx, y: box.top + box.height * 0.42 };
    setHeroAction('action-throw', 420);
    updateActionHint('Fireball!');
    sfx('attack');
    const fireball = document.createElement('span');
    fireball.className = 'fx-fireball';
    layer.appendChild(fireball);
    const flight = animateBallFlight(fireball, from, to, 500);
    await flight.finished.catch(function () {});
    fireball.remove();
    const boom = document.createElement('span');
    boom.className = 'fx-boom';
    boom.style.left = to.x + 'px';
    boom.style.top = to.y + 'px';
    layer.appendChild(boom);
    sfx('enemy');
    const hit = await applyPlayerActionOutcome('fireball', targetUid, {});
    if (targetArt.isConnected) floatAt(targetArt, 'BURN', 'dmg');
    await waitMs(180);
    if (boom.parentNode) boom.parentNode.removeChild(boom);
    return hit.ok;
  }

  async function playFocusAction() {
    const heroArt = heroArtElement();
    if (!heroArt) throw new Error('Operative unavailable.');
    setHeroAction('action-aim');
    updateActionHint('Focus — trade this turn for 1 SP.');
    await waitMs(420);
    const resolved = resolvePlayerAction('focus', null, {});
    if (!resolved.ok) return false;
    if (resolved.result.spGained) {
      floatAt(heroArt, '+1 SP', 'heal');
      sfx('reward');
    } else {
      floatAt(heroArt, 'SP FULL', 'dmg');
      sfx('error');
    }
    await waitMs(360);
    return true;
  }

  async function playRocketBootsAction(targetUid) {
    const action = R.actions.rocket_boots;
    const targetArt = (function () {
      const unit = foeElement(targetUid);
      return unit ? (unit.querySelector('.foe-art') || unit) : null;
    })();
    const heroArt = heroArtElement();
    if (!targetArt || !heroArt) throw new Error('Target unavailable.');

    const boots = document.createElement('div');
    boots.className = 'hero-rocket-boots';
    boots.innerHTML =
      '<span class="hero-rocket-boot left">' + ACTION_BOOT_PROP_SVG + '</span>' +
      '<span class="hero-rocket-boot right">' + ACTION_BOOT_PROP_SVG + '</span>';
    heroArt.appendChild(boots);
    const rightBoot = boots.querySelector('.hero-rocket-boot.right');
    const heroUnit = heroArt.closest ? heroArt.closest('.hero-unit') : null;
    const animations = [];
    let applied = false;

    heroArt.classList.add('lunging', 'rocket-travel');
    if (heroUnit) heroUnit.classList.add('is-attacking');

    try {
      const actorBox = spriteContentBox(heroArt);
      const targetBox = spriteContentBox(targetArt);
      if (!actorBox || !targetBox) throw new Error('Target unavailable.');
      const gap = Math.max(8, Math.min(18, (global.innerWidth || 1000) * 0.012));
      const targetOnLeft = targetBox.center < actorBox.center;
      const dx = targetOnLeft
        ? (targetBox.right + gap) - actorBox.left
        : (targetBox.left - gap) - actorBox.right;
      const dir = dx >= 0 ? 1 : -1;
      const hoverY = -10;
      const flightRot = 4 * dir;
      const flightTransform = 'translate(' + dx.toFixed(2) + 'px, ' + hoverY + 'px) rotate(' + flightRot + 'deg)';

      sfx('power');
      updateActionHint('Rocket boots ignition — flying in!');
      const flight = heroArt.animate([
        { transform: 'translate(0px, 0px) rotate(0deg)' },
        { transform: 'translate(' + (dx * 0.52).toFixed(2) + 'px, -66px) rotate(' + (9 * dir) + 'deg)', offset: 0.46 },
        { transform: flightTransform }
      ], { duration: 580, easing: 'cubic-bezier(0.2, 0.65, 0.2, 1)' });
      animations.push(flight);
      await flight.finished.catch(function () {});
      heroArt.style.transform = flightTransform;
      flight.cancel();

      updateActionHint('Tap when the marker is in the green!');
      await waitMs(70);
      const window = timingWindowForAction(action);
      const perfect = await tapCommand({ label: action.name, greenStart: window.start, greenEnd: window.end });
      updateActionHint(perfect ? 'Perfect timing — rocket kick!' : 'Missed the green — the kick deals no damage!');

      sfx('attack');
      const kickDx = dx + 26 * dir;
      const kickRot = 13 * dir;
      const kick = heroArt.animate([
        { transform: flightTransform },
        { transform: 'translate(' + kickDx.toFixed(2) + 'px, ' + (hoverY - 7) + 'px) rotate(' + kickRot + 'deg)', offset: 0.45 },
        { transform: flightTransform }
      ], { duration: 360, easing: 'ease-out' });
      animations.push(kick);
      if (rightBoot) {
        const bootKick = rightBoot.animate([
          { transform: 'translate(0px, 0px) rotate(0deg)' },
          { transform: 'translate(' + (48 * dir) + 'px, -18px) rotate(' + (43 * dir) + 'deg)', offset: 0.5 },
          { transform: 'translate(0px, 0px) rotate(0deg)' }
        ], { duration: 360, easing: 'ease-out' });
        animations.push(bootKick);
      }

      await waitMs(175);
      const hit = await applyPlayerActionOutcome('rocket_boots', targetUid, { perfect: perfect });
      applied = hit.ok;
      await kick.finished.catch(function () {});
      await waitMs(70);

      updateActionHint('Rocket boots — returning.');
      const returnFlight = heroArt.animate([
        { transform: flightTransform },
        { transform: 'translate(' + (dx * 0.48).toFixed(2) + 'px, ' + (hoverY - 54) + 'px) rotate(' + (-5 * dir) + 'deg)', offset: 0.46 },
        { transform: 'translate(0px, 0px) rotate(0deg)' }
      ], { duration: 560, easing: 'cubic-bezier(0.35, 0.05, 0.55, 0.95)' });
      animations.push(returnFlight);
      await returnFlight.finished.catch(function () {});
    } finally {
      animations.forEach(function (animation) {
        try { animation.cancel(); } catch (err) { /* animation may already be finished */ }
      });
      heroArt.style.transform = '';
      heroArt.classList.remove('lunging', 'rocket-travel');
      if (heroUnit) heroUnit.classList.remove('is-attacking');
      if (boots.parentNode) boots.parentNode.removeChild(boots);
    }
    return applied;
  }

  async function playLinebounceAction() {
    const targetArts = runAliveEnemyArts();
    if (!targetArts.length) throw new Error('Target unavailable.');
    const resolved = resolvePlayerAction('linebounce', null, {});
    if (!resolved.ok) return false;
    const events = resolved.fxEvents || [];
    if (!events.length) return true;

    const layer = actionLayer();
    const heroBox = actionDomBox(heroArtElement());
    let from = actionHandPoint(heroBox);
    setHeroAction('action-throw', 420);
    updateActionHint('Linebounce!');
    sfx('attack');
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      const art = enemyTargetArt(ev.targetUid);
      if (!art) continue;
      const box = actionDomBox(art);
      const to = { x: box.cx, y: box.top + box.height * 0.42 };
      const ball = document.createElement('span');
      ball.className = 'fx-ball';
      layer.appendChild(ball);
      const hop = animateBallFlight(ball, from, to, LINEBOUNCE_HOP_MS);
      await hop.finished.catch(function () {});
      ball.remove();
      showAttackEvent(ev);
      sfx('enemy');
      await waitMs(ATTACK_IMPACT_HOLD_MS);
      from = to;
    }
    updateActionHint('Bounced through them all!');
    await waitMs(90);
    return true;
  }

  async function playDynamiteAction(targetUid) {
    const targetArt = (function () {
      const unit = foeElement(targetUid);
      return unit ? (unit.querySelector('.foe-art') || unit) : null;
    })();
    const heroArt = heroArtElement();
    if (!targetArt || !heroArt) throw new Error('Target unavailable.');
    const layer = actionLayer();

    const stick = document.createElement('div');
    stick.className = 'hero-prop hero-dynamite-prop';
    stick.innerHTML = ACTION_DYNAMITE_SVG;
    heroArt.appendChild(stick);
    setHeroAction('action-aim');
    sfx('select');
    stick.animate([
      { opacity: 0, transform: 'translate(54px, 92px) rotate(68deg) scale(0.55)' },
      { opacity: 1, transform: 'translate(0px, 0px) rotate(0deg) scale(1)' }
    ], { duration: 430, easing: 'ease-out', fill: 'both' });
    await waitMs(500);
    updateActionHint('Spam left click or Space for 2 seconds!');
    const percent = await dynamiteCommand();
    if (stick.parentNode) stick.parentNode.removeChild(stick);

    const heroBox = actionDomBox(heroArtElement());
    const targetBox = actionDomBox(targetArt);
    const from = actionHandPoint(heroBox);
    const to = { x: targetBox.cx, y: targetBox.top + targetBox.height * 0.42 };
    updateActionHint('Fire in the hole!');
    setHeroAction('action-throw', 420);
    sfx('attack');
    const flying = document.createElement('span');
    flying.className = 'fx-dynamite';
    flying.innerHTML = ACTION_DYNAMITE_SVG;
    layer.appendChild(flying);
    flying.style.left = from.x + 'px';
    flying.style.top = from.y + 'px';
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const toss = flying.animate([
      { transform: 'translate(0px, 0px) rotate(0deg)' },
      { transform: 'translate(' + (dx * 0.5) + 'px, ' + (dy * 0.5 - 72) + 'px) rotate(180deg)', offset: 0.5 },
      { transform: 'translate(' + dx + 'px, ' + dy + 'px) rotate(360deg)' }
    ], { duration: 520, easing: 'linear', fill: 'both' });
    await toss.finished.catch(function () {});
    flying.remove();

    const boom = document.createElement('span');
    boom.className = 'fx-boom';
    boom.style.left = to.x + 'px';
    boom.style.top = to.y + 'px';
    layer.appendChild(boom);
    sfx('enemy');
    const hit = await applyPlayerActionOutcome('other', targetUid, { percent: percent });
    if (hit.ok && percent < 25) {
      const anchor = enemyTargetArt(targetUid);
      if (anchor) floatAt(anchor, '0', 'dmg');
    }
    await waitMs(130);
    if (boom.parentNode) boom.parentNode.removeChild(boom);
    return hit.ok;
  }

  async function playLauncherAction(targetUid) {
    const targetArt = enemyTargetArt(targetUid);
    const heroArt = heroArtElement();
    if (!targetArt || !heroArt) throw new Error('Target unavailable.');
    const layer = actionLayer();
    const targetBox = actionDomBox(targetArt);

    const launcher = document.createElement('div');
    launcher.className = 'hero-prop hero-launcher-prop';
    launcher.innerHTML = ACTION_LAUNCHER_SVG;
    heroArt.appendChild(launcher);
    launcher.animate([
      { opacity: 0, transform: 'translate(34px, 44px) rotate(14deg) scale(0.72)' },
      { opacity: 1, transform: 'translate(0px, 0px) rotate(0deg) scale(1)' }
    ], { duration: 300, easing: 'ease-out', fill: 'both' });

    const reticle = document.createElement('span');
    reticle.className = 'fx-reticle';
    reticle.style.left = targetBox.cx + 'px';
    reticle.style.top = (targetBox.top + targetBox.height * 0.42) + 'px';
    layer.appendChild(reticle);

    setHeroAction('action-launcher-aim');
    updateActionHint('Target locked — fire!');
    sfx('select');
    await waitMs(LAUNCHER_AIM_MS);

    const heroBox = actionDomBox(heroArt);
    const from = { x: heroBox.left + heroBox.width * 0.66, y: heroBox.top + heroBox.height * 0.34 };
    const to = { x: targetBox.cx, y: targetBox.top + targetBox.height * 0.42 };
    reticle.remove();
    setHeroAction('action-launcher-fire', 420);
    updateActionHint('Rocket away!');
    sfx('attack');
    launcher.animate([
      { transform: 'translate(0px, 0px) rotate(0deg)' },
      { transform: 'translate(-13px, -3px) rotate(-1.5deg)', offset: 0.35 },
      { transform: 'translate(0px, 0px) rotate(0deg)' }
    ], { duration: 360, easing: 'ease-out' });

    const puff = document.createElement('span');
    puff.className = 'fx-launch-puff';
    puff.style.left = from.x + 'px';
    puff.style.top = from.y + 'px';
    layer.appendChild(puff);

    const rocket = document.createElement('span');
    rocket.className = 'fx-rocket';
    rocket.innerHTML = ACTION_ROCKET_SVG;
    rocket.style.left = (from.x - 46) + 'px';
    rocket.style.top = (from.y - 20) + 'px';
    layer.appendChild(rocket);
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const flight = rocket.animate([
      { transform: 'translate(0px, 0px)' },
      { transform: 'translate(' + (dx * 0.55) + 'px, ' + (dy * 0.55 - 12) + 'px)', offset: 0.55 },
      { transform: 'translate(' + dx + 'px, ' + dy + 'px)' }
    ], { duration: LAUNCHER_FLIGHT_MS, easing: 'linear', fill: 'both' });
    await flight.finished.catch(function () {});
    rocket.remove();

    const boom = document.createElement('span');
    boom.className = 'fx-boom';
    boom.style.left = to.x + 'px';
    boom.style.top = to.y + 'px';
    layer.appendChild(boom);

    /* The engine splashes to the nearest living enemy on each side. Mirror
     * that geometry with small booms on the same flanking targets. */
    const targetUnit = foeElement(targetUid);
    const liveUnits = Array.from(document.querySelectorAll('.foe:not(.dead)'));
    const targetIdx = liveUnits.indexOf(targetUnit);
    const splashUnits = targetIdx >= 0
      ? [liveUnits[targetIdx - 1], liveUnits[targetIdx + 1]].filter(Boolean)
      : [];
    splashUnits.forEach(function (unit, i) {
      const art = unit.querySelector('.foe-art') || unit;
      const box = actionDomBox(art);
      window.setTimeout(function () {
        if (!document.body.contains(layer)) return;
        const small = document.createElement('span');
        small.className = 'fx-boom splash';
        small.style.left = box.cx + 'px';
        small.style.top = (box.top + box.height * 0.46) + 'px';
        layer.appendChild(small);
        window.setTimeout(function () { if (small.parentNode) small.parentNode.removeChild(small); }, 500);
      }, 90 + i * 70);
    });

    sfx('enemy');
    updateActionHint('Direct hit!');
    await waitMs(150);
    const applied = await applyPlayerActionOutcome('launcher', targetUid, {});
    await waitMs(160);
    return applied.ok;
  }

  async function playDefenseDownAction() {
    const targetArts = runAliveEnemyArts();
    if (!targetArts.length) throw new Error('Target unavailable.');
    const layer = actionLayer();
    const rings = [];
    targetArts.forEach(function (art) {
      const box = actionDomBox(art);
      const ring = document.createElement('span');
      ring.className = 'fx-scan';
      ring.style.left = box.cx + 'px';
      ring.style.top = (box.top + box.height * 0.44) + 'px';
      layer.appendChild(ring);
      rings.push(ring);
    });
    setHeroAction('action-scan', 560);
    updateActionHint('Defense Down!');
    sfx('power');
    await waitMs(360);
    const applied = await applyPlayerActionOutcome('defense_down', null, {});
    await waitMs(130);
    rings.forEach(function (ring) { if (ring.parentNode) ring.parentNode.removeChild(ring); });
    return applied.ok;
  }

  function targetArtForUid(uid) {
    return uid === 'player' ? heroArtElement() : enemyTargetArt(uid);
  }

  async function playExtraFireAction(targetUid) {
    const heroArt = heroArtElement();
    const targetArt = targetArtForUid(targetUid);
    if (!heroArt || !targetArt) throw new Error('Target unavailable.');
    const layer = actionLayer();
    const box = actionDomBox(targetArt);
    const ring = document.createElement('span');
    ring.className = 'fx-scan fire';
    ring.style.left = box.cx + 'px';
    ring.style.top = (box.top + box.height * 0.44) + 'px';
    layer.appendChild(ring);
    setHeroAction('action-aim', 480);
    updateActionHint(targetUid === 'player' ? 'Extra Fire on yourself!' : 'Extra Fire on the target!');
    sfx('power');
    await waitMs(300);
    const applied = await applyPlayerActionOutcome('extra_fire', targetUid, {});
    if (applied.ok) floatAt(targetArt, 'EXTRA FIRE', 'info');
    await waitMs(220);
    if (ring.parentNode) ring.parentNode.removeChild(ring);
    return applied.ok;
  }

  async function playVenomAction() {
    const targetArts = runAliveEnemyArts();
    if (!targetArts.length) throw new Error('Target unavailable.');
    const layer = actionLayer();
    const rings = [];
    targetArts.forEach(function (art) {
      const box = actionDomBox(art);
      const ring = document.createElement('span');
      ring.className = 'fx-scan venom';
      ring.style.left = box.cx + 'px';
      ring.style.top = (box.top + box.height * 0.44) + 'px';
      layer.appendChild(ring);
      rings.push(ring);
    });
    setHeroAction('action-scan', 520);
    updateActionHint('Venom — poison them all!');
    sfx('power');
    await waitMs(330);
    const applied = await applyPlayerActionOutcome('venom', null, {});
    if (applied.ok) targetArts.forEach(function (art) { if (art && art.isConnected) floatAt(art, 'POISON', 'info'); });
    await waitMs(200);
    rings.forEach(function (ring) { if (ring.parentNode) ring.parentNode.removeChild(ring); });
    return applied.ok;
  }

  async function playDodgeAction(targetUid) {
    const targetArt = targetArtForUid(targetUid);
    if (!targetArt) throw new Error('Target unavailable.');
    const layer = actionLayer();
    const box = actionDomBox(targetArt);
    const ring = document.createElement('span');
    ring.className = 'fx-scan';
    ring.style.left = box.cx + 'px';
    ring.style.top = (box.top + box.height * 0.44) + 'px';
    layer.appendChild(ring);
    setHeroAction('action-aim', 420);
    updateActionHint(targetUid === 'player' ? 'Dodge — guard up!' : 'Dodge on the target!');
    sfx('power');
    if (targetUid === 'player') playHeroDodge();
    await waitMs(330);
    const applied = await applyPlayerActionOutcome('dodge', targetUid, {});
    if (applied.ok) floatAt(targetArt, 'DODGE', 'dodge');
    await waitMs(250);
    if (ring.parentNode) ring.parentNode.removeChild(ring);
    return applied.ok;
  }

  function runAliveEnemyArts() {
    const run = state.run;
    if (!run || !run.combat) return [];
    const arts = [];
    run.combat.enemies.forEach(function (e) {
      if (!e.alive) return;
      const art = enemyTargetArt(e.uid);
      if (art) arts.push(art);
    });
    return arts;
  }

  function enemyTargetArt(uid) {
    const unit = foeElement(uid);
    return unit ? (unit.querySelector('.foe-art') || unit) : null;
  }

  async function runPlayerAction(actionId, targetUid) {
    let applied = false;
    try {
      clearActionLayer();
      if (actionId === 'ball') applied = await playBallAction(targetUid);
      else if (actionId === 'sword') applied = await playSwordAction(targetUid, 'sword');
      else if (actionId === 'power_stab') applied = await playSwordAction(targetUid, 'power_stab');
      else if (actionId === 'infect') applied = await playSwordAction(targetUid, 'infect');
      else if (actionId === 'sword_toss') applied = await playSwordTossAction(targetUid);
      else if (actionId === 'fireball') applied = await playFireballAction(targetUid);
      else if (actionId === 'focus') applied = await playFocusAction();
      else if (actionId === 'rocket_boots') applied = await playRocketBootsAction(targetUid);
      else if (actionId === 'linebounce') applied = await playLinebounceAction();
      else if (actionId === 'other') applied = await playDynamiteAction(targetUid);
      else if (actionId === 'launcher') applied = await playLauncherAction(targetUid);
      else if (actionId === 'defense_down') applied = await playDefenseDownAction();
      else if (actionId === 'extra_fire') applied = await playExtraFireAction(targetUid);
      else if (actionId === 'venom') applied = await playVenomAction();
      else if (actionId === 'dodge') applied = await playDodgeAction(targetUid);
    } catch (err) {
      console.error(err);
      showToast('Unexpected error while resolving that action.', true);
      sfx('error');
    } finally {
      clearActionLayer();
      clearHeroAction();
      const heroArt = heroArtElement();
      if (heroArt) Array.from(heroArt.querySelectorAll('.hero-prop')).forEach(function (prop) { prop.remove(); });
      document.documentElement.classList.remove('action-lock');
      state.animating = false;
      state.actionHint = null;
    }
    if (applied) {
      const ended = postAction(null);
      if (!ended && state.run && state.run.phase === 'reward') sfx('reward');
      if (!ended && state.run && state.run.phase === 'combat' && state.run.combat &&
          (state.run.combat.movesThisTurn || 0) >= E.MAX_MOVES) {
        await doEndTurn();
      }
    } else {
      render();
    }
  }

  function initialActionHint(actionId) {
    if (actionId === 'ball') return 'Click during the 1-second flight to bounce it back for a second hit!';
    if (actionId === 'sword') return 'Walk in, then tap when the marker hits the green!';
    if (actionId === 'other') return 'Pick up the dynamite and spam click or Space for 2 seconds!';
    if (actionId === 'launcher') return 'Launcher locking on!';
    if (actionId === 'defense_down') return 'Scanning for weaknesses!';
    if (actionId === 'linebounce') return 'Linebounce!';
    if (actionId === 'power_stab') return 'Tap when the marker is in the smaller green window!';
    if (actionId === 'rocket_boots') return 'Tap when the marker is in the green!';
    if (actionId === 'sword_toss') return 'Pick any enemy, then tap in the green to throw!';
    if (actionId === 'infect') return 'Tap in the green to poison the closest enemy!';
    if (actionId === 'fireball') return 'Fireball — ignite the target!';
    if (actionId === 'focus') return 'Focus — trade this turn for 1 SP.';
    if (actionId === 'extra_fire') return 'Extra Fire — choose any unit!';
    if (actionId === 'venom') return 'Venom — poison every enemy!';
    if (actionId === 'dodge') return 'Dodge — guard your target!';
    return null;
  }

  function startPlayerAction(actionId, targetUid) {
    const run = state.run;
    if (!run || run.phase !== 'combat' || !run.combat || state.busy || state.animating) return;
    const action = R.actions[actionId];
    if (!action) return;
    const check = E.canUseAction(run, actionId);
    if (!check.ok) {
      showToast(check.error || 'That action is not available.', true);
      sfx('error');
      return;
    }
    if (action.target === 'enemy') {
      const target = run.combat.enemies.find(function (e) { return e.uid === targetUid && e.alive; });
      if (!target) {
        showToast('Choose a target.', true);
        sfx('error');
        return;
      }
      if (action.closestOnly) {
        const closest = E.eligibleTargets(run, actionId)[0];
        if (!closest || closest.uid !== targetUid) {
          showToast('That move can only target the closest enemy.', true);
          sfx('error');
          return;
        }
      }
    } else if (action.target === 'any') {
      if (targetUid === 'player') {
        if (run.combat.player.hp <= 0) return;
      } else {
        const target = run.combat.enemies.find(function (e) { return e.uid === targetUid && e.alive; });
        if (!target) {
          showToast('Choose an enemy or yourself.', true);
          sfx('error');
          return;
        }
      }
    }
    state.selectedAction = null;
    state.animating = true;
    state.actionHint = initialActionHint(actionId);
    document.documentElement.classList.add('action-lock');
    render();
    runAsyncSafe(runPlayerAction(actionId, targetUid));
  }

  function handleUseActionClick(actionId) {
    const run = state.run;
    if (!run || run.phase !== 'combat' || !run.combat || state.busy || state.animating) return;
    const action = R.actions[actionId];
    if (!action) {
      if (actionId === 'strategies') {
        showToast('Strategies are empty for now.', true);
        sfx('error');
      }
      return;
    }
    const check = E.canUseAction(run, actionId);
    if (!check.ok) {
      showToast(check.error || 'That action is not available.', true);
      sfx('error');
      return;
    }
    const alive = run.combat.enemies.filter(function (e) { return e.alive; });
    if (!alive.length) return;
    const needsChoice = action.target === 'any' || (action.target === 'enemy' && alive.length > 1);
    if (needsChoice) {
      if (state.selectedAction === actionId) {
        state.selectedAction = null;
        sfx('select');
        render();
        return;
      }
      state.selectedAction = actionId;
      sfx('select');
      render();
      return;
    }
    startPlayerAction(actionId, alive[0].uid);
  }

  /* ------------------------------------------------------------------ */
  /* End-of-run handling                                                 */
  /* ------------------------------------------------------------------ */
  function settleEndIfNeeded() {
    const run = state.run;
    if (!run) return null;
    if (run.phase !== 'victory' && run.phase !== 'defeat') return null;
    let summary = run.summary;
    if (!run.completed) summary = E.completeRun(run, state.meta);
    state.endSummary = summary;
    state.run = null;
    state.screen = 'end';
    state.modal = null;
    state.busy = false;
    state.animating = false;
    state.selectedAction = null;
    state.actionHint = null;
    return summary;
  }

  function postAction(before) {
    const ended = settleEndIfNeeded();
    saveState();
    render();
    if (ended) {
      sfx(ended.victory ? 'win' : 'lose');
      return ended;
    }
    if (before && state.run && state.run.combat && state.run.phase === 'combat') {
      if (state.run.combat.player.hp < before.player.hp) shakeCombat();
      spawnFloaters(before);
    }
    return null;
  }

  /* ------------------------------------------------------------------ */
  /* Actions                                                            */
  /* ------------------------------------------------------------------ */
  function closeModal() {
    state.modal = null;
    render();
  }

  function openModal(modal) {
    state.modal = modal;
    render();
  }

  function confirmStartNew() {
    if (state.run) {
      state.modal = {
        type: 'confirm',
        title: 'Abandon current run?',
        text: 'Starting a new run abandons the one in progress. Any INTEL earned this run will be banked.',
        confirmLabel: 'ABANDON & START',
        onConfirm: 'newRun'
      };
      render();
    } else {
      state.screen = 'loadout';
      state.modal = null;
      render();
    }
  }

  function abandonActiveRun(nextScreen) {
    const run = state.run;
    if (!run) {
      state.screen = nextScreen || 'title';
      state.modal = null;
      render();
      return;
    }
    const summary = E.abandonRun(run, state.meta);
    state.run = null;
    state.endSummary = null;
    state.modal = null;
    state.busy = false;
    state.animating = false;
    state.selectedAction = null;
    state.actionHint = null;
    state.screen = nextScreen || 'title';
    saveState();
    render();
    showToast('Run abandoned. +' + formatIntel(summary ? summary.intel : 0) + ' INTEL banked.');
  }

  function handleTargetClick(uid) {
    const run = state.run;
    if (!run || run.phase !== 'combat' || state.busy || state.animating) return;
    const actionId = state.selectedAction;
    if (!actionId) return;
    const action = R.actions[actionId];
    if (!action) return;
    if (uid === 'player') {
      if (action.target !== 'any') return;
      startPlayerAction(actionId, 'player');
      return;
    }
    const eligible = E.eligibleTargets(run, actionId);
    if (!eligible.some(function (e) { return e.uid === uid; })) {
      if (action.closestOnly) {
        showToast('That move can only target the closest enemy.', true);
        sfx('error');
      }
      return;
    }
    const target = run.combat.enemies.find(function (e) { return e.uid === uid && e.alive; });
    if (!target) return;
    startPlayerAction(actionId, uid);
  }

  function promptReviveDecision() {
    return new Promise(function (resolve) {
      reviveDecisionResolver = resolve;
      state.modal = { type: 'revive' };
      render();
    });
  }

  async function resolvePendingRevive(run) {
    while (run && run.phase === 'combat' && run.combat && run.combat.pendingRevive) {
      const takeRevive = await promptReviveDecision();
      const res = E.resolveReviveChoice(run, takeRevive);
      if (!res.ok) {
        showToast(res.error || 'Could not resolve the revive choice.', true);
        break;
      }
      if (res.revived) {
        const hero = heroArtElement();
        if (hero) floatAt(hero, 'REVIVE', 'revive');
        sfx('card');
      }
    }
  }

  async function doEndTurn() {
    const run = state.run;
    if (!run || run.phase !== 'combat' || state.busy || state.animating) return;
    const before = captureSnapshot();
    state.selectedAction = null;
    state.actionHint = null;
    state.blockWindow = null;
    state.busy = true;
    sfx('endturn');
    render();

    let allFxEvents = [];
    let failed = false;
    try {
      await waitMs(TURN_LEAD_MS);
      if (!state.run || state.run !== run || run.phase !== 'combat') {
        state.busy = false;
        render();
        return;
      }

      E.beginEnemyTurn(run, []);
      let skippedEnemyLoop = false;
      if (run.phase === 'combat' && run.combat.pendingRevive) {
        await resolvePendingRevive(run);
        skippedEnemyLoop = true;
      }
      if (!skippedEnemyLoop && run.phase === 'combat' && !run.combat.pendingRevive) {
        const c = run.combat;
        const enemyUids = c.enemies.filter(function (e) { return e.alive; }).map(function (e) { return e.uid; });
        for (const uid of enemyUids) {
          if (run.phase !== 'combat' || !state.run || state.run !== run) break;
          const enemy = c.enemies.find(function (e) { return e.uid === uid; });
          if (!enemy || !enemy.alive) continue;
          const preview = E.enemyTurnPreview(run, uid);
          let blocked = false;
          let motion = null;
          const dots = enemy.statuses
            ? (enemy.statuses.toxin || 0) + ((enemy.statuses.poison || 0) > 0 ? 1 : 0)
            : 0;
          const willDieBeforeActing = dots >= enemy.hp;
          if (preview && preview.hasAttack && !willDieBeforeActing) {
            const attack = await beginEnemyAttackMotion(uid, preview);
            blocked = !!attack.blocked;
            motion = attack.motion || null;
          }
          if (run.phase !== 'combat' || !state.run || state.run !== run) {
            if (motion) await finishEnemyAttackMotion(motion);
            break;
          }

          const stepFx = [];
          E.enemyTurnStep(run, uid, blocked, stepFx);
          allFxEvents = allFxEvents.concat(stepFx);
          if (motion) {
            if (blocked) {
              const heroArt = heroArtElement();
              if (heroArt) floatAt(heroArt, 'BLOCKED', 'block');
            } else {
              await showAttackEvents(stepFx);
              await waitMs(ATTACK_IMPACT_HOLD_MS);
            }
            await finishEnemyAttackMotion(motion);
          } else if (stepFx.length) {
            await showAttackEvents(stepFx);
            await waitMs(ATTACK_IMPACT_HOLD_MS);
          }
          await waitMs(ATTACK_GROUP_GAP_MS);
          if (run.phase !== 'combat' || c.player.hp <= 0) break;
        }
        if (run.phase === 'combat' && c.pendingRevive) {
          await resolvePendingRevive(run);
        } else if (run.phase === 'combat' && c.player.hp > 0) {
          E.finishEnemyTurn(run);
          if (run.phase === 'combat' && c.pendingRevive) {
            await resolvePendingRevive(run);
          }
        }
      }
    } catch (err) {
      failed = true;
      console.error(err);
      showToast('Unexpected error while resolving the enemy turn.', true);
    } finally {
      state.blockWindow = null;
      state.busy = false;
    }
    state.actionHint = null;
    const adjusted = failed ? before : adjustSnapshotForAttackFx(before, allFxEvents);
    const ended = postAction(adjusted);
    if (!ended && state.run && state.run.phase === 'reward') sfx('reward');
  }

  function handleRewardGear(id) {
    const run = state.run;
    if (!run || run.phase !== 'reward' || !run.rewards) return;
    if (run.rewards.gears.indexOf(id) === -1) return;
    const pick = state.rewardPick;
    pick.gearId = pick.gearId === id ? null : id;
    pick.gearSkipped = false;
    sfx('select');
    render();
  }

  function handleClaimRewards() {
    const run = state.run;
    if (!run || run.phase !== 'reward' || !run.rewards) return;
    if (!rewardCanClaim()) return;
    const pick = state.rewardPick;
    const moveAction = run.rewards.moveId ? R.actions[run.rewards.moveId] : null;
    const res = E.claimRewards(run, {
      gearId: pick.gearId || null
    });
    if (!res.ok) {
      showToast(res.error || 'Could not claim rewards.', true);
      sfx('error');
      return;
    }
    resetRewardPick(null);
    sfx('reward');
    if (moveAction) showToast('Move card learned: ' + moveAction.name + '.');
    postAction(null);
  }

  function handleAction(action, el) {
    switch (action) {
      case 'continueRun':
        if (!state.run) return;
        state.screen = 'run';
        state.selectedAction = null;
        state.actionHint = null;
        state.busy = false;
        state.animating = false;
        state.modal = null;
        render();
        return;
      case 'startNewRun':
      case 'requestNewRun':
        sfx('click');
        confirmStartNew();
        return;
      case 'requestAbandon':
        state.modal = {
          type: 'confirm',
          title: 'Abandon this run?',
          text: 'This ends the run immediately. INTEL earned this run is banked, but the run will not count as a win.',
          confirmLabel: 'ABANDON RUN',
          onConfirm: 'abandon'
        };
        render();
        return;
      case 'confirmModal': {
        const modal = state.modal;
        if (!modal || modal.type !== 'confirm') return;
        if (modal.onConfirm === 'abandon') {
          abandonActiveRun('title');
        } else if (modal.onConfirm === 'newRun') {
          abandonActiveRun('loadout');
        }
        return;
      }
      case 'reviveSelf':
      case 'reviveBleed': {
        if (!state.modal || state.modal.type !== 'revive') return;
        const takeRevive = action === 'reviveSelf';
        const resolve = reviveDecisionResolver;
        reviveDecisionResolver = null;
        state.modal = null;
        sfx(takeRevive ? 'card' : 'click');
        if (resolve) resolve(takeRevive);
        return;
      }
      case 'closeModal':
        sfx('click');
        closeModal();
        return;
      case 'backToTitle':
        state.screen = 'title';
        state.modal = null;
        sfx('click');
        render();
        return;
      case 'endTitle':
        state.screen = 'title';
        state.endSummary = null;
        sfx('click');
        render();
        return;
      case 'endLoadout':
        state.screen = 'loadout';
        state.endSummary = null;
        sfx('click');
        render();
        return;
      case 'toggleSound':
        state.settings.sound = !state.settings.sound;
        saveState();
        render();
        if (state.settings.sound) sfx('click');
        return;
      case 'openHelp':
        openModal({ type: 'help' });
        return;
      case 'openGear':
        if (!state.run) return;
        openModal({ type: 'gear' });
        return;
      case 'openMoves':
        if (!state.run) return;
        openModal({ type: 'moves' });
        return;
      case 'openLog':
        if (!state.run || !state.run.combat) return;
        openModal({ type: 'log' });
        return;
      case 'openMenu':
        if (!state.run) return;
        openModal({ type: 'pause' });
        return;
      case 'pickClass': {
        const id = el.dataset.id;
        if (!state.meta.unlocked.includes(id)) {
          showToast('Unlock that class with INTEL first.', true);
          return;
        }
        state.loadout.classId = id;
        saveState();
        sfx('select');
        render();
        return;
      }
      case 'pickAffinity': {
        const id = el.dataset.id;
        if (!R.affinities[id]) return;
        state.loadout.affinityId = id;
        saveState();
        sfx('select');
        render();
        return;
      }
      case 'pickDoctrine': {
        const id = el.dataset.id;
        if (!R.doctrines[id]) return;
        state.loadout.doctrineId = id;
        if (R.doctrines[id].startingCard && (!state.loadout.starterCardId || R.starterCardIds.indexOf(state.loadout.starterCardId) === -1)) {
          state.loadout.starterCardId = R.starterCardIds[0];
        }
        saveState();
        sfx('select');
        render();
        return;
      }
      case 'pickStarterCard': {
        const id = el.dataset.id;
        if (!R.starterCardIds || R.starterCardIds.indexOf(id) === -1) return;
        if (state.loadout.doctrineId !== 'card_choice') return;
        state.loadout.starterCardId = id;
        saveState();
        sfx('select');
        render();
        return;
      }
      case 'unlockClass': {
        const id = el.dataset.id;
        const res = E.unlockClass(state.meta, id);
        if (!res.ok) {
          showToast(res.error || 'Could not unlock that class.', true);
          sfx('error');
          return;
        }
        state.loadout.classId = id;
        saveState();
        sfx('reward');
        render();
        showToast(R.classes[id].name + ' unlocked.');
        return;
      }
      case 'deploy': {
        const lo = state.loadout;
        if (!state.meta.unlocked.includes(lo.classId)) {
          showToast('That class is still locked.', true);
          return;
        }
        if (lo.doctrineId === 'card_choice' && (!lo.starterCardId || R.starterCardIds.indexOf(lo.starterCardId) === -1)) {
          lo.starterCardId = R.starterCardIds[0];
        }
        const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
        state.run = E.createRun({ classId: lo.classId, affinityId: lo.affinityId, doctrineId: lo.doctrineId, starterCardId: lo.starterCardId, seed: seed });
        state.screen = 'run';
        state.modal = null;
        state.selectedAction = null;
        state.actionHint = null;
        state.busy = false;
        state.animating = false;
        state.endSummary = null;
        resetRewardPick(null);
        saveState();
        sfx('start');
        render();
        return;
      }
      case 'enterNode': {
        const run = state.run;
        if (!run || run.phase !== 'map') return;
        const idx = el.dataset.idx != null ? parseInt(el.dataset.idx, 10) : 0;
        const res = E.enterNode(run, idx);
        if (!res.ok) {
          showToast(res.error || 'That route is sealed.', true);
          sfx('error');
          return;
        }
        state.selectedAction = null;
        state.actionHint = null;
        sfx(run.phase === 'combat' ? 'start' : 'click');
        postAction(null);
        return;
      }
      case 'openActionMenu': {
        const run = state.run;
        if (!run || run.phase !== 'combat' || !run.combat || state.busy || state.animating) return;
        const inCategory = R.actionsInCategory(run, el.dataset.id);
        const canUseWithoutMove = inCategory.some(function (a) { return a.usesMove === false; });
        if ((run.combat.movesThisTurn || 0) >= E.MAX_MOVES && !canUseWithoutMove) {
          showToast('You already used both moves this turn.', true);
          return;
        }
        state.selectedAction = null;
        sfx('select');
        openModal({ type: 'actionMenu', category: el.dataset.id });
        return;
      }
      case 'pickMove': {
        const id = el.dataset.id;
        const action = R.actions[id];
        if (!action) return;
        const run = state.run;
        if (!run || run.phase !== 'combat' || !run.combat) return;
        const check = E.canUseAction(run, id);
        if (!check.ok) {
          showToast(check.error || 'That move is not available.', true);
          sfx('error');
          return;
        }
        state.modal = null;
        handleUseActionClick(id);
        return;
      }
      case 'useAction':
        handleUseActionClick(el.dataset.id);
        return;
      case 'targetEnemy':
        handleTargetClick(el.dataset.uid);
        return;
      case 'targetPlayer':
        handleTargetClick('player');
        return;
      case 'endTurn':
        runAsyncSafe(doEndTurn());
        return;
      case 'rewardGear':
        handleRewardGear(el.dataset.id);
        return;
      case 'rewardSkipGear': {
        const pick = state.rewardPick;
        pick.gearSkipped = !pick.gearSkipped;
        if (pick.gearSkipped) pick.gearId = null;
        sfx('click');
        render();
        return;
      }
      case 'claimRewards':
        handleClaimRewards();
        return;
      case 'shopBuyGear': {
        const run = state.run;
        if (!run || run.phase !== 'shop') return;
        const res = E.shopBuyGear(run);
        if (!res.ok) { showToast(res.error || 'Purchase failed.', true); sfx('error'); return; }
        sfx('coin');
        postAction(null);
        return;
      }
      case 'shopHeal': {
        const run = state.run;
        if (!run || run.phase !== 'shop') return;
        const res = E.shopBuyHeal(run);
        if (!res.ok) { showToast(res.error || 'Purchase failed.', true); sfx('error'); return; }
        sfx('heal');
        postAction(null);
        return;
      }
      case 'leaveShop': {
        const run = state.run;
        if (!run || run.phase !== 'shop') return;
        const res = E.leaveShop(run);
        if (!res.ok) { showToast(res.error || 'Could not leave the market.', true); sfx('error'); return; }
        sfx('click');
        postAction(null);
        return;
      }
      case 'restHeal': {
        const run = state.run;
        if (!run || run.phase !== 'rest') return;
        const res = E.restHeal(run);
        if (!res.ok) { showToast(res.error || 'Could not rest.', true); sfx('error'); return; }
        sfx('heal');
        postAction(null);
        return;
      }
      case 'restSkip': {
        const run = state.run;
        if (!run || run.phase !== 'rest') return;
        const res = E.restSkip(run);
        if (!res.ok) { showToast(res.error || 'Could not leave.', true); sfx('error'); return; }
        sfx('click');
        postAction(null);
        return;
      }
      case 'eventChoice': {
        const run = state.run;
        if (!run || run.phase !== 'event') return;
        const idx = parseInt(el.dataset.idx, 10);
        const res = E.chooseEvent(run, idx);
        if (!res.ok) { showToast(res.error || 'That choice is not available.', true); sfx('error'); return; }
        sfx('select');
        saveState();
        render();
        return;
      }
      case 'eventContinue': {
        const run = state.run;
        if (!run || run.phase !== 'eventResult') return;
        const res = E.leaveEvent(run);
        if (!res.ok) { showToast(res.error || 'Nothing to leave.', true); sfx('error'); return; }
        sfx('click');
        postAction(null);
        return;
      }
      case 'actContinue': {
        const run = state.run;
        if (!run || run.phase !== 'actClear') return;
        const res = E.proceedActClear(run);
        if (!res.ok) { showToast(res.error || 'The next act is not ready.', true); sfx('error'); return; }
        sfx('start');
        postAction(null);
        return;
      }
      case 'gotoTitle':
        state.modal = null;
        state.screen = 'title';
        state.selectedAction = null;
        state.actionHint = null;
        state.busy = false;
        state.animating = false;
        saveState();
        render();
        return;
      default:
        return;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                             */
  /* ------------------------------------------------------------------ */
  function onClick(ev) {
    if (R.audio && typeof R.audio.unlock === 'function') {
      try { R.audio.unlock(); } catch (err) { /* ignore */ }
    }
    const reviving = !!state.modal && state.modal.type === 'revive';
    const backdrop = ev.target.closest ? ev.target.closest('.modal-backdrop') : null;
    if (backdrop && ev.target === backdrop) {
      if (reviving) return;
      closeModal();
      return;
    }
    const target = ev.target.closest ? ev.target.closest('[data-action]') : null;
    if (!target) return;
    if (target.disabled) return;
    const action = target.getAttribute('data-action');
    if (state.busy || state.animating) {
      if (!(reviving && (action === 'reviveSelf' || action === 'reviveBleed'))) return;
    }
    try {
      handleAction(action, target, ev);
    } catch (err) {
      console.error(err);
      showToast('Unexpected error. Check the console for details.', true);
      sfx('error');
    }
  }

  function onKeyDown(ev) {
    if (ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === 'Escape') {
      if (state.modal) {
        if (state.modal.type === 'revive') return;
        ev.preventDefault();
        closeModal();
        return;
      }
      if (state.screen === 'run' && state.run && state.run.phase === 'combat' && state.selectedAction) {
        state.selectedAction = null;
        render();
        ev.preventDefault();
      }
      return;
    }
    if (state.modal || state.screen !== 'run' || !state.run || state.busy || state.animating) return;
    const run = state.run;
    if (run.phase === 'combat' && (ev.key === 'e' || ev.key === 'E')) {
      ev.preventDefault();
      runAsyncSafe(doEndTurn());
    }
  }

  function onResize() {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (state.screen === 'run' && state.run && state.run.phase === 'combat' && !state.busy && !state.animating && !state.modal) render();
      else syncCombatBackdrop();
    }, 140);
  }

  function onScroll() {
    if (state.screen === 'run' && state.run && state.run.phase === 'combat') syncCombatBackdrop();
  }

  function init() {
    appEl = document.getElementById('app');
    toastEl = document.getElementById('toast');
    if (!appEl) return;
    loadState();
    saveState();
    appEl.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);
    global.addEventListener('resize', onResize);
    global.addEventListener('scroll', onScroll, { passive: true });
    render();
  }

  R.ui = { init: init, state: state, render: render };
})(typeof window !== 'undefined' ? window : globalThis);
