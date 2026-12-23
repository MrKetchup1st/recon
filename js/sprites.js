/* RECON — original blocky sprite art.
 * Every sprite is generated from inline SVG rectangles; there are no image assets.
 */
(function (global) {
  'use strict';
  const R = (global.Recon = global.Recon || {});
  const OUT = '#2d2431';
  const INK = '#211b29';
  const CREAM = '#fff5d8';
  const WHITE = '#fffdf2';

  function clamp(v) { return Math.max(0, Math.min(255, Math.round(v))); }
  function parseHex(hex) {
    let h = String(hex || '#888888').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) h = '888888';
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function mix(hex, target, amount) {
    const c = parseHex(hex);
    const t = target;
    return '#' + [0, 1, 2].map(function (i) { return clamp(c[i] + (t[i] - c[i]) * amount).toString(16).padStart(2, '0'); }).join('');
  }
  function lighten(hex, amount) { return mix(hex, [255, 255, 255], amount); }
  function darken(hex, amount) { return mix(hex, [24, 16, 30], amount); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  function rect(x, y, w, h, fill, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>';
  }
  function part(x, y, w, h, fill, sw) {
    return rect(x, y, w, h, fill, 'stroke="' + OUT + '" stroke-width="' + (sw || 3) + '" rx="2"');
  }
  function shade(x, y, w, h, color) { return rect(x, y, w, h, color); }
  function dots(points, color) {
    return points.map(function (p) { return rect(p[0], p[1], 4, 4, color); }).join('');
  }
  function svg(viewBox, inner, cls) {
    return '<svg class="pixel-sprite ' + (cls || '') + '" xmlns="http://www.w3.org/2000/svg" viewBox="' + viewBox + '" preserveAspectRatio="xMidYMax meet" shape-rendering="crispEdges" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }

  /* ------------------------------------------------------------------ */
  /* Humanoid parts                                                      */
  /* ------------------------------------------------------------------ */
  function humanoidParts(p) {
    let s = '';
    // cloak behind the body
    if (p.cloak) {
      s += '<path d="M16 36 L84 36 L92 108 L8 108 Z" fill="' + p.cloak + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>';
      s += shade(18, 44, 6, 52, lighten(p.cloak, 0.12));
    }
    // legs and boots
    s += part(26, 76, 18, 32, p.pants);
    s += part(52, 76, 18, 32, p.pants);
    s += shade(29, 80, 4, 20, lighten(p.pants, 0.2));
    s += shade(55, 80, 4, 20, lighten(p.pants, 0.2));
    s += part(23, 98, 24, 12, p.boots);
    s += part(49, 98, 24, 12, p.boots);
    s += shade(26, 100, 10, 4, lighten(p.boots, 0.28));
    s += shade(52, 100, 10, 4, lighten(p.boots, 0.28));
    // arms
    s += part(2, 42, 16, 38, p.main);
    s += part(78, 42, 16, 38, p.main);
    s += shade(5, 45, 4, 26, p.light);
    s += shade(81, 45, 4, 26, p.light);
    s += part(1, 70, 18, 12, p.cuff || p.dark);
    s += part(77, 70, 18, 12, p.cuff || p.dark);
    // torso
    s += part(22, 34, 52, 44, p.main);
    s += shade(25, 37, 8, 36, p.light);
    s += shade(67, 37, 4, 36, p.dark);
    // belt
    s += part(22, 68, 52, 10, p.belt || p.dark);
    s += shade(26, 70, 10, 4, p.light);
    // chest emblem / plate
    if (p.chest) s += p.chest;
    // shoulders
    if (p.shoulders) {
      s += part(10, 30, 16, 14, p.shoulders);
      s += part(70, 30, 16, 14, p.shoulders);
      s += shade(13, 32, 7, 4, lighten(p.shoulders, 0.25));
      s += shade(73, 32, 7, 4, lighten(p.shoulders, 0.25));
    }
    // neck
    s += part(40, 30, 16, 8, p.dark);
    // head
    s += part(30, 5, 36, 30, p.head || p.main);
    s += shade(34, 8, 12, 4, p.headLight || p.light);
    s += shade(59, 8, 4, 22, p.headDark || p.dark);
    if (p.headDetail) s += p.headDetail;
    return s;
  }

  function visorEyes(y, color, glow) {
    return part(36, y, 24, 10, color) +
      rect(39, y + 3, 6, 4, glow) + rect(51, y + 3, 6, 4, glow);
  }

  /* ------------------------------------------------------------------ */
  /* Player classes                                                      */
  /* ------------------------------------------------------------------ */
  function hero(classId) {
    const css = R.classes[classId] || R.classes.vanguard;
    const c = css.color;
    const light = lighten(c, 0.28);
    const dark = darken(c, 0.28);
    let extra = '';
    let opts;
    if (classId === 'vanguard') {
      opts = {
        main: c, light: light, dark: dark, pants: '#3d4863', boots: '#252d40', belt: '#5d4520', cuff: '#25304a',
        head: c, headLight: light, headDark: dark, shoulders: lighten(c, 0.15),
        chest: part(44, 46, 8, 12, '#4fe3d0') + shade(46, 48, 4, 3, '#e9fffb') +
          shade(26, 46, 4, 20, '#ffe38a'),
        headDetail: part(34, 13, 28, 14, '#1a2231') +
          rect(37, 17, 22, 5, '#4fe3d0') + rect(41, 18, 14, 2, '#e9fffc') +
          part(24, 16, 6, 14, c) + part(66, 16, 6, 14, c)
      };
      extra += part(0, 54, 26, 38, '#31405d') +
        part(4, 59, 18, 28, '#4fe3d0') +
        shade(7, 62, 5, 20, '#d5fffb') +
        part(10, 68, 6, 12, '#fff4c0');
    } else if (classId === 'ghost') {
      opts = {
        main: '#2b7f7a', light: '#68d8cf', dark: '#163f42', pants: '#20353b', boots: '#14272c',
        belt: '#1a3236', cuff: '#15363a', head: '#1c3f43', headLight: '#2c5b60', headDark: '#122d31',
        cloak: '#16383c',
        chest: rect(42, 50, 12, 8, c) + rect(45, 46, 6, 16, c) + rect(46, 47, 4, 6, '#f1fffc'),
        headDetail: part(34, 14, 28, 16, '#0b1418') +
          rect(38, 20, 6, 4, '#9bfff2') + rect(52, 20, 6, 4, '#9bfff2') +
          part(24, 8, 6, 18, '#1c3f43') + part(66, 8, 6, 18, '#1c3f43')
      };
      extra += part(82, 30, 6, 38, '#e4eef3') + // blade
        part(80, 58, 10, 6, '#c89a45') + part(81, 64, 8, 8, '#26363a');
    } else if (classId === 'cipher') {
      opts = {
        main: c, light: lighten(c, 0.4), dark: '#2c6f9e', pants: '#22324d', boots: '#18243a',
        belt: '#2a4a6d', cuff: '#1f3856', head: c, headLight: lighten(c, 0.4), headDark: '#2f6f9c',
        shoulders: '#b9edff',
        chest: part(43, 44, 10, 14, '#263d5a') +
          rect(46, 47, 4, 8, '#f6fff2') + rect(43, 49, 10, 4, '#f6fff2') +
          part(20, 38, 6, 24, '#4e9bc5'),
        headDetail: part(35, 13, 26, 14, '#101c2e') +
          rect(40, 17, 16, 6, '#f4fffb') + rect(49, 18, 4, 4, '#2d7ea8') +
          part(52, 0, 4, 10, '#2f6f9c') + rect(53, 0, 4, 4, '#fff1a8')
      };
      extra += part(80, 20, 10, 10, '#d6fbff') + part(84, 24, 4, 4, '#4b9bc8') +
        rect(82, 22, 4, 4, '#ffffff');
    } else {
      opts = {
        main: '#6f4bb3', light: c, dark: '#3b2765', pants: '#2c2340', boots: '#1e1830',
        belt: '#2b2144', cuff: '#241c3b', head: '#4f3686', headLight: c, headDark: '#322252',
        cloak: '#2b1f47',
        chest: part(43, 46, 10, 12, c) + rect(45, 48, 6, 8, '#fff2bd') + rect(46, 56, 4, 4, '#ffb45e'),
        headDetail: part(34, 13, 28, 16, '#171022') +
          rect(38, 19, 6, 4, '#fff2bd') + rect(52, 19, 6, 4, '#fff2bd') +
          part(24, 9, 6, 16, '#4f3686') + part(66, 9, 6, 16, '#4f3686')
      };
      extra += part(82, 34, 6, 20, '#d8c6ff') + part(79, 46, 12, 6, '#fff2bd') +
        rect(52, -2, 4, 6, '#ffe9a8');
    }
    let inner = humanoidParts(opts) + extra;
    // A little chest glint
    inner += dots([[48, 40]], WHITE);
    return svg('0 0 100 112', inner, 'sprite-hero sprite-' + classId);
  }

  /* ------------------------------------------------------------------ */
  /* Enemy humanoids                                                     */
  /* ------------------------------------------------------------------ */
  function humanoidTrooper(def, variant) {
    const c = def.color;
    const light = lighten(c, 0.32);
    const dark = darken(c, 0.3);
    const pants = darken(c, 0.55);
    const boots = darken(c, 0.65);
    const opts = {
      main: c, light: light, dark: dark, pants: pants, boots: boots, belt: darken(c, 0.45), cuff: dark,
      head: c, headLight: light, headDark: dark, shoulders: lighten(c, 0.15),
      chest: part(44, 44, 8, 14, dark) + rect(46, 47, 4, 8, lighten(c, 0.55)) +
        part(27, 48, 5, 14, light),
      headDetail: part(34, 13, 28, 14, '#171b29') +
        rect(37, 17, 22, 5, lighten(c, 0.65)) + rect(42, 18, 12, 2, '#ffffff') +
        part(24, 16, 6, 14, c) + part(66, 16, 6, 14, c)
    };
    let extra = '';
    if (variant === 'riot') {
      extra += part(0, 54, 26, 38, '#51462f') +
        part(4, 58, 18, 30, '#ffd76a') +
        shade(7, 61, 5, 22, '#fff2bd') + rect(10, 69, 6, 8, '#5b4a2e');
    } else if (variant === 'captain') {
      opts.headDetail = part(34, 13, 28, 14, '#171b29') +
        rect(37, 17, 22, 5, '#ffe28a') + rect(42, 18, 12, 2, '#ffffff') +
        part(30, 0, 36, 12, '#3c2f30') + rect(34, 3, 28, 4, '#ffc64d') +
        part(52, 2, 8, 6, '#ffe68c');
      extra += part(82, 32, 6, 28, '#c7b28a') + part(80, 50, 10, 8, '#ffe28a');
    } else if (variant === 'shock') {
      extra += part(82, 34, 8, 6, '#d4fff6') + rect(84, 36, 4, 2, '#ffffff') +
        rect(77, 28, 4, 10, '#fff2a8') + rect(72, 24, 10, 4, '#fff2a8');
    } else if (variant === 'praetorian') {
      opts.shoulders = '#ffe28a';
      extra += part(80, 24, 6, 42, '#f2e9d8') + part(78, 58, 10, 8, '#c89a45') +
        part(87, 30, 4, 4, '#fff6c8');
      opts.chest = part(41, 40, 16, 18, '#3d3240') + rect(46, 45, 6, 8, '#ffd76a') + rect(43, 47, 12, 4, '#ffd76a');
    } else if (variant === 'trooper') {
      extra += part(82, 56, 14, 6, '#3f3a48') + rect(86, 58, 10, 2, '#f5d58a') +
        part(82, 52, 6, 8, '#5a4a3e');
    }
    return svg('0 0 100 112', humanoidParts(opts) + extra, 'sprite-foe');
  }

  function assassin(def) {
    const c = def.color;
    const dark = darken(c, 0.55);
    const light = lighten(c, 0.25);
    const opts = {
      main: dark, light: darken(c, 0.25), dark: darken(c, 0.7), pants: darken(c, 0.68), boots: darken(c, 0.76),
      belt: darken(c, 0.5), cuff: darken(c, 0.62), head: dark, headLight: c, headDark: darken(c, 0.6),
      cloak: darken(c, 0.45),
      chest: rect(44, 49, 8, 10, c) + rect(46, 51, 4, 6, '#fff4c0'),
      headDetail: part(34, 13, 28, 14, '#0d111b') +
        rect(38, 18, 6, 4, c) + rect(52, 18, 6, 4, c) +
        part(24, 9, 6, 16, dark) + part(66, 9, 6, 16, dark)
    };
    const extra = part(82, 29, 5, 34, '#e6eef4') + part(80, 57, 10, 6, '#6a5a7b') +
      rect(82, 70, 8, 8, '#4a4358');
    return svg('0 0 100 112', humanoidParts(opts) + extra, 'sprite-foe');
  }

  /* ------------------------------------------------------------------ */
  /* Non-humanoid enemies                                                */
  /* ------------------------------------------------------------------ */
  function drone(def, big) {
    const c = def.color;
    const light = lighten(c, 0.35);
    const dark = darken(c, 0.32);
    const s =
      // side fins
      part(6, 28, 16, 18, dark) + part(62, 28, 16, 18, dark) +
      part(10, 32, 8, 6, c) + part(66, 32, 8, 6, c) +
      // antenna
      part(39, 2, 4, 14, dark) + rect(39, 0, 4, 5, '#fff2a8') +
      // body
      part(20, 16, 44, 44, c) +
      shade(24, 20, 8, 26, light) + shade(56, 20, 5, 34, dark) +
      // eye
      part(31, 27, 22, 18, '#151c2a') +
      rect(35, 31, 14, 10, lighten(c, 0.6)) + rect(39, 34, 6, 4, '#ffffff') +
      // mouth panel
      part(30, 48, 24, 6, dark) + rect(34, 50, 16, 2, '#ffe6a6') +
      // thrusters
      part(24, 60, 10, 6, dark) + part(50, 60, 10, 6, dark) +
      rect(27, 66, 4, 6, '#ffdf8a') + rect(53, 66, 4, 6, '#ffdf8a') +
      (big ? part(20, 8, 44, 6, dark) + part(34, 4, 16, 6, light) : '');
    return svg('0 0 84 78', s, 'sprite-foe sprite-drone');
  }

  function hound(def) {
    const c = def.color;
    const light = lighten(c, 0.35);
    const dark = darken(c, 0.34);
    const belly = '#f4e5c4';
    const s =
      // tail
      '<path d="M86 31 L108 18 L110 28 L90 42 Z" fill="' + c + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
      // back legs
      part(74, 48, 10, 22, dark) + part(88, 48, 10, 22, dark) +
      part(72, 64, 14, 8, darken(c, 0.55)) + part(86, 64, 14, 8, darken(c, 0.55)) +
      // body
      part(34, 26, 56, 28, c) +
      shade(38, 30, 42, 8, light) + shade(38, 46, 48, 4, dark) +
      part(38, 50, 42, 6, belly) +
      // front legs
      part(38, 48, 10, 24, dark) + part(54, 48, 10, 24, dark) +
      part(36, 66, 14, 8, darken(c, 0.55)) + part(52, 66, 14, 8, darken(c, 0.55)) +
      // head
      part(8, 20, 28, 26, c) +
      part(0, 31, 14, 12, c) +
      rect(2, 34, 8, 5, dark) +
      shade(11, 23, 12, 4, light) +
      // ear
      '<path d="M22 8 L34 18 L26 30 L18 20 Z" fill="' + dark + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
      // eye
      part(16, 27, 10, 8, '#141a26') + rect(19, 29, 4, 4, lighten(c, 0.65)) +
      // collar
      part(30, 34, 8, 10, darken(c, 0.45)) + rect(32, 36, 4, 4, '#ffe38a');
    return svg('0 0 112 78', s, 'sprite-foe sprite-hound');
  }

  function mech(def) {
    const c = def.color;
    const light = lighten(c, 0.34);
    const dark = darken(c, 0.34);
    const metal = '#4a4353';
    const s =
      // back pistons
      part(42, 20, 10, 30, metal) + part(68, 20, 10, 30, metal) +
      // legs
      part(38, 94, 22, 38, py(dark, 0.15)) + part(70, 94, 22, 38, py(dark, 0.15)) +
      part(34, 120, 30, 12, darken(c, 0.45)) + part(68, 120, 30, 12, darken(c, 0.45)) +
      // arms
      part(6, 48, 24, 48, dark) + part(90, 48, 24, 48, dark) +
      part(10, 52, 10, 34, c) + part(96, 52, 10, 34, c) +
      part(0, 88, 32, 14, darken(c, 0.45)) + part(88, 88, 32, 14, darken(c, 0.45)) +
      // shoulders
      part(10, 30, 32, 24, c) + part(78, 30, 32, 24, c) +
      shade(14, 33, 14, 5, light) + shade(82, 33, 14, 5, light) +
      // torso
      part(32, 38, 56, 60, c) +
      shade(36, 42, 10, 42, light) + shade(77, 46, 6, 46, dark) +
      part(40, 82, 40, 12, darken(c, 0.45)) +
      // chest core
      part(46, 54, 28, 24, '#242231') +
      rect(51, 59, 18, 14, lighten(c, 0.55)) + rect(56, 62, 8, 8, '#ffffff') +
      // head
      part(44, 10, 32, 26, dark) +
      part(48, 14, 24, 12, '#161b28') +
      rect(52, 17, 6, 4, lighten(c, 0.6)) + rect(62, 17, 6, 4, lighten(c, 0.6)) +
      part(54, 0, 12, 12, c) +
      rect(58, 22, 4, 6, '#ffe58a');
    return svg('0 0 122 134', s, 'sprite-foe sprite-mech');
  }
  function py(hex, amt) { return darken(hex, amt); }

  function turret(def) {
    const c = def.color;
    const light = lighten(c, 0.35);
    const dark = darken(c, 0.36);
    const s =
      // base
      part(18, 68, 48, 16, '#4b4656') +
      part(22, 60, 40, 14, dark) +
      part(26, 64, 32, 6, c) +
      // legs
      part(8, 72, 16, 8, '#3b3645') + part(60, 72, 16, 8, '#3b3645') +
      // column
      part(32, 42, 20, 26, dark) +
      shade(36, 46, 5, 16, lighten(c, 0.2)) +
      // head / gun
      part(22, 18, 44, 30, c) +
      part(0, 26, 24, 14, dark) +
      rect(0, 29, 10, 8, '#ffe58a') +
      part(24, 22, 40, 8, light) +
      part(52, 22, 10, 20, dark) +
      // eye
      part(30, 32, 18, 12, '#141a26') + rect(34, 35, 10, 6, lighten(c, 0.62)) +
      // antenna
      part(42, 8, 4, 12, dark) + rect(42, 6, 4, 4, '#fff0a8');
    return svg('0 0 84 86', s, 'sprite-foe sprite-turret');
  }

  function crawler(def) {
    const c = def.color;
    const light = lighten(c, 0.35);
    const dark = darken(c, 0.4);
    const s =
      // tail
      part(94, 32, 14, 10, dark) +
      // body segments
      part(64, 28, 32, 24, c) + part(42, 30, 28, 24, lighten(c, 0.08)) + part(22, 32, 26, 24, c) +
      shade(66, 32, 24, 5, light) + shade(46, 34, 18, 5, light) +
      // legs / feelers
      part(38, 54, 8, 10, dark) + part(56, 54, 8, 10, dark) + part(76, 54, 8, 10, dark) +
      part(84, 54, 8, 10, darken(c, 0.55)) +
      part(20, 54, 8, 10, dark) +
      // head
      part(2, 28, 24, 26, c) +
      shade(5, 31, 12, 5, light) +
      part(0, 38, 8, 10, dark) +
      // eyes
      part(8, 34, 18, 12, '#141a26') +
      rect(11, 37, 4, 4, lighten(c, 0.7)) + rect(19, 37, 4, 4, lighten(c, 0.7)) +
      // spikes
      '<path d="M74 24 L80 12 L86 24 Z" fill="' + dark + '" stroke="' + OUT + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M52 26 L57 16 L62 26 Z" fill="' + dark + '" stroke="' + OUT + '" stroke-width="2" stroke-linejoin="round"/>';
    return svg('0 0 108 66', s, 'sprite-foe sprite-crawler');
  }

  /* ------------------------------------------------------------------ */
  /* Bosses                                                              */
  /* ------------------------------------------------------------------ */
  function gatekeeper(def) {
    const c = def.color;
    const light = lighten(c, 0.34);
    const dark = darken(c, 0.38);
    const metal = '#4a4353';
    const s =
      // cape
      '<path d="M24 42 L132 42 L148 166 L8 166 Z" fill="' + darken(c, 0.62) + '" stroke="' + OUT + '" stroke-width="4" stroke-linejoin="round"/>' +
      // legs
      part(48, 118, 28, 44, dark) + part(92, 118, 28, 44, dark) +
      part(42, 150, 40, 16, metal) + part(86, 150, 40, 16, metal) +
      shade(52, 124, 8, 28, lighten(dark, 0.18)) +
      // arms
      part(8, 68, 30, 62, dark) + part(122, 68, 30, 62, dark) +
      part(12, 74, 14, 44, c) + part(132, 74, 14, 44, c) +
      part(2, 118, 40, 18, metal) + part(118, 118, 40, 18, metal) +
      // shoulders
      part(14, 48, 40, 32, c) + part(106, 48, 40, 32, c) +
      shade(18, 52, 16, 6, light) + shade(110, 52, 16, 6, light) +
      part(22, 56, 8, 16, dark) + part(130, 56, 8, 16, dark) +
      // torso
      part(44, 60, 72, 62, c) +
      shade(50, 66, 12, 46, light) + shade(102, 70, 8, 48, dark) +
      part(52, 104, 56, 14, dark) +
      // chest core
      part(64, 76, 32, 28, '#211f2c') +
      rect(70, 82, 20, 16, lighten(c, 0.6)) + rect(76, 86, 8, 8, '#ffffff') +
      // head
      part(60, 16, 40, 36, dark) +
      part(66, 22, 28, 16, '#151a25') +
      rect(70, 26, 8, 5, '#fff1a8') + rect(84, 26, 8, 5, '#fff1a8') +
      part(64, 4, 12, 16, c) + part(92, 4, 12, 16, c) +
      // horns
      '<path d="M64 16 L52 0 L72 6 Z" fill="' + metal + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M100 16 L122 0 L106 6 Z" fill="' + metal + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
      // shoulder spikes
      '<path d="M14 48 L2 32 L26 40 Z" fill="' + light + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M146 48 L158 32 L134 40 Z" fill="' + light + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
      rect(78, 8, 4, 8, '#fff0a8');
    return svg('-2 -6 160 184', s, 'sprite-foe sprite-boss');
  }

  function overseer(def) {
    const c = def.color;
    const light = lighten(c, 0.38);
    const dark = darken(c, 0.42);
    const metal = '#4b4559';
    const s =
      // floating arms
      part(4, 64, 26, 20, dark) + part(126, 64, 26, 20, dark) +
      part(8, 68, 12, 10, c) + part(130, 68, 12, 10, c) +
      // antennae
      part(44, 18, 4, 28, metal) + part(104, 18, 4, 28, metal) +
      rect(42, 12, 8, 8, '#fff1a8') + rect(102, 12, 8, 8, '#fff1a8') +
      // halo
      '<circle cx="76" cy="68" r="54" fill="none" stroke="' + light + '" stroke-width="5" opacity=".7"/>' +
      // body / eye housing
      part(34, 34, 84, 66, dark) +
      part(40, 28, 72, 16, c) +
      part(44, 44, 64, 48, c) +
      shade(50, 48, 12, 30, light) +
      // big eye
      part(50, 48, 52, 34, '#151a25') +
      part(56, 52, 40, 26, light) +
      part(66, 54, 20, 22, '#fffdf2') +
      part(72, 58, 8, 14, '#201a26') +
      rect(68, 55, 4, 4, '#ffffff') +
      // lower jaw blocks
      part(44, 88, 64, 16, metal) +
      rect(54, 92, 10, 6, lighten(c, 0.5)) + rect(82, 92, 10, 6, lighten(c, 0.5)) +
      // crown spikes
      part(36, 18, 16, 12, c) + part(76, 10, 16, 20, c) + part(116, 18, 16, 12, c) +
      rect(82, 22, 4, 8, '#fff0a8');
    return svg('0 0 156 110', s, 'sprite-foe sprite-boss sprite-overseer');
  }

  function director(def) {
    const c = def.color;
    const light = lighten(c, 0.36);
    const dark = darken(c, 0.42);
    const metal = '#40394e';
    const s =
      // cape
      '<path d="M24 44 L128 44 L146 166 L6 166 Z" fill="' + darken(c, 0.64) + '" stroke="' + OUT + '" stroke-width="4" stroke-linejoin="round"/>' +
      // legs
      part(46, 118, 26, 44, dark) + part(84, 118, 26, 44, dark) +
      part(40, 150, 36, 16, metal) + part(82, 150, 36, 16, metal) +
      // arms
      part(10, 68, 28, 58, dark) + part(118, 68, 28, 58, dark) +
      part(14, 74, 12, 40, c) + part(130, 74, 12, 40, c) +
      part(2, 116, 38, 16, metal) + part(116, 116, 38, 16, metal) +
      // shoulders
      part(14, 50, 36, 28, c) + part(106, 50, 36, 28, c) +
      shade(18, 54, 14, 6, light) + shade(110, 54, 14, 6, light) +
      // torso
      part(42, 58, 72, 64, c) +
      shade(48, 64, 10, 46, light) + shade(100, 68, 8, 48, dark) +
      part(50, 104, 56, 14, metal) +
      // chest eye
      part(60, 74, 36, 28, '#1c1926') + rect(66, 80, 24, 16, light) + rect(74, 84, 8, 8, '#201a26') +
      // head
      part(58, 18, 40, 36, dark) +
      part(64, 24, 28, 16, '#141922') +
      rect(68, 28, 8, 5, '#fff2bd') + rect(82, 28, 8, 5, '#fff2bd') +
      // crown
      part(54, 4, 48, 12, '#ffd45e') +
      part(58, -4, 10, 16, '#ffe58f') + part(75, -10, 10, 22, '#ffe58f') + part(92, -4, 10, 16, '#ffe58f') +
      rect(78, -8, 4, 8, '#ff5d6c') +
      // staff
      part(150, 48, 6, 80, '#d2b06b') +
      part(144, 40, 18, 16, c) + rect(150, 44, 6, 8, '#fff0a8');
    return svg('-12 -22 190 200', s, 'sprite-foe sprite-boss sprite-director');
  }

  /* ------------------------------------------------------------------ */
  /* Registry                                                            */
  /* ------------------------------------------------------------------ */
  const ARCH = {
    drone: 'drone', trooper: 'trooper', hound: 'hound', riot: 'riot', warden: 'mech', captain: 'captain',
    gatekeeper: 'gatekeeper', shock: 'shock', skirmisher: 'assassin', vent: 'turret', cryo: 'hound',
    sentry: 'turret', bulwark: 'mech', cinder: 'mech', overseer: 'overseer', praetorian: 'praetorian',
    leech: 'crawler', shade: 'assassin', prime: 'drone', blackout: 'mech', titan: 'mech', director: 'director'
  };

  function enemy(defId) {
    const def = R.enemies[defId];
    if (!def) return '';
    const art = ARCH[defId] || (def.tag === 'boss' ? 'gatekeeper' : def.tag === 'elite' ? 'captain' : 'trooper');
    switch (art) {
      case 'drone': return drone(def, defId === 'prime');
      case 'hound': return hound(def);
      case 'mech': return mech(def);
      case 'turret': return turret(def);
      case 'crawler': return crawler(def);
      case 'assassin': return assassin(def);
      case 'gatekeeper': return gatekeeper(def);
      case 'overseer': return overseer(def);
      case 'director': return director(def);
      case 'trooper':
      case 'riot':
      case 'captain':
      case 'shock':
      case 'praetorian':
        return humanoidTrooper(def, art);
      default: return humanoidTrooper(def, 'trooper');
    }
  }

  R.sprites = {
    classSVG: function (classId) { return hero(classId); },
    enemySVG: function (defId) { return enemy(defId); },
    enemyArt: function (defId) { return ARCH[defId] || 'trooper'; },
    lighten: lighten,
    darken: darken
  };
})(typeof window !== 'undefined' ? window : globalThis);
