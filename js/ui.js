/* RECON — renderer and interaction layer. */
(function (global) {
  'use strict';
  const R = global.Recon;
  const E = R.engine;
  const U = R.util;

  const SAVE_KEY = 'recon.save.v1';
  const SAVE_VERSION = 1;
  const ROMAN = ['0', 'I', 'II', 'III'];
  const TYPE_COLORS = { attack: '#ff5d68', skill: '#41bfff', power: '#9f6bff', status: '#9a9086' };
  const TYPE_LABELS = { attack: 'ATK', skill: 'SKILL', power: 'POWER', status: 'STATUS' };
  const TYPE_ICONS = { attack: 'sword', skill: 'shield', power: 'star', status: 'info' };
  const TAG_LABELS = { normal: 'HOSTILE', elite: 'ELITE', boss: 'BOSS' };
  const KEYWORD_KEYS = Object.keys(R.keywordInfo || {}).sort(function (a, b) { return b.length - a.length; });
  const KEYWORD_RE = KEYWORD_KEYS.length
    ? new RegExp('\\b(' + KEYWORD_KEYS.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')\\b', 'gi')
    : null;
  const ICON_STROKE = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  const ATTACK_LUNGE_MS = 400;
  const ATTACK_WINDUP_MS = 1000;
  const ATTACK_RETURN_MS = 300;
  const ATTACK_HIT_GAP_MS = 85;
  const ATTACK_IMPACT_HOLD_MS = 90;
  const ATTACK_GROUP_GAP_MS = 75;
  const TURN_LEAD_MS = 220;

  const state = {
    meta: R.defaultMeta(),
    run: null,
    settings: { sound: true },
    screen: 'title',
    loadout: { classId: 'vanguard', weaponId: 'knife', doctrineId: 'breach' },
    modal: null,
    rewardPick: { ref: null, cardId: null, cardSkipped: false, gearId: null, gearSkipped: false },
    selectedCardUid: null,
    busy: false,
    animating: false,
    endSummary: null
  };

  let appEl = null;
  let toastEl = null;
  let toastTimer = null;
  let tipsEl = null;
  let tipHoverCard = null;
  let tipFocusCard = null;
  let tipCard = null;
  let lastViewKey = null;
  let resizeTimer = null;

  /* ------------------------------------------------------------------ */
  /* Icons                                                               */
  /* ------------------------------------------------------------------ */
  function svg(body, viewBox) {
    return '<svg viewBox="' + (viewBox || '0 0 24 24') + '" ' + ICON_STROKE + ' aria-hidden="true">' + body + '</svg>';
  }

  const ICONS = {
    menu: svg('<path d="M3 6h18M3 12h18M3 18h18"/>'),
    deck: svg('<rect x="6" y="4" width="11" height="15" rx="1.5"/><path d="M9 4h9v15M9 9h5M9 13h5"/>'),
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

  function keywordHTML(text) {
    const source = String(text == null ? '' : text);
    if (!KEYWORD_RE) return esc(source);
    let out = '';
    let last = 0;
    let match;
    KEYWORD_RE.lastIndex = 0;
    while ((match = KEYWORD_RE.exec(source))) {
      const word = match[1];
      const key = word.toLowerCase();
      if (!R.keywordInfo || !R.keywordInfo[key]) continue;
      out += esc(source.slice(last, match.index));
      out += '<span class="kw kw-' + esc(key) + '" data-kw="' + esc(key) + '">' + esc(word) + '</span>';
      last = match.index + word.length;
    }
    out += esc(source.slice(last));
    return out;
  }

  function keywordLabelHTML(label, key) {
    return '<span class="kw kw-' + esc(key) + '" data-kw="' + esc(key) + '">' + esc(label) + '</span>';
  }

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

  function statusPills(unit) {
    const list = E.getStatuses(unit);
    if (!list.length) return '';
    return list.map(function (s) {
      const info = R.statusInfo[s.key] || { name: s.key, debuff: false, desc: '' };
      return '<span class="status-pill ' + (info.debuff ? 'debuff' : 'buff') + '" title="' + esc(info.name) + ' — ' + esc(info.desc) + '">' + esc(info.name) + ' <b>' + s.value + '</b></span>';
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

  function typeColor(type) { return TYPE_COLORS[type] || '#8a98ad'; }
  function typeLabel(type) { return TYPE_LABELS[type] || type; }

  function cardHTML(inst, opts) {
    opts = opts || {};
    const def = R.cardData(inst.id, inst.upgraded);
    if (!def) return '';
    const rarity = R.rarityInfo[def.rarity] || { label: def.rarity, color: '#8a98ad' };
    const classes = ['card', 'type-' + def.type, 'rarity-' + def.rarity];
    if (opts.selected) classes.push('selected');
    if (opts.unplayable) classes.push('unplayable');
    if (opts.unavailable) classes.push('unavailable');
    if (opts.dim) classes.push('dim');
    if (opts.extraClass) classes.push(opts.extraClass);
    if (!opts.action) classes.push('static');
    let style = '--rc:' + rarity.color + ';--tc:' + typeColor(def.type);
    if (opts.extraStyle) style += ';' + opts.extraStyle;
    const name = esc(def.name) + (def.upgraded ? '<sup>+</sup>' : '');
    const cost = def.cost == null ? '–' : def.cost;
    const titleAttr = opts.title ? ' title="' + esc(opts.title) + '"' : '';
    const content =
      '<span class="card-cost" aria-hidden="true">' + cost + '</span>' +
      '<span class="card-type">' + ico(TYPE_ICONS[def.type] || 'info', 'ico-xs') + typeLabel(def.type) + '</span>' +
      '<span class="card-name">' + name + '</span>' +
      '<span class="card-rule"></span>' +
      '<span class="card-desc">' + keywordHTML(def.desc) + '</span>' +
      '<span class="card-foot">' +
        '<span class="rarity-dot"></span>' +
        '<span class="card-foot-text">' + esc(rarity.label) + (def.exhaust ? ' · ' + keywordLabelHTML('EXHAUST', 'exhaust') : '') +
        (opts.file ? ' · ' + esc(opts.file) : '') + '</span>' +
      '</span>';
    if (opts.action) {
      const attrs = (opts.attrs || '');
      const disabled = opts.unavailable ? ' disabled' : '';
      const pressed = opts.selected != null ? ' aria-pressed="' + (opts.selected ? 'true' : 'false') + '"' : '';
      const aria = opts.ariaLabel ? ' aria-label="' + esc(opts.ariaLabel) + '"' : '';
      return '<button type="button" class="' + classes.join(' ') + '" style="' + style + '" data-action="' + esc(opts.action) + '" ' + attrs + pressed + aria + titleAttr + disabled + '>' + content + '</button>';
    }
    return '<div class="' + classes.join(' ') + '" style="' + style + '"' + titleAttr + ' tabindex="0">' + content + '</div>';
  }

  function keywordEntriesFor(card) {
    const keys = [];
    const seen = {};
    const spans = card.querySelectorAll('.kw[data-kw]');
    for (let i = 0; i < spans.length; i++) {
      const key = spans[i].getAttribute('data-kw');
      if (!key || seen[key] || !R.keywordInfo || !R.keywordInfo[key]) continue;
      seen[key] = true;
      keys.push({ key: key, info: R.keywordInfo[key] });
    }
    return keys;
  }

  function keywordTipsHTML(entries) {
    return entries.map(function (entry) {
      return (
        '<div class="keyword-tip">' +
          '<div class="keyword-tip-name">' + esc(entry.info.label || entry.key) + '</div>' +
          '<div class="keyword-tip-desc">' + esc(entry.info.desc || '') + '</div>' +
        '</div>'
      );
    }).join('');
  }

  function hideKeywordTips() {
    if (!tipsEl) return;
    tipsEl.hidden = true;
    tipsEl.innerHTML = '';
    tipCard = null;
  }

  function positionKeywordTips() {
    if (!tipsEl || tipsEl.hidden || !tipCard || !document.documentElement.contains(tipCard)) return;
    const cardRect = tipCard.getBoundingClientRect();
    const tipRect = tipsEl.getBoundingClientRect();
    const vw = global.innerWidth || document.documentElement.clientWidth || 1000;
    const vh = global.innerHeight || document.documentElement.clientHeight || 800;
    const margin = 10;
    const gap = 12;
    let left = null;
    let top = null;
    if (cardRect.right + gap + tipRect.width <= vw - margin) {
      left = cardRect.right + gap;
      top = cardRect.top;
    } else if (cardRect.left - gap - tipRect.width >= margin) {
      left = cardRect.left - gap - tipRect.width;
      top = cardRect.top;
    } else {
      left = cardRect.left + (cardRect.width - tipRect.width) / 2;
      const aboveTop = cardRect.top - gap - tipRect.height;
      const belowTop = cardRect.bottom + gap;
      if (aboveTop >= margin) top = aboveTop;
      else if (belowTop + tipRect.height <= vh - margin) top = belowTop;
      else top = margin;
    }
    left = Math.max(margin, Math.min(left, vw - tipRect.width - margin));
    top = Math.max(margin, Math.min(top, vh - tipRect.height - margin));
    tipsEl.style.left = Math.round(left) + 'px';
    tipsEl.style.top = Math.round(top) + 'px';
  }

  function showKeywordTips(card) {
    if (!tipsEl || !card) return;
    if (tipCard === card && !tipsEl.hidden) {
      positionKeywordTips();
      return;
    }
    const entries = keywordEntriesFor(card);
    if (!entries.length) {
      hideKeywordTips();
      return;
    }
    tipsEl.innerHTML = keywordTipsHTML(entries);
    tipsEl.hidden = false;
    tipCard = card;
    positionKeywordTips();
  }

  function selectedKeywordCard() {
    if (!appEl) return null;
    const cards = appEl.querySelectorAll('.card.selected');
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      if (state.modal && !card.closest('.modal')) continue;
      return card;
    }
    return null;
  }

  function refreshKeywordTips() {
    if (!tipsEl) return;
    let card = null;
    if (tipHoverCard && document.documentElement.contains(tipHoverCard)) card = tipHoverCard;
    else if (tipFocusCard && document.documentElement.contains(tipFocusCard)) card = tipFocusCard;
    else card = selectedKeywordCard();
    if (card) showKeywordTips(card);
    else hideKeywordTips();
  }

  function resetKeywordTips() {
    tipHoverCard = null;
    tipFocusCard = null;
    hideKeywordTips();
  }

  function cardFromTarget(target) {
    return target && target.closest ? target.closest('.card') : null;
  }

  function onKeywordPointerOver(ev) {
    const card = cardFromTarget(ev.target);
    if (!card) return;
    tipHoverCard = card;
    refreshKeywordTips();
  }

  function onKeywordPointerOut(ev) {
    if (!tipHoverCard) return;
    const related = ev.relatedTarget;
    if (related && tipHoverCard.contains(related)) return;
    tipHoverCard = null;
    refreshKeywordTips();
  }

  function onKeywordFocusIn(ev) {
    const card = cardFromTarget(ev.target);
    if (!card) return;
    tipFocusCard = card;
    refreshKeywordTips();
  }

  function onKeywordFocusOut(ev) {
    if (!tipFocusCard) return;
    const related = ev.relatedTarget;
    if (related && tipFocusCard.contains(related)) return;
    tipFocusCard = null;
    refreshKeywordTips();
  }

  function onKeywordScroll() {
    if (!tipsEl || tipsEl.hidden) return;
    if (tipCard && document.documentElement.contains(tipCard)) positionKeywordTips();
    else hideKeywordTips();
  }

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

  function sortedCardInsts(insts) {
    const order = { attack: 0, skill: 1, power: 2, status: 3 };
    return insts.slice().sort(function (a, b) {
      const da = R.cardData(a.id, a.upgraded);
      const db = R.cardData(b.id, b.upgraded);
      if (!da || !db) return 0;
      return (order[da.type] - order[db.type]) ||
        ((da.cost == null ? 99 : da.cost) - (db.cost == null ? 99 : db.cost)) ||
        da.name.localeCompare(db.name);
    });
  }

  function startingDeckCounts(loadout) {
    const cls = R.classes[loadout.classId];
    const weapon = R.weapons[loadout.weaponId];
    const doctrine = R.doctrines[loadout.doctrineId];
    const counts = {};
    for (const id in cls.deck) counts[id] = (counts[id] || 0) + cls.deck[id];
    counts[weapon.card] = (counts[weapon.card] || 0) + 1;
    counts[doctrine.card] = (counts[doctrine.card] || 0) + 1;
    return counts;
  }

  function deckChipsFromCounts(counts) {
    const ids = Object.keys(counts).sort(function (a, b) {
      const da = R.cardData(a, false);
      const db = R.cardData(b, false);
      return da.name.localeCompare(db.name);
    });
    return ids.map(function (id) {
      const c = R.cardData(id, false);
      return '<span class="deck-chip">' + esc(c.name) + ' <b>×' + counts[id] + '</b></span>';
    }).join('');
  }

  /* ------------------------------------------------------------------ */
  /* Persistence                                                         */
  /* ------------------------------------------------------------------ */
  function normalizeMeta(meta) {
    const src = meta && typeof meta === 'object' ? meta : {};
    const def = R.defaultMeta();
    const out = {
      intel: Math.max(0, Math.floor(Number(src.intel) || 0)),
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
      if (saved.loadout && R.classes[saved.loadout.classId] && R.weapons[saved.loadout.weaponId] && R.doctrines[saved.loadout.doctrineId]) {
        state.loadout.classId = saved.loadout.classId;
        state.loadout.weaponId = saved.loadout.weaponId;
        state.loadout.doctrineId = saved.loadout.doctrineId;
      }
      if (saved.run && saved.run.v === 1 && R.classes[saved.run.classId] && R.weapons[saved.run.weaponId] && R.doctrines[saved.run.doctrineId] && Array.isArray(saved.run.deck) && validPhase(saved.run.phase)) {
        state.run = saved.run;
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

  function runDockItems(run) {
    return [
      { label: 'Cards', icon: 'deck', action: 'openDeck', tone: 'purple', badge: run.deck.length, title: 'Open your deck (' + run.deck.length + ' cards)' },
      { label: 'Gear', icon: 'gear', action: 'openGear', tone: 'red', title: 'View your gear' },
      { label: 'Help', icon: 'help', action: 'openHelp', tone: 'gray', title: 'Field manual' },
      { label: 'Menu', icon: 'menu', action: 'openMenu', tone: 'blue', title: 'Pause menu' }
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
      ['INTEL', state.meta.intel]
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
    const foeIds = ['trooper', 'drone', 'hound'];
    const foes = foeIds.map(function (id) {
      const def = R.enemies[id];
      return (
        '<div class="title-foe foe-' + R.sprites.enemyArt(id) + '">' +
          '<div class="title-foe-art">' + R.sprites.enemySVG(id) + '</div>' +
          '<div class="title-foe-hp"><span class="mini-hp" aria-hidden="true"><span style="width:100%"></span></span><b>' + def.hp[1] + '</b></div>' +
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
    return {
      classId: run.classId,
      hp: c ? c.player.hp : run.hp,
      maxHp: run.maxHp,
      nrg: c ? c.player.nrg : 3,
      maxNrg: c ? c.player.maxNrg : 3
    };
  }

  function runCardMeta(run) {
    const act = currentAct(run);
    if (run.combat) return act.tag + ' · ' + roomLabel(run) + ' · TURN ' + run.combat.turn;
    return act.tag + ' · ' + act.name + ' · ' + roomLabel(run);
  }

  function titleCardConfig() {
    if (state.run) return runCardConfig(state.run);
    const weapon = R.weapons[state.loadout.weaponId];
    const cls = R.classes[state.loadout.classId];
    const maxHp = cls.hp + (weapon.maxHp || 0);
    return { classId: state.loadout.classId, hp: maxHp, maxHp: maxHp, nrg: 3, maxNrg: 3 };
  }

  function playerCardHTML(cfg, opts) {
    opts = opts || {};
    const cls = R.classes[cfg.classId];
    const pct = hpPct(cfg.hp, cfg.maxHp);
    const totalPips = Math.max(cfg.maxNrg || 0, cfg.nrg || 0, 1);
    let pips = '';
    for (let i = 0; i < totalPips; i++) pips += '<span class="pc-pip' + (i < cfg.nrg ? ' filled' : '') + '"></span>';
    return (
      '<div class="player-hud' + (opts.title ? ' title-hud' : '') + '" id="player-panel">' +
        '<div class="player-card pix-checker">' +
          (opts.meta ? '<div class="pc-meta">' + esc(opts.meta) + '</div>' : '') +
          '<div class="pc-name">' + esc(cls.name) + '</div>' +
          '<div class="pc-row pc-hp-row">' +
            '<span class="pc-label">HP</span>' +
            '<span class="pc-bar' + (pct <= 35 ? ' low' : '') + '" role="img" aria-label="HP ' + cfg.hp + ' of ' + cfg.maxHp + '">' +
              '<span class="pc-bar-fill" style="width:' + pct + '%"></span><b>' + cfg.hp + ' / ' + cfg.maxHp + '</b>' +
            '</span>' +
          '</div>' +
          '<div class="pc-row">' +
            '<span class="pc-label">NRG</span>' +
            '<span class="pc-pips" aria-label="' + cfg.nrg + ' of ' + cfg.maxNrg + ' NRG">' + pips + '</span>' +
            '<span class="pc-num">' + cfg.nrg + '/' + cfg.maxNrg + '</span>' +
          '</div>' +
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
        '<span class="purse-chip" title="Intel earned this run">' + ico('intel', 'ico-sm') + '<b>' + run.intelEarned + '</b><em>INTEL</em></span>' +
        (run.combat
          ? '<button type="button" class="pix-icon-btn" data-action="openLog" aria-label="Combat log" title="Combat log">' + ico('pulse') + '</button>'
          : '') +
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
    const badges = (alive && e.block > 0 ? blockBadgeHTML(e.block, false) : '') + status;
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
            '<p class="title-kicker">AN ORIGINAL ROGUELIKE DECKBUILDER</p>' +
            '<div class="title-logo">' +
              titleSwordSVG() +
              '<h1 class="pix-logo" aria-label="RECON">RECON</h1>' +
            '</div>' +
            '<p class="title-sub">SHADOWS OF THE SPIRE</p>' +
            '<p class="title-tagline">Pick a loadout. Build a deck. Break the spire.</p>' +
            activeRunLine() +
          '</div>' +
          titleActorsHTML(classId) +
        '</main>' +
        playerCardHTML(titleCardConfig(), { title: true }) +
        '<footer class="title-footer">' +
          '<span>BUILD 1.0 // LOCAL SAVE</span>' +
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
    const weapon = R.weapons[lo.weaponId];
    const doctrine = R.doctrines[lo.doctrineId];
    const maxHp = cls.hp + (weapon.maxHp || 0);
    const counts = startingDeckCounts(lo);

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

    const weaponCards = R.weaponIds.map(function (id) {
      const w = R.weapons[id];
      const selected = lo.weaponId === id;
      const sig = R.cardData(w.card, false);
      return (
        '<div class="option-card option-compact' + (selected ? ' selected' : '') + '">' +
          '<button type="button" class="option-main" data-action="pickWeapon" data-id="' + id + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
            '<span class="option-top">' +
              '<span class="emblem" style="--cc:' + w.color + '">' + esc(w.glyph) + '</span>' +
              '<span class="option-titles"><span class="option-name">' + esc(w.name) + '</span><span class="option-role">Weapon</span></span>' +
              (selected ? '<span class="option-check">EQUIPPED</span>' : '') +
            '</span>' +
            '<span class="option-blurb">' + esc(w.bonus) + '</span>' +
            '<span class="signature-row">Signature <span class="signature-pill">' + esc(sig.name) + ' · ' + (sig.cost == null ? '—' : sig.cost) + ' NRG</span></span>' +
          '</button>' +
        '</div>'
      );
    }).join('');

    const doctrineCards = R.doctrineIds.map(function (id) {
      const d = R.doctrines[id];
      const selected = lo.doctrineId === id;
      const sig = R.cardData(d.card, false);
      return (
        '<div class="option-card option-compact' + (selected ? ' selected' : '') + '">' +
          '<button type="button" class="option-main" data-action="pickDoctrine" data-id="' + id + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
            '<span class="option-top">' +
              '<span class="emblem" style="--cc:' + d.color + '">' + esc(d.glyph) + '</span>' +
              '<span class="option-titles"><span class="option-name">' + esc(d.name) + '</span><span class="option-role">Doctrine</span></span>' +
              (selected ? '<span class="option-check">EQUIPPED</span>' : '') +
            '</span>' +
            '<span class="option-blurb">' + esc(d.bonus) + '</span>' +
            '<span class="signature-row">Signature <span class="signature-pill">' + esc(sig.name) + ' · ' + (sig.cost == null ? '—' : sig.cost) + ' NRG</span></span>' +
          '</button>' +
        '</div>'
      );
    }).join('');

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
            '<p class="lead">Choose a class, a weapon, and a doctrine. Every loadout starts with its own twelve-card deck, passive and starting protocol.</p>' +
          '</div>' +
          '<div class="loadout-grid">' +
            '<div class="loadout-main">' +
              '<section class="builder-step">' +
                '<div class="step-head"><span class="step-num">1</span><span class="step-title">Class</span><span class="step-desc">Sets your HP, passive and core cards.</span></div>' +
                '<div class="option-grid class-grid">' + classCards + '</div>' +
              '</section>' +
              '<section class="builder-step">' +
                '<div class="step-head"><span class="step-num">2</span><span class="step-title">Weapon</span><span class="step-desc">A permanent bonus plus a signature card.</span></div>' +
                '<div class="option-grid three">' + weaponCards + '</div>' +
              '</section>' +
              '<section class="builder-step">' +
                '<div class="step-head"><span class="step-num">3</span><span class="step-title">Doctrine</span><span class="step-desc">Opens each combat with an edge.</span></div>' +
                '<div class="option-grid three">' + doctrineCards + '</div>' +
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
                  '<span><b>' + maxHp + '</b>HP' + (weapon.maxHp ? ' (incl. +' + weapon.maxHp + ')' : '') + '</span>' +
                  '<span><b>3</b>NRG / turn</span>' +
                  '<span><b>5</b>cards drawn</span>' +
                '</div>' +
              '</div>' +
              '<div class="summary-block"><span class="summary-label">Passive</span><div class="summary-value"><strong>' + esc(cls.passive.name) + '</strong> — ' + esc(cls.passive.desc) + '</div></div>' +
              '<div class="summary-block"><span class="summary-label">Weapon</span><div class="summary-value"><strong>' + esc(weapon.name) + '</strong> — ' + esc(weapon.bonus) + '</div></div>' +
              '<div class="summary-block"><span class="summary-label">Doctrine</span><div class="summary-value"><strong>' + esc(doctrine.name) + '</strong> — ' + esc(doctrine.bonus) + '</div></div>' +
              '<div class="summary-block"><span class="summary-label">Starting deck · 12 cards</span><div class="deck-summary">' + deckChipsFromCounts(counts) + '</div></div>' +
              '<div class="summary-actions">' +
                '<button type="button" class="btn btn-primary btn-lg btn-block" data-action="deploy">' + ico('play') + ' DEPLOY</button>' +
                '<div class="summary-note">INTEL BANK: <strong style="color:var(--amber)">' + state.meta.intel + '</strong> — unlock Cipher and Wraith in the class list. Unlocks are permanent and saved locally.</div>' +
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
        dockHTML(runDockItems(run), 'Run menu') +
        '<div class="run-center">' + actPillHTML(run) + runTickHTML(run) + '</div>' +
        runPurseHTML(run) +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Map                                                                */
  /* ------------------------------------------------------------------ */
  function renderMap(run) {
    const act = currentAct(run);
    const map = run.map;
    const pathMap = {};
    map.path.forEach(function (p) { pathMap[p.stage] = p; });
    const stageIndex = map.stageIndex;
    let nodes = '';

    for (let s = 0; s < E.STAGES; s++) {
      const active = s === stageIndex;
      const done = s < stageIndex;
      let col = '';
      for (let k = 0; k < 2; k++) {
        const type = map.stages[s][k];
        const info = R.nodeInfo[type] || { label: type, code: '', desc: '' };
        const entry = pathMap[s];
        const visited = !!entry && entry.index === k;
        const available = active && !visited;
        const skipped = done && !visited;
        const future = !done && !active;
        const classes = ['node', 'type-' + type];
        if (available) classes.push('available');
        if (visited) classes.push('visited');
        if (skipped) classes.push('skipped');
        if (future) classes.push('future');
        col += (
          '<button type="button" class="' + classes.join(' ') + '"' +
            (available ? ' data-action="enterNode" data-idx="' + k + '"' : ' disabled') +
            ' title="' + esc(info.label + ' — ' + info.desc) + '" aria-label="' + esc(info.label) + '">' +
            '<span class="node-icon">' + nodeIcon(type) + '</span>' +
            '<span class="node-label">' + esc(info.label) + '</span>' +
            '<span class="node-code">' + esc(info.code || '') + '</span>' +
          '</button>'
        );
      }
      nodes += (
        '<div class="stage-col' + (active ? ' active' : '') + (done ? ' done' : '') + '">' +
          '<div class="stage-label"><span>' + pad2(s + 1) + '</span></div>' +
          col +
        '</div>'
      );
    }

    const bossEntry = pathMap[E.STAGES];
    const bossVisited = !!bossEntry;
    const bossAvailable = stageIndex === E.STAGES && !bossVisited;
    const bossFuture = stageIndex < E.STAGES;
    const bossClass = 'node boss' + (bossAvailable ? ' available' : '') + (bossVisited ? ' visited boss-visited' : '') + (bossFuture ? ' future' : '');
    const bossInfo = R.nodeInfo.boss;
    nodes += (
      '<div class="stage-col boss-col' + (bossAvailable ? ' active' : '') + (bossVisited ? ' done' : '') + '">' +
        '<div class="stage-label"><span>' + pad2(E.STAGES + 1) + '</span></div>' +
        '<button type="button" class="' + bossClass + '"' + (bossAvailable ? ' data-action="enterNode" data-idx="0"' : ' disabled') +
          ' title="' + esc(bossInfo.label + ' — ' + bossInfo.desc) + '" aria-label="Boss">' +
          '<span class="node-icon">' + nodeIcon('boss') + '</span>' +
          '<span class="node-label">' + esc(bossInfo.label) + '</span>' +
          '<span class="node-code">' + esc(bossInfo.code) + '</span>' +
        '</button>' +
      '</div>'
    );

    const legend = ['combat', 'elite', 'rest', 'shop', 'event', 'boss'].map(function (type) {
      const info = R.nodeInfo[type];
      return '<span class="legend-item" title="' + esc(info.desc) + '"><span class="ico ico-sm">' + nodeIcon(type) + '</span>' + esc(info.label) + '</span>';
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
      '<div class="route-wrap panel"><div class="route">' + nodes + '</div></div>' +
      '<div class="map-legend">' + legend + '</div>' +
      '<p class="map-footnote">Two routes per sector. Elite rooms drop gear; safehouses restore or upgrade; the boss waits at the end of every act.</p>'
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
      if (p.kind === 'blk') return '<span class="intent-chip blk">DEF ' + p.value + '</span>';
      if (p.kind === 'buff') return '<span class="intent-chip buff">' + esc((R.statusInfo[p.status] || { name: p.status }).name) + ' +' + p.value + '</span>';
      if (p.kind === 'debuff') return '<span class="intent-chip debuff">' + esc((R.statusInfo[p.status] || { name: p.status }).name) + ' ' + p.value + '</span>';
      if (p.kind === 'heal') return '<span class="intent-chip heal">HEAL ' + p.value + '</span>';
      return '';
    }).join(' ');
    return '<span class="intent-chip-row">' + chips + '</span>' +
      (intent.name ? '<span class="intent-name">' + esc(intent.name) + '</span>' : '');
  }

  function handOverlap(n) {
    if (n <= 1) return 0;
    if (global.innerWidth <= 760) return 0;
    const cardW = 156, gap = 8;
    const available = Math.max(360, Math.min(global.innerWidth - 90, 1430));
    const needed = n * cardW + (n - 1) * gap;
    if (needed <= available) return 0;
    return Math.min(84, Math.ceil((needed - available) / (n - 1)));
  }

  function renderCombat(run) {
    const c = run.combat;
    const p = c.player;
    const labels = enemyLabels(c);
    const selectedInst = state.selectedCardUid ? p.hand.find(function (x) { return x.uid === state.selectedCardUid; }) : null;
    const selectedDef = selectedInst ? E.getCardView(selectedInst) : null;
    const targeting = !!(selectedDef && selectedDef.target === 'enemy' && !state.busy && !state.animating);

    const enemiesHTML = c.enemies.map(function (e) {
      return foeUnitHTML(run, e, labels, targeting);
    }).join('');

    const anyPlayable = p.hand.some(function (inst) { return E.canPlayCard(run, inst.uid).ok; });
    let hint;
    if (state.busy) hint = 'Hostile action in progress…';
    else if (state.animating) hint = 'Attack in progress…';
    else if (targeting) hint = 'Select a target for <strong>' + esc(selectedDef.name) + '</strong> — choose an enemy. <span class="fineprint">Esc cancels.</span>';
    else if (!anyPlayable) hint = 'No playable cards. <strong>End your turn.</strong>';
    else hint = 'Click a card to play it. Targeting cards need an enemy. <span class="fineprint">Keys 1–9 select, E ends turn. Hover a card for keyword help.</span>';

    const n = p.hand.length;
    const overlap = handOverlap(n);
    const handHTML = p.hand.map(function (inst, i) {
      const can = E.canPlayCard(run, inst.uid);
      const def = E.getCardView(inst);
      return cardHTML(inst, {
        action: 'card',
        attrs: 'data-uid="' + inst.uid + '"',
        selected: state.selectedCardUid === inst.uid,
        unplayable: !can.ok,
        ariaLabel: def.name + (inst.upgraded ? ' plus' : '') + ', cost ' + (def.cost == null ? 'unplayable' : def.cost) + (can.ok ? '' : ', unavailable'),
        extraStyle: (i > 0 && overlap > 0) ? 'margin-left:-' + overlap + 'px' : '',
        title: can.ok ? '' : (can.error || '')
      });
    }).join('');

    return (
      '<div class="combat-stage">' +
        '<div class="stage-floor" aria-hidden="true"></div>' +
        '<div class="hero-unit" data-unit="player">' +
          heroBadgesHTML(run) +
          '<div class="hero-art">' + R.sprites.classSVG(run.classId) + '</div>' +
        '</div>' +
        '<div class="foe-side" role="group" aria-label="Enemies">' + enemiesHTML + '</div>' +
      '</div>' +
      '<div class="hand-area">' +
        '<div class="hand-hint">' + hint + '</div>' +
        '<div class="hand" aria-label="Hand of cards">' + handHTML + '</div>' +
      '</div>' +
      '<div class="combat-piles" aria-label="Card piles">' +
        '<span class="pile-chip"><em>DRAW</em><b>' + p.drawPile.length + '</b></span>' +
        '<span class="pile-chip"><em>DISCARD</em><b>' + p.discard.length + '</b></span>' +
        '<span class="pile-chip"><em>EXHAUST</em><b>' + p.exhaust.length + '</b></span>' +
      '</div>' +
      '<button type="button" class="btn btn-primary end-turn end-turn-fab" data-action="endTurn"' + ((state.busy || state.animating) ? ' disabled' : '') + '>END TURN <kbd>E</kbd></button>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Rewards                                                            */
  /* ------------------------------------------------------------------ */
  function resetRewardPick(ref) {
    state.rewardPick = { ref: ref, cardId: null, cardSkipped: false, gearId: null, gearSkipped: false };
  }

  function rewardCanClaim() {
    const rew = state.run && state.run.rewards;
    if (!rew) return false;
    const cardOk = !rew.cards.length || state.rewardPick.cardId || state.rewardPick.cardSkipped;
    const gearOk = !rew.gears.length || state.rewardPick.gearId || state.rewardPick.gearSkipped;
    return !!(cardOk && gearOk);
  }

  function renderReward(run) {
    const rew = run.rewards;
    if (!rew) return '<p class="fineprint">No rewards on record.</p>';
    if (state.rewardPick.ref !== rew) resetRewardPick(rew);
    const pick = state.rewardPick;

    const titles = { combat: 'Skirmish cleared', elite: 'Elite neutralized', boss: 'Boss down' };
    const title = titles[rew.kind] || 'Room cleared';

    const cardGroup = rew.cards.length ? (
      '<section class="reward-group">' +
        '<div class="group-head"><h3>Card reward</h3><button type="button" class="text-btn" data-action="rewardSkipCard">' + (pick.cardSkipped ? 'UNDO SKIP' : 'SKIP CARDS') + '</button></div>' +
        (pick.cardSkipped
          ? '<p class="skip-note">Card reward skipped.</p>'
          : '<div class="card-grid">' + rew.cards.map(function (id) {
              const def = R.cards[id];
              return cardHTML({ id: id, upgraded: false }, {
                action: 'rewardCard',
                attrs: 'data-id="' + id + '"',
                selected: pick.cardId === id,
                ariaLabel: 'Take ' + def.name
              });
            }).join('') + '</div>') +
      '</section>'
    ) : '';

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

    const claimable = rewardCanClaim();
    const groups = [];
    if (rew.cards.length) groups.push('card');
    if (rew.gears.length) groups.push('gear');
    const pickPhrase = groups.length > 1 ? 'Choose one card and one gear — or skip each — before claiming.'
      : groups.length === 1 ? 'Choose one ' + groups[0] + ' — or skip it — before claiming.'
      : 'Confirm to collect your rewards.';
    return (
      '<section class="reward-head">' +
        '<p class="eyebrow">REWARD</p>' +
        '<h2>' + title + '</h2>' +
        '<div class="reward-gains">' +
          '<span class="gain-chip cred">+' + rew.credits + ' CRED</span>' +
          '<span class="gain-chip intel">+' + rew.intel + ' INTEL</span>' +
          '<span class="gain-chip">' + rew.turns + ' TURN' + (rew.turns === 1 ? '' : 'S') + '</span>' +
        '</div>' +
      '</section>' +
      cardGroup + gearGroup +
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
    const cardsHTML = shop.cards.map(function (item, i) {
      const def = R.cards[item.cardId];
      const affordable = run.credits >= item.price;
      const disabled = item.sold || !affordable;
      const label = item.sold ? 'SOLD' : 'BUY — ' + item.price + ' CRED';
      return (
        '<div class="shop-item' + (item.sold ? ' sold' : '') + '">' +
          cardHTML({ id: item.cardId, upgraded: false }, { dim: item.sold }) +
          '<button type="button" class="btn btn-primary btn-sm btn-block" data-action="shopBuyCard" data-idx="' + i + '"' + (disabled ? ' disabled' : '') + ' title="' + (item.sold ? 'Sold' : (affordable ? 'Buy ' + def.name : 'Not enough CRED')) + '">' + label + '</button>' +
        '</div>'
      );
    }).join('');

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
    const eligibleUpgrade = run.deck.filter(function (c) { return !c.upgraded && R.hasPlus(c.id); }).length;
    const canRemove = !svc.remove.used && run.deck.length > 1 && run.credits >= svc.remove.price;
    const canUpgrade = !svc.upgrade.used && eligibleUpgrade > 0 && run.credits >= svc.upgrade.price;

    const servicesHTML =
      '<div class="shop-panel panel">' +
        '<h3>Field services</h3>' +
        '<div class="services">' +
          '<div class="service-row">' +
            '<div class="service-info"><span class="service-name">Patch Up</span><span class="service-desc">Restore ' + healAmount + ' HP. You are at ' + run.hp + ' / ' + run.maxHp + '.</span></div>' +
            '<button type="button" class="btn btn-ghost service-btn" data-action="shopHeal"' + (canHeal ? '' : ' disabled') + '>' + (svc.heal.used ? 'USED' : svc.heal.price + ' CRED') + '</button>' +
          '</div>' +
          '<div class="service-row">' +
            '<div class="service-info"><span class="service-name">Remove a Card</span><span class="service-desc">Permanently cut one card from your deck.</span></div>' +
            '<button type="button" class="btn btn-ghost service-btn" data-action="shopRemoveOpen"' + (canRemove ? '' : ' disabled') + '>' + (svc.remove.used ? 'USED' : svc.remove.price + ' CRED') + '</button>' +
          '</div>' +
          '<div class="service-row">' +
            '<div class="service-info"><span class="service-name">Upgrade a Card</span><span class="service-desc">' + eligibleUpgrade + ' card' + (eligibleUpgrade === 1 ? '' : 's') + ' can be upgraded.</span></div>' +
            '<button type="button" class="btn btn-ghost service-btn" data-action="shopUpgradeOpen"' + (canUpgrade ? '' : ' disabled') + '>' + (svc.upgrade.used ? 'USED' : svc.upgrade.price + ' CRED') + '</button>' +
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
          '<div class="shop-cards">' + cardsHTML + '</div>' +
        '</section>' +
        '<aside class="shop-side">' +
          '<div class="shop-panel panel"><h3>Gear</h3>' + gearHTMLPart + '</div>' +
          servicesHTML +
        '</aside>' +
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
    const eligibleUpgrade = run.deck.filter(function (c) { return !c.upgraded && R.hasPlus(c.id); }).length;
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
        '<button type="button" class="choice-card" data-action="restUpgradeOpen"' + (eligibleUpgrade ? '' : ' disabled') + '>' +
          '<span class="choice-icon">' + ico('gear') + '</span>' +
          '<span class="choice-title">Calibrate</span>' +
          '<span class="choice-desc">Permanently upgrade one card for the rest of this run.</span>' +
          '<span class="choice-meta">' + (eligibleUpgrade ? eligibleUpgrade + ' UPGRADEABLE CARD' + (eligibleUpgrade === 1 ? '' : 'S') : 'NOTHING TO UPGRADE') + '</span>' +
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
          '<div class="act-stat"><span class="hud-label">INTEL</span><b>+' + ac.intel + '</b></div>' +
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
    const weapon = R.weapons[s.weaponId];
    const doctrine = R.doctrines[s.doctrineId];
    const title = s.victory ? 'Extraction complete' : (s.abandoned ? 'Run abandoned' : 'Operative down');
    const eyebrow = s.victory ? 'MISSION COMPLETE' : 'SIGNAL LOST';
    const lead = s.victory
      ? 'The Director is down. The spire goes quiet, and for the first time in a long time, the channel is clear.'
      : 'The spire keeps its secrets. What you learned, you keep.';
    const stats = [
      ['ACTS CLEARED', s.actsCleared + ' / 3'],
      ['ROOMS CLEARED', s.roomsCleared],
      ['HOSTILES DOWN', s.enemiesKilled],
      ['CARDS PLAYED', s.cardsPlayed],
      ['DAMAGE DEALT', s.damageDealt],
      ['DAMAGE TAKEN', s.damageTaken],
      ['INTEL EARNED', '+' + s.intel, true],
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
            '<p class="fineprint" style="margin-top:12px">' + esc(cls.name) + ' · ' + esc(weapon.name) + ' · ' + esc(doctrine.name) + '</p>' +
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
  function modalWrap(title, body, size) {
    return (
      '<div class="modal-backdrop">' +
        '<div class="modal panel ' + (size || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '" tabindex="-1">' +
          '<div class="modal-head"><h2>' + esc(title) + '</h2><button type="button" class="icon-btn" data-action="closeModal" aria-label="Close">' + ico('close') + '</button></div>' +
          '<div class="modal-body">' + body + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function deckModal() {
    const run = state.run;
    if (!run) return '';
    const cls = R.classes[run.classId];
    const cards = sortedCardInsts(run.deck);
    const gearSection = run.gear.length
      ? '<h3>Gear</h3><div class="gear-grid">' + run.gear.map(function (gid) {
          const gear = R.gearById[gid];
          const spent = gear.id === 'beacon' && run.gearState && run.gearState.beacon;
          return gearHTML(gear, { spent: spent });
        }).join('') + '</div>'
      : '<p class="fineprint">No gear acquired yet.</p>';
    return modalWrap('Field Deck', '<div class="modal-deck-label"><b>' + run.deck.length + '</b> cards <span>·</span> ' + esc(cls.name) + ' / ' + esc(R.weapons[run.weaponId].name) + ' / ' + esc(R.doctrines[run.doctrineId].name) + '</div>' +
      gearSection + '<h3>Cards</h3><div class="card-grid">' + cards.map(function (inst) { return cardHTML(inst, {}); }).join('') + '</div>', 'modal-lg');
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

  function pickModal() {
    const run = state.run;
    const modal = state.modal;
    if (!run || !modal) return '';
    const isUpgrade = modal.mode === 'upgrade';
    const title = isUpgrade ? 'Choose a card to upgrade' : 'Choose a card to remove';
    let priceLine = '';
    if (modal.source === 'shop' && run.shop) {
      const svc = modal.mode === 'upgrade' ? run.shop.services.upgrade : run.shop.services.remove;
      priceLine = '<p class="fineprint" style="margin-bottom:12px">' + (modal.mode === 'upgrade' ? 'Upgrade' : 'Remove') + ' costs ' + svc.price + ' CRED. You have ' + run.credits + ' CRED.</p>';
    } else {
      priceLine = '<p class="fineprint" style="margin-bottom:12px">This upgrade is permanent for the rest of the run.</p>';
    }
    const cards = sortedCardInsts(run.deck);
    const cardsHTML = cards.map(function (inst) {
      const eligible = isUpgrade ? (!inst.upgraded && R.hasPlus(inst.id)) : true;
      return cardHTML(inst, {
        action: 'pickCard',
        attrs: 'data-uid="' + inst.uid + '"',
        unavailable: !eligible,
        ariaLabel: (isUpgrade ? 'Upgrade ' : 'Remove ') + R.cardData(inst.id, inst.upgraded).name
      });
    }).join('');
    return modalWrap(title, priceLine + '<div class="card-grid">' + cardsHTML + '</div>', 'modal-lg');
  }

  function helpModal() {
    const rules = [
      ['Turns', 'You draw five cards and get 3 NRG each turn. Click cards to play them, then end your turn. Block is removed at the start of your next turn.'],
      ['Targets', 'Attack cards need a target when more than one enemy is alive. Pick the card, then pick the enemy. AoE cards hit every enemy.'],
      ['NRG', 'Each card has an NRG cost. Some cards grant extra NRG or draw additional cards. Unspent NRG disappears at end of turn.'],
      ['Block', 'Block absorbs incoming attack damage before HP. It is removed at the start of your turn. Dexterity adds to Block gained; Frail reduces it.'],
      ['Cards', 'After every fight you choose one card from three (or four with Field Manual). Skip offers that do not fit your deck. Cards can be upgraded at safehouses and in shops.'],
      ['Deck', 'Your deck is reshuffled whenever it runs out. Attacks scale with Strength; debuffs can make enemies Vulnerable, Weak or Frail.'],
      ['Burn & Toxin', 'Burn and Toxin deal damage that ignores Block. Burn ticks at the end of the afflicted unit’s turn; Toxin ticks at the start.'],
      ['Elites & gear', 'Elite rooms are dangerous and guarantee a gear choice. Gear is passive and lasts the whole run.'],
      ['Shops & CRED', 'CRED is earned from fights and spent at Black Markets on cards, gear, healing, card removal and upgrades.'],
      ['Safehouses', 'A safehouse lets you heal 30% of max HP, upgrade one card, or move on. Only one action is allowed.'],
      ['Meta', 'INTEL earned during a run is banked when the run ends. Spend it at the loadout screen to unlock Cipher and Wraith. Unlocks persist locally.'],
      ['Bosses', 'Each act ends with a boss. Some bosses change their pattern at half HP — read the new intents and adjust.']
    ];
    const statusRules = Object.keys(R.statusInfo).map(function (key) {
      const s = R.statusInfo[key];
      return '<div class="rule"><h4>' + esc(s.name) + '</h4><p>' + esc(s.desc) + '</p></div>';
    }).join('');
    return modalWrap('Field Manual',
      '<p>RECON is a turn-based roguelike deckbuilder. Pick a class, weapon and doctrine, then cross three acts, fight through each sector and defeat the act boss. Death ends the run; INTEL is kept.</p>' +
      '<h3>Rules of engagement</h3><div class="help-rules">' + rules.map(function (r) {
        return '<div class="rule"><h4>' + esc(r[0]) + '</h4><p>' + esc(r[1]) + '</p></div>';
      }).join('') + '</div>' +
      '<h3>Status effects</h3><div class="help-rules">' + statusRules + '</div>' +
      '<p class="help-note">Powers appear as badges near your operative while a combat is in progress. Hover or tap statuses, intents, gear and powers for details, and hover or focus a card to see its keyword definitions. RECON is an original game inspired by RENPŌ’s class / weapon / affinity structure; its cards, enemies, setting and code are its own.</p>',
      'modal-lg');
  }

  function pauseModal() {
    const run = state.run;
    if (!run) return '';
    const d = (run.deck || []).length;
    const logBtn = run.combat ? '<button type="button" class="btn btn-ghost" data-action="openLog">' + ico('pulse') + ' COMBAT LOG</button>' : '';
    return modalWrap('Operational Pause',
      '<div class="pause-actions">' +
        '<button type="button" class="btn btn-primary" data-action="closeModal">RESUME RUN</button>' +
        '<button type="button" class="btn btn-ghost" data-action="openDeck">' + ico('deck') + ' VIEW DECK (' + d + ')</button>' +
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

  function renderModal() {
    if (!state.modal) return '';
    switch (state.modal.type) {
      case 'deck': return state.run ? deckModal() : '';
      case 'gear': return state.run ? gearModal() : '';
      case 'pick': return pickModal();
      case 'help': return helpModal();
      case 'pause': return state.run ? pauseModal() : '';
      case 'log': return state.run ? logModal() : '';
      case 'confirm': return confirmModal();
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
    resetKeywordTips();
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
    refreshKeywordTips();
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

  function attackTargetsForCard(run, def, targetUid) {
    const alive = run.combat.enemies.filter(function (e) { return e.alive; });
    if (!alive.length) return [];
    let targetAll = def.target === 'all';
    (def.effects || []).forEach(function (eff) {
      if (eff.op === 'dmg' && eff.target === 'all') targetAll = true;
    });
    if (targetAll) return alive;
    if (def.target === 'enemy') {
      if (targetUid) {
        const chosen = alive.find(function (e) { return e.uid === targetUid; });
        return chosen ? [chosen] : [];
      }
      return alive.length === 1 ? [alive[0]] : [];
    }
    return alive;
  }

  function attackTargetArts(enemies) {
    return enemies.map(function (e) { return attackActorDom('enemy', e.uid).art; }).filter(Boolean);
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

  function showAttackEvent(ev) {
    const anchor = attackEventAnchor(ev);
    if (anchor) {
      if (ev.hpLoss > 0) floatAt(anchor, '-' + ev.hpLoss, 'dmg');
      else if (ev.blocked > 0) floatAt(anchor, '-' + ev.blocked, 'block');
    }
    if (ev.targetKind === 'player') {
      patchPlayerHp(ev.hpAfter, ev.maxHp);
      patchBlockBadge(appEl ? appEl.querySelector('.hero-badges') : null, ev.blockAfter);
    } else {
      patchEnemyHp(ev.targetUid, ev.hpAfter, ev.maxHp);
      const unit = foeElement(ev.targetUid);
      patchBlockBadge(unit ? unit.querySelector('.foe-status') : null, ev.blockAfter);
    }
    if (anchor) pulseHit(anchor);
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
        adjusted.player.hp -= ev.hpLoss;
      } else {
        const enemy = adjusted.enemies.find(function (e) { return e.uid === ev.targetUid; });
        if (enemy) enemy.hp -= ev.hpLoss;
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
    state.selectedCardUid = null;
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
    state.selectedCardUid = null;
    state.screen = nextScreen || 'title';
    saveState();
    render();
    showToast('Run abandoned. +' + (summary ? summary.intel : 0) + ' INTEL banked.');
  }

  function handleCardClick(uid) {
    const run = state.run;
    if (!run || run.phase !== 'combat' || state.busy || state.animating) return;
    const c = run.combat;
    const inst = c.player.hand.find(function (x) { return x.uid === uid; });
    if (!inst) return;
    const check = E.canPlayCard(run, uid);
    if (!check.ok) {
      showToast(check.error || 'Cannot play that card.', true);
      sfx('error');
      return;
    }
    const def = E.getCardView(inst);
    if (def.target === 'enemy') {
      const alive = c.enemies.filter(function (e) { return e.alive; });
      if (!alive.length) return;
      if (alive.length === 1) {
        playCardTo(uid, alive[0].uid);
        return;
      }
      if (state.selectedCardUid === uid) {
        state.selectedCardUid = null;
        render();
        return;
      }
      state.selectedCardUid = uid;
      sfx('select');
      render();
      return;
    }
    playCardTo(uid, null);
  }

  function playCardTo(uid, targetUid) {
    const run = state.run;
    if (!run || run.phase !== 'combat' || state.busy || state.animating) return;
    const inst = run.combat.player.hand.find(function (x) { return x.uid === uid; });
    if (!inst) return;
    const def = E.getCardView(inst);
    if (def.type === 'attack') {
      runAsyncSafe(playAttackCard(run, uid, targetUid, def));
      return;
    }
    const before = captureSnapshot();
    const res = E.playCard(run, uid, targetUid);
    if (!res.ok) {
      showToast(res.error || 'That card did not resolve.', true);
      sfx('error');
      return;
    }
    state.selectedCardUid = null;
    sfx(def.type === 'power' ? 'power' : 'card');
    const ended = postAction(before);
    if (!ended && state.run && state.run.phase === 'reward') sfx('reward');
  }

  async function playAttackCard(run, uid, targetUid, def) {
    const check = E.canPlayCard(run, uid);
    if (!check.ok) {
      showToast(check.error || 'Cannot play that card.', true);
      sfx('error');
      return;
    }
    if (def.target === 'enemy' && !targetUid) {
      const alive = run.combat.enemies.filter(function (e) { return e.alive; });
      if (alive.length === 1) targetUid = alive[0].uid;
      else {
        showToast('Choose a target.', true);
        sfx('error');
        return;
      }
    }

    const before = captureSnapshot();
    state.selectedCardUid = null;
    state.animating = true;
    render();

    let lunge = null;
    let fxEvents = [];
    let result = { ok: false };
    let failed = false;
    try {
      const targetEls = attackTargetArts(attackTargetsForCard(run, def, targetUid));
      lunge = beginLunge('player', 'player', targetEls);
      sfx('attack');
      if (lunge.moved) await waitMs(ATTACK_LUNGE_MS);
      stopWalking(lunge);
      if (lunge.targetEl) await waitMs(ATTACK_WINDUP_MS);
      result = E.playCard(run, uid, targetUid, fxEvents);
      if (!result.ok) {
        showToast(result.error || 'That card did not resolve.', true);
        sfx('error');
      } else {
        await showAttackEvents(fxEvents);
        if (fxEvents.length) await waitMs(ATTACK_IMPACT_HOLD_MS);
      }
    } catch (err) {
      failed = true;
      console.error(err);
      showToast('Unexpected error while resolving that attack.', true);
      sfx('error');
    } finally {
      await finishLunge(lunge);
      state.animating = false;
    }

    if (!result.ok) {
      render();
      return;
    }
    const adjusted = failed ? before : adjustSnapshotForAttackFx(before, fxEvents);
    const ended = postAction(adjusted);
    if (!ended && state.run && state.run.phase === 'reward') sfx('reward');
  }

  function handleTargetClick(uid) {
    const run = state.run;
    if (!run || run.phase !== 'combat' || state.busy || state.animating) return;
    if (!state.selectedCardUid) return;
    const alive = run.combat.enemies.find(function (e) { return e.uid === uid && e.alive; });
    if (!alive) return;
    playCardTo(state.selectedCardUid, uid);
  }

  async function doEndTurn() {
    const run = state.run;
    if (!run || run.phase !== 'combat' || state.busy || state.animating) return;
    const before = captureSnapshot();
    state.selectedCardUid = null;
    state.busy = true;
    sfx('endturn');
    render();

    let fxEvents = [];
    let failed = false;
    try {
      await waitMs(TURN_LEAD_MS);
      if (!state.run || state.run.phase !== 'combat') {
        state.busy = false;
        render();
        return;
      }
      try {
        E.endTurn(state.run, fxEvents);
      } catch (err) {
        failed = true;
        console.error(err);
        showToast('Unexpected error while resolving the enemy turn.', true);
      }
      if (!failed) await animateEnemyTurnFx(fxEvents);
    } catch (err) {
      failed = true;
      console.error(err);
      showToast('Unexpected error while resolving the enemy turn.', true);
    } finally {
      state.busy = false;
    }
    const adjusted = failed ? before : adjustSnapshotForAttackFx(before, fxEvents);
    const ended = postAction(adjusted);
    if (!ended && state.run && state.run.phase === 'reward') sfx('reward');
  }

  function openUpgradePicker(source) {
    const run = state.run;
    if (!run) return;
    if (source === 'shop') {
      const svc = run.shop && run.shop.services.upgrade;
      if (!svc || svc.used || run.credits < svc.price) {
        showToast('That service is not available.', true);
        sfx('error');
        return;
      }
    }
    const eligible = run.deck.some(function (c) { return !c.upgraded && R.hasPlus(c.id); });
    if (!eligible) {
      showToast('Nothing in your deck can be upgraded.', true);
      sfx('error');
      return;
    }
    state.modal = { type: 'pick', mode: 'upgrade', source: source === 'shop' ? 'shop' : 'rest' };
    sfx('select');
    render();
  }

  function openRemovePicker() {
    const run = state.run;
    if (!run) return;
    const svc = run.shop && run.shop.services.remove;
    if (!svc || svc.used || run.credits < svc.price || run.deck.length <= 1) {
      showToast('That service is not available.', true);
      sfx('error');
      return;
    }
    state.modal = { type: 'pick', mode: 'remove', source: 'shop' };
    sfx('select');
    render();
  }

  function handlePickCard(uid) {
    const run = state.run;
    const modal = state.modal;
    if (!run || !modal || modal.type !== 'pick') return;
    let res;
    if (modal.mode === 'upgrade') {
      res = modal.source === 'rest' ? E.restUpgrade(run, uid) : E.shopBuyUpgrade(run, uid);
    } else {
      res = E.shopBuyRemove(run, uid);
    }
    if (!res.ok) {
      showToast(res.error || 'That choice is not available.', true);
      sfx('error');
      return;
    }
    state.modal = null;
    sfx(modal.mode === 'upgrade' ? 'upgrade' : 'coin');
    postAction(null);
  }

  function handleRewardCard(id) {
    const run = state.run;
    if (!run || run.phase !== 'reward' || !run.rewards) return;
    if (run.rewards.cards.indexOf(id) === -1) return;
    const pick = state.rewardPick;
    pick.cardId = pick.cardId === id ? null : id;
    pick.cardSkipped = false;
    sfx('select');
    render();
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
    const res = E.claimRewards(run, {
      cardId: pick.cardId || null,
      gearId: pick.gearId || null
    });
    if (!res.ok) {
      showToast(res.error || 'Could not claim rewards.', true);
      sfx('error');
      return;
    }
    resetRewardPick(null);
    sfx('reward');
    postAction(null);
  }

  function handleAction(action, el) {
    switch (action) {
      case 'continueRun':
        if (!state.run) return;
        state.screen = 'run';
        state.selectedCardUid = null;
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
      case 'openDeck':
        if (!state.run) return;
        openModal({ type: 'deck' });
        return;
      case 'openGear':
        if (!state.run) return;
        openModal({ type: 'gear' });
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
      case 'pickWeapon':
        state.loadout.weaponId = el.dataset.id;
        saveState();
        sfx('select');
        render();
        return;
      case 'pickDoctrine':
        state.loadout.doctrineId = el.dataset.id;
        saveState();
        sfx('select');
        render();
        return;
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
        const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
        state.run = E.createRun({ classId: lo.classId, weaponId: lo.weaponId, doctrineId: lo.doctrineId, seed: seed });
        state.screen = 'run';
        state.modal = null;
        state.selectedCardUid = null;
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
        state.selectedCardUid = null;
        sfx(run.phase === 'combat' ? 'start' : 'click');
        postAction(null);
        return;
      }
      case 'card':
        sfx('click');
        handleCardClick(el.dataset.uid);
        return;
      case 'targetEnemy':
        handleTargetClick(el.dataset.uid);
        return;
      case 'endTurn':
        runAsyncSafe(doEndTurn());
        return;
      case 'rewardCard':
        handleRewardCard(el.dataset.id);
        return;
      case 'rewardGear':
        handleRewardGear(el.dataset.id);
        return;
      case 'rewardSkipCard': {
        const pick = state.rewardPick;
        pick.cardSkipped = !pick.cardSkipped;
        if (pick.cardSkipped) pick.cardId = null;
        sfx('click');
        render();
        return;
      }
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
      case 'shopBuyCard': {
        const run = state.run;
        if (!run || run.phase !== 'shop') return;
        const idx = parseInt(el.dataset.idx, 10);
        const res = E.shopBuyCard(run, idx);
        if (!res.ok) { showToast(res.error || 'Purchase failed.', true); sfx('error'); return; }
        sfx('coin');
        postAction(null);
        return;
      }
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
      case 'shopRemoveOpen':
        openRemovePicker();
        return;
      case 'shopUpgradeOpen':
        openUpgradePicker('shop');
        return;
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
      case 'restUpgradeOpen':
        openUpgradePicker('rest');
        return;
      case 'restSkip': {
        const run = state.run;
        if (!run || run.phase !== 'rest') return;
        const res = E.restSkip(run);
        if (!res.ok) { showToast(res.error || 'Could not leave.', true); sfx('error'); return; }
        sfx('click');
        postAction(null);
        return;
      }
      case 'pickCard':
        handlePickCard(el.dataset.uid);
        return;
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
        state.selectedCardUid = null;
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
    const backdrop = ev.target.closest ? ev.target.closest('.modal-backdrop') : null;
    if (backdrop && ev.target === backdrop) {
      closeModal();
      return;
    }
    const target = ev.target.closest ? ev.target.closest('[data-action]') : null;
    if (!target) return;
    if (target.disabled) return;
    const action = target.getAttribute('data-action');
    if (state.busy || state.animating) return;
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
        ev.preventDefault();
        closeModal();
        return;
      }
      if (state.screen === 'run' && state.run && state.run.phase === 'combat' && state.selectedCardUid) {
        state.selectedCardUid = null;
        render();
        ev.preventDefault();
      }
      return;
    }
    if (state.modal || state.screen !== 'run' || !state.run || state.busy || state.animating) return;
    const run = state.run;
    if (run.phase === 'combat') {
      if (ev.key === 'e' || ev.key === 'E') {
        ev.preventDefault();
        runAsyncSafe(doEndTurn());
        return;
      }
      if (ev.key === 'd' || ev.key === 'D') {
        ev.preventDefault();
        openModal({ type: 'deck' });
        return;
      }
      if (/^[0-9]$/.test(ev.key)) {
        const idx = ev.key === '0' ? 9 : parseInt(ev.key, 10) - 1;
        const inst = run.combat.player.hand[idx];
        if (inst) {
          ev.preventDefault();
          sfx('click');
          handleCardClick(inst.uid);
        }
      }
    } else if (ev.key === 'd' || ev.key === 'D') {
      ev.preventDefault();
      openModal({ type: 'deck' });
    }
  }

  function onResize() {
    if (tipsEl && !tipsEl.hidden) hideKeywordTips();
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
    tipsEl = document.getElementById('keyword-tips');
    if (!appEl) return;
    loadState();
    saveState();
    appEl.addEventListener('click', onClick);
    appEl.addEventListener('pointerover', onKeywordPointerOver);
    appEl.addEventListener('pointerout', onKeywordPointerOut);
    appEl.addEventListener('focusin', onKeywordFocusIn);
    appEl.addEventListener('focusout', onKeywordFocusOut);
    document.addEventListener('scroll', onKeywordScroll, true);
    document.addEventListener('keydown', onKeyDown);
    global.addEventListener('resize', onResize);
    global.addEventListener('scroll', onScroll, { passive: true });
    render();
  }

  R.ui = { init: init, state: state, render: render };
})(typeof window !== 'undefined' ? window : globalThis);
