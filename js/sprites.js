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
  /* Humanoid parts — blocky side-on avatars                             */
  /* ------------------------------------------------------------------ */
  const SKIN = {
    head: '#f6cf45', headLight: '#ffe88a', headDark: '#c29a2b',
    arms: '#f6cf45', armsLight: '#ffe88a', armsDark: '#c79d2c'
  };

  function flipSprite(inner) {
    return '<g transform="translate(100 0) scale(-1 1)">' + inner + '</g>';
  }

  function playerFace(eyeColor, smileColor) {
    return rect(60, 20, 5, 6, eyeColor || '#3b2a31') +
      rect(61, 21, 2, 2, '#fff9ec') +
      '<path d="M57 29 Q63 34 69 29" fill="none" stroke="' + (smileColor || '#6b4a1f') + '" stroke-width="2.4" stroke-linecap="round"/>';
  }

  function sideHumanoid(p) {
    let s = '';
    if (p.cloak) s += p.cloak;
    if (p.back) s += p.back;
    if (p.headgearBack) s += p.headgearBack;
    // Far leg, mostly behind the torso.
    s += part(28, 79, 16, 21, p.pantsDark || p.pants);
    s += shade(31, 82, 4, 13, p.pants || p.pantsLight);
    s += part(26, 100, 22, 11, p.shoesDark || p.shoes);
    // Near leg, stepping forward.
    s += part(47, 77, 18, 24, p.pants);
    s += shade(50, 80, 4, 15, p.pantsLight || p.pants);
    s += part(46, 100, 26, 11, p.shoes);
    s += shade(49, 102, 10, 3, p.shoesLight || p.shoes);
    // Torso.
    s += part(29, 41, 38, 40, p.main);
    s += shade(32, 44, 5, 31, p.dark);
    s += shade(62, 44, 4, 32, p.light);
    if (p.belt) {
      s += part(29, 73, 38, 9, p.belt);
      s += shade(33, 75, 10, 3, p.beltLight || p.light);
    }
    if (p.chest) s += p.chest;
    // Neck and near arm.
    s += part(43, 36, 16, 9, p.neck || p.headDark);
    s += part(51, 44, 15, 34, p.arms || p.main);
    s += shade(54, 47, 4, 24, p.armsLight || p.light);
    s += shade(63, 47, 3, 24, p.armsDark || p.dark);
    if (p.cuff) s += part(51, 66, 15, 7, p.cuff);
    // Head and profile face.
    s += part(35, 7, 36, 32, p.head);
    s += shade(38, 10, 17, 4, p.headLight || p.head);
    s += shade(37, 14, 5, 21, p.headDark || p.head);
    if (p.face) s += p.face;
    if (p.headgear) s += p.headgear;
    return s;
  }

  /* ------------------------------------------------------------------ */
  /* Player classes — blocky side-on Roblox-style avatars                */
  /* ------------------------------------------------------------------ */
  function hero(classId) {
    const cls = R.classes[classId] || R.classes.vanguard;
    const c = cls.color;
    let p;
    let extra = '';

    if (classId === 'vanguard') {
      p = Object.assign({}, SKIN, {
        main: '#4b7fd6', light: '#79a7f2', dark: '#2c56a3',
        pants: '#57a650', pantsLight: '#7ecb69', pantsDark: '#34722f',
        shoes: '#2b4730', shoesLight: '#3f6b46', shoesDark: '#1e3222',
        belt: c, beltLight: lighten(c, 0.35), cuff: '#2d4a8f',
        face: playerFace(),
        chest: part(36, 48, 13, 15, c) + rect(39, 51, 7, 8, '#fff2b8') + rect(42, 53, 2, 4, '#4b7fd6')
      });
      extra = '<path d="M63 50 L77 50 L83 57 L83 73 L77 80 L63 80 L57 73 L57 57 Z" fill="#4b7fd6" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
        part(64, 54, 13, 23, c) + rect(69, 58, 3, 15, '#fff2b8') + rect(64, 64, 13, 4, '#fff2b8');
    } else if (classId === 'ghost') {
      p = Object.assign({}, SKIN, {
        main: '#235b58', light: '#3a8a80', dark: '#143735',
        pants: '#202f35', pantsLight: '#334b52', pantsDark: '#131e22',
        shoes: '#111b1e', shoesLight: '#24363b', shoesDark: '#0c1416',
        belt: c, beltLight: lighten(c, 0.55), cuff: '#163c3d',
        neck: '#22342f', face: playerFace(),
        chest: part(36, 48, 12, 15, '#163c3d') + rect(39, 51, 6, 9, c),
        headgearBack: part(30, 1, 42, 38, '#143735') + part(27, 14, 45, 28, '#1c4c49'),
        headgear: '<path d="M38 7 L48 1 L65 1 L72 7 Z" fill="#1c4c49" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>'
      });
      extra = '<path d="M67 77 L75 76 L88 62 L84 57 Z" fill="#e6eef4" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
        part(66, 74, 9, 7, '#c89a45') + rect(72, 67, 3, 9, '#ffffff');
    } else if (classId === 'cipher') {
      p = Object.assign({}, SKIN, {
        main: '#6db7e8', light: '#a7ddff', dark: '#386d9f',
        pants: '#2d3c60', pantsLight: '#485c8c', pantsDark: '#1c2742',
        shoes: '#1d2740', shoesLight: '#33456c', shoesDark: '#131b2e',
        belt: c, beltLight: lighten(c, 0.5), cuff: '#2f5b87',
        headgear: part(38, 3, 28, 12, '#39405c') + part(32, 10, 9, 20, '#2b324a') +
          part(55, 3, 14, 7, '#4a5374') +
          part(29, 17, 5, 12, lighten(c, 0.2)) + rect(30, 20, 3, 5, '#ffffff'),
        face: part(56, 18, 13, 8, '#27303d') + rect(59, 20, 4, 3, '#a7e9ff') +
          rect(60, 21, 1, 1, '#ffffff') +
          '<path d="M57 29 Q63 34 69 29" fill="none" stroke="#6b4a1f" stroke-width="2.4" stroke-linecap="round"/>',
        chest: part(36, 48, 12, 15, '#2d5f8f') + rect(39, 51, 6, 3, c) + rect(39, 56, 6, 3, c)
      });
      extra = part(66, 55, 14, 9, lighten(c, 0.3)) + part(78, 54, 8, 11, '#386d9f') +
        rect(80, 57, 4, 4, '#fff2a8') + part(69, 64, 7, 8, '#386d9f');
    } else {
      p = Object.assign({}, SKIN, {
        main: '#6f4bb3', light: '#9d7bdf', dark: '#432c78',
        pants: '#261e3c', pantsLight: '#3d315e', pantsDark: '#18122a',
        shoes: '#191428', shoesLight: '#302649', shoesDark: '#0f0c19',
        belt: c, beltLight: lighten(c, 0.35), cuff: '#3b2766',
        neck: '#4b3a6f', face: playerFace(),
        headgearBack: part(30, 1, 42, 38, '#38245f') + part(27, 14, 45, 28, '#4f3686'),
        headgear: '<path d="M38 7 L48 1 L65 1 L72 7 Z" fill="#4f3686" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>',
        chest: part(36, 48, 12, 15, '#38245f') + rect(38, 51, 7, 8, c) + rect(41, 54, 2, 2, '#fff2bd')
      });
      extra = part(67, 55, 5, 34, lighten(c, 0.25)) + part(64, 50, 11, 8, '#fff2bd') +
        rect(65, 53, 9, 2, darken(c, 0.25)) + rect(71, 44, 2, 8, lighten(c, 0.25));
    }

    return svg('0 0 100 112', sideHumanoid(p) + extra, 'sprite-hero sprite-' + classId);
  }

  /* ------------------------------------------------------------------ */
  /* Enemy humanoids                                                     */
  /* ------------------------------------------------------------------ */
  function humanoidTrooper(def, variant) {
    const c = def.color;
    const light = lighten(c, 0.32);
    const dark = darken(c, 0.3);
    const p = {
      main: c, light: light, dark: dark,
      pants: darken(c, 0.55), pantsLight: darken(c, 0.42), pantsDark: darken(c, 0.68),
      shoes: darken(c, 0.7), shoesLight: darken(c, 0.55), shoesDark: darken(c, 0.8),
      arms: darken(c, 0.12), armsLight: light, armsDark: dark,
      head: c, headLight: light, headDark: dark,
      neck: dark, belt: darken(c, 0.48), beltLight: darken(c, 0.36), cuff: dark,
      face: part(57, 17, 15, 15, '#171b29') +
        rect(60, 21, 10, 5, lighten(c, 0.65)) + rect(63, 22, 5, 2, '#ffffff') +
        rect(62, 34, 8, 3, '#171b29'),
      chest: part(36, 47, 13, 16, '#3f3a48') + rect(39, 51, 7, 7, lighten(c, 0.4)) +
        part(31, 47, 5, 18, light),
      headgear: part(50, 3, 18, 8, dark) + rect(53, 5, 12, 3, light)
    };
    let extra = '';

    if (variant === 'riot') {
      p.chest = part(34, 45, 17, 19, '#302c38') + rect(38, 50, 9, 9, light) +
        part(30, 45, 5, 20, darken(c, 0.2));
      p.headgear = part(47, 1, 24, 10, dark) + rect(51, 3, 15, 4, lighten(light, 0.2)) +
        part(56, 8, 10, 5, c);
      extra = '<path d="M62 45 L80 45 L88 53 L88 78 L80 88 L62 88 L56 78 L56 53 Z" fill="' + dark + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
        part(64, 48, 14, 34, c) + rect(70, 58, 4, 14, '#fff0a6') + rect(65, 51, 4, 29, lighten(c, 0.3));
    } else if (variant === 'captain') {
      p.chest = part(35, 46, 14, 17, '#3d3240') + rect(39, 51, 7, 8, '#ffe28a') +
        part(31, 47, 5, 18, light);
      p.headgear = part(47, 1, 22, 9, '#3c2f30') + rect(51, 3, 15, 3, '#ffc64d') +
        part(66, 2, 7, 5, '#ffe68c');
      extra = part(65, 42, 6, 34, '#ffe28a') + part(62, 74, 11, 7, '#8a6a35') +
        rect(66, 45, 3, 28, '#fff6cf') + part(64, 38, 8, 7, '#fff0a8');
    } else if (variant === 'shock') {
      p.headgear = part(50, 3, 18, 8, dark) + rect(53, 5, 12, 3, light) +
        part(53, 0, 4, 8, dark) + rect(52, 0, 6, 4, '#fff2a8');
      extra = part(64, 51, 7, 29, '#292b38') + part(64, 43, 11, 10, light) +
        rect(67, 45, 4, 4, '#fffbe0') +
        '<path d="M77 45 l4 5 -4 3 5 4" fill="none" stroke="' + light + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
    } else if (variant === 'praetorian') {
      p.chest = part(34, 44, 16, 19, '#3d3240') + rect(39, 49, 8, 8, '#ffd76a') +
        part(31, 45, 5, 21, '#ffe28a');
      p.headgear = part(48, 2, 23, 9, '#4a3b42') + rect(52, 4, 14, 3, '#ffe28a') +
        '<path d="M49 4 L43 -3 L55 1 Z" fill="#ffe28a" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M65 3 L72 -3 L69 7 Z" fill="#ffe28a" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>';
      extra = part(65, 35, 8, 48, '#f2e9d8') + part(62, 77, 14, 7, '#c89a45') +
        rect(67, 40, 3, 34, '#ffffff') + part(62, 40, 10, 8, '#ffd76a') +
        part(57, 40, 8, 8, '#ffe28a');
    } else {
      extra = part(63, 55, 23, 8, '#3f3a48') + rect(84, 57, 8, 4, '#f5d58a') +
        part(64, 61, 7, 10, '#5a4a3e') + part(75, 49, 6, 14, '#5a4a3e');
    }

    return svg('0 0 100 112', flipSprite(sideHumanoid(p) + extra), 'sprite-foe');
  }

  function assassin(def) {
    const c = def.color;
    const dark = darken(c, 0.55);
    const light = lighten(c, 0.25);
    const p = {
      main: darken(c, 0.28), light: darken(c, 0.05), dark: darken(c, 0.55),
      pants: darken(c, 0.62), pantsLight: darken(c, 0.48), pantsDark: darken(c, 0.72),
      shoes: darken(c, 0.75), shoesLight: darken(c, 0.6), shoesDark: darken(c, 0.84),
      arms: darken(c, 0.35), armsLight: darken(c, 0.15), armsDark: darken(c, 0.6),
      head: darken(c, 0.35), headLight: light, headDark: darken(c, 0.65),
      neck: darken(c, 0.6), belt: darken(c, 0.5), beltLight: light, cuff: darken(c, 0.65),
      face: part(57, 17, 15, 15, '#0d111b') +
        rect(60, 21, 10, 5, c) + rect(63, 22, 5, 2, '#ffffff') +
        rect(62, 34, 8, 3, '#0d111b'),
      chest: part(36, 47, 13, 16, '#171425') + rect(39, 51, 7, 8, lighten(c, 0.1)) +
        part(31, 47, 5, 18, darken(c, 0.25)),
      cloak: '<path d="M32 40 L20 48 L12 104 L34 108 Z" fill="' + darken(c, 0.58) + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>',
      headgearBack: part(29, 1, 43, 38, darken(c, 0.52)) + part(26, 14, 46, 28, darken(c, 0.4)),
      headgear: '<path d="M37 7 L47 0 L65 0 L72 7 Z" fill="' + darken(c, 0.4) + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>'
    };
    const extra = part(65, 54, 5, 31, '#e6eef4') + part(62, 82, 11, 6, '#6a5a7b') +
      rect(67, 58, 2, 22, '#ffffff') + part(63, 49, 10, 8, darken(c, 0.2)) + part(57, 47, 6, 8, dark);
    return svg('0 0 100 112', flipSprite(sideHumanoid(p) + extra), 'sprite-foe');
  }

  /* ------------------------------------------------------------------ */
  /* Non-humanoid enemies                                                */
  /* ------------------------------------------------------------------ */
  function drone(def, big) {
    const c = def.color;
    const light = lighten(c, 0.35);
    const dark = darken(c, 0.32);
    const s =
      // sensor cap and rear fins
      part(18, 8, 45, 8, dark) + rect(24, 10, 33, 3, light) +
      part(62, 19, 15, 14, dark) + part(68, 28, 10, 8, c) +
      part(59, 42, 17, 9, dark) +
      // antenna mast
      part(40, 1, 4, 10, dark) + rect(38, 0, 8, 4, '#fff2a8') +
      // main pod
      part(20, 19, 44, 34, c) +
      shade(24, 23, 10, 18, light) + shade(56, 25, 5, 23, dark) +
      // forward lens housing
      part(2, 24, 27, 24, dark) +
      part(5, 27, 20, 17, '#151c2a') +
      rect(9, 31, 12, 9, lighten(c, 0.6)) + rect(12, 34, 6, 4, '#ffffff') +
      // side panel and fin
      part(28, 40, 19, 7, dark) + rect(31, 42, 13, 2, '#ffe6a6') +
      part(50, 31, 13, 6, light) + part(55, 36, 9, 6, dark) +
      // thruster
      part(35, 52, 18, 8, dark) + rect(38, 60, 5, 8, '#ffdf8a') + rect(45, 60, 5, 6, '#fff2a8') +
      (big ? part(16, 16, 48, 6, dark) + part(22, 24, 4, 22, light) +
        part(54, 26, 7, 6, c) + rect(30, 32, 6, 4, '#fff0a8') : '');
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
    const steel = '#2b2633';
    const p = {
      main: c, light: light, dark: dark,
      pants: darken(c, 0.54), pantsLight: darken(c, 0.4), pantsDark: darken(c, 0.68),
      shoes: steel, shoesLight: metal, shoesDark: '#17141f',
      arms: darken(metal, 0.08), armsLight: metal, armsDark: steel,
      head: dark, headLight: light, headDark: steel,
      neck: steel, belt: steel, beltLight: metal, cuff: steel,
      face: part(56, 16, 16, 16, '#151a25') +
        rect(59, 20, 11, 5, lighten(c, 0.7)) + rect(62, 21, 6, 2, '#ffffff') +
        rect(62, 35, 8, 3, '#151a25'),
      chest: part(32, 44, 17, 22, metal) + part(38, 49, 9, 10, '#17161f') +
        rect(41, 52, 4, 4, lighten(c, 0.6)) + part(30, 44, 5, 22, dark),
      back: part(17, 23, 11, 41, metal) + part(25, 30, 9, 31, steel) +
        rect(20, 28, 5, 5, lighten(c, 0.2)) + part(18, 60, 10, 7, steel),
      headgear: part(50, 1, 17, 8, dark) + rect(54, 3, 9, 3, light) +
        part(43, 0, 4, 10, metal) + rect(41, 0, 8, 4, '#fff2a8')
    };
    const extra =
      // near pauldron
      part(43, 39, 29, 14, dark) + shade(49, 42, 14, 4, light) +
      part(52, 45, 8, 8, metal) +
      // forearm cannon
      part(57, 49, 30, 14, metal) + part(79, 51, 14, 8, dark) +
      rect(89, 53, 6, 4, lighten(c, 0.7)) + part(63, 59, 10, 12, dark) +
      // shoulder spike and knee plate
      '<path d="M43 39 L34 27 L53 35 Z" fill="' + light + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
      part(53, 83, 13, 8, metal);
    return svg('0 0 100 112', flipSprite(sideHumanoid(p) + extra), 'sprite-foe sprite-mech');
  }

  function turret(def) {
    const c = def.color;
    const light = lighten(c, 0.35);
    const dark = darken(c, 0.36);
    const metal = '#4b4656';
    const s =
      // base and feet
      part(18, 68, 48, 14, metal) +
      part(22, 60, 40, 12, dark) +
      part(26, 64, 32, 6, c) +
      part(6, 72, 16, 8, '#3b3645') + part(62, 72, 16, 8, '#3b3645') +
      // rear power unit
      part(58, 26, 22, 32, dark) +
      shade(60, 30, 10, 6, light) +
      part(70, 20, 10, 12, '#5a5466') + part(72, 52, 8, 12, '#5a5466') +
      rect(78, 32, 4, 16, '#ffe58a') +
      // column
      part(32, 42, 20, 26, dark) +
      shade(36, 46, 5, 16, lighten(c, 0.2)) +
      // side sensor housing
      part(22, 16, 42, 30, c) +
      part(26, 20, 38, 8, light) +
      part(56, 24, 7, 20, dark) +
      // forward lens
      part(8, 20, 24, 18, '#141a26') +
      rect(12, 24, 16, 10, lighten(c, 0.62)) + rect(16, 27, 8, 4, '#ffffff') +
      // gun barrel
      part(0, 36, 30, 10, dark) + rect(0, 38, 8, 6, '#ffe58a') +
      // side vent and antenna
      part(40, 46, 24, 6, dark) + rect(44, 48, 16, 2, '#ffe6a6') +
      part(44, 8, 4, 12, dark) + rect(42, 6, 8, 4, '#fff0a8');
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
    const light = lighten(c, 0.28);
    const dark = darken(c, 0.5);
    const metal = '#4a4353';
    const steel = '#2d2834';
    const p = {
      main: darken(c, 0.16), light: light, dark: dark,
      pants: darken(c, 0.58), pantsLight: darken(c, 0.44), pantsDark: darken(c, 0.7),
      shoes: '#2b2431', shoesLight: '#4a4154', shoesDark: '#17131d',
      arms: '#493b45', armsLight: '#6c5a62', armsDark: '#2d2530',
      head: '#3b2b36', headLight: lighten(c, 0.18), headDark: '#22161f',
      neck: '#241a22', belt: '#554554', beltLight: '#8a7687', cuff: '#241a22',
      cloak: '<path d="M32 38 L14 44 L4 104 L34 109 Z" fill="' + darken(c, 0.64) + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>',
      face: part(56, 16, 17, 17, '#151019') +
        rect(59, 20, 12, 5, '#fff1a8') + rect(63, 21, 6, 2, '#ffffff') +
        rect(62, 35, 9, 3, '#151019'),
      chest: part(33, 43, 18, 23, steel) + part(39, 50, 10, 10, '#211a26') +
        rect(42, 53, 5, 5, lighten(c, 0.6)) + part(31, 43, 5, 23, '#6c5a62'),
      headgear: part(48, 2, 22, 9, steel) + rect(52, 4, 14, 3, light) +
        '<path d="M51 5 L37 0 L49 11 Z" fill="' + lighten(c, 0.3) + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M66 5 L80 0 L70 11 Z" fill="' + lighten(c, 0.3) + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
        rect(58, 0, 4, 7, '#fff0a8')
    };
    const extra =
      // spiked pauldron
      part(42, 38, 31, 15, steel) + shade(48, 41, 15, 4, metal) +
      '<path d="M44 38 L33 25 L55 34 Z" fill="' + light + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M64 38 L76 26 L72 41 Z" fill="' + light + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
      // heavy cannon
      part(57, 49, 34, 17, metal) + part(80, 51, 15, 12, dark) +
      rect(92, 54, 5, 5, '#fff0a8') + part(63, 63, 11, 14, steel) +
      part(73, 46, 6, 21, metal) + rect(68, 53, 7, 7, lighten(c, 0.55));
    return svg('0 0 100 112', flipSprite(sideHumanoid(p) + extra), 'sprite-foe sprite-boss sprite-gatekeeper');
  }

  function overseer(def) {
    const c = def.color;
    const light = lighten(c, 0.38);
    const dark = darken(c, 0.44);
    const metal = '#4b4559';
    const steel = '#2f2a3a';
    const s =
      // halo ring behind the command core
      '<circle cx="84" cy="56" r="51" fill="none" stroke="' + light + '" stroke-width="5" opacity=".7"/>' +
      // rear engine and tail fins
      part(112, 36, 34, 38, dark) +
      shade(116, 40, 16, 8, light) +
      part(134, 28, 10, 14, metal) + part(134, 60, 10, 16, steel) +
      rect(146, 42, 5, 22, light) +
      // floating manipulator arm
      part(118, 78, 28, 16, dark) + part(136, 82, 14, 10, c) +
      rect(142, 86, 6, 4, lighten(c, 0.5)) +
      // crown spikes and antennae
      part(50, 12, 16, 14, c) + part(74, 4, 18, 22, c) + part(98, 12, 16, 14, c) +
      part(60, 2, 4, 14, metal) + rect(58, 0, 8, 5, '#fff1a8') +
      part(92, 0, 4, 16, metal) + rect(90, 0, 8, 5, '#fff1a8') +
      // body / command core
      part(46, 24, 64, 66, c) +
      part(50, 30, 18, 44, light) + part(100, 34, 8, 48, dark) +
      part(54, 86, 52, 14, metal) +
      rect(60, 90, 10, 5, lighten(c, 0.5)) + rect(86, 90, 12, 5, lighten(c, 0.5)) +
      // big forward eye / lens
      part(2, 28, 52, 56, metal) +
      part(7, 32, 44, 48, '#151a25') +
      part(12, 36, 34, 40, '#fffdf2') +
      part(18, 41, 22, 30, light) +
      part(25, 48, 9, 16, '#201a26') +
      rect(16, 38, 5, 6, '#ffffff') + rect(38, 64, 4, 4, '#ffffff') +
      rect(4, 36, 5, 38, light) + rect(14, 28, 32, 4, light) +
      rect(28, 42, 4, 6, '#fff0a8') +
      // lower jaw blocks
      part(44, 92, 64, 12, dark) +
      rect(52, 96, 10, 4, metal) + rect(88, 96, 10, 4, metal) +
      rect(80, 18, 5, 8, '#fff0a8');
    return svg('0 0 156 110', s, 'sprite-foe sprite-boss sprite-overseer');
  }

  function director(def) {
    const c = def.color;
    const light = lighten(c, 0.28);
    const dark = darken(c, 0.52);
    const metal = '#4a3a55';
    const steel = '#2a1f33';
    const p = {
      main: '#4b3658', light: lighten(c, 0.24), dark: '#2a1c33',
      pants: '#241b2e', pantsLight: '#3d2d4b', pantsDark: '#18111f',
      shoes: '#17131f', shoesLight: '#302738', shoesDark: '#0e0b13',
      arms: '#3b2a46', armsLight: '#6e547b', armsDark: '#22162b',
      head: '#352437', headLight: light, headDark: '#1c111f',
      neck: '#19101d', belt: '#b58b3e', beltLight: '#ffe6a0', cuff: '#b58b3e',
      cloak: '<path d="M32 38 L13 44 L3 104 L34 109 Z" fill="' + darken(c, 0.64) + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>',
      face: part(56, 16, 17, 17, '#130e17') +
        rect(59, 20, 12, 5, '#ffb3ac') + rect(63, 21, 6, 2, '#ffffff') +
        rect(62, 35, 9, 3, '#130e17'),
      chest: part(33, 43, 18, 23, steel) + part(39, 50, 10, 10, '#1c1423') +
        part(42, 52, 5, 8, lighten(c, 0.6)) + rect(43, 54, 3, 3, '#ffffff') +
        part(31, 43, 5, 23, metal),
      headgear: part(46, 4, 25, 8, '#ffd45e') +
        part(49, 0, 7, 10, '#ffe58f') + part(57, 0, 8, 10, '#ffe58f') +
        part(66, 1, 7, 9, '#ffe58f') + rect(60, 5, 3, 5, '#ff5d6c') +
        part(68, 5, 8, 5, '#ffe58f')
    };
    const extra =
      // high collar / shoulder pieces
      '<path d="M39 41 L28 32 L48 36 Z" fill="' + lighten(c, 0.3) + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
      part(44, 39, 27, 12, metal) + shade(50, 42, 14, 3, light) +
      // staff
      part(67, 27, 5, 72, '#d2b06b') +
      part(62, 22, 15, 15, '#c5a7ff') + rect(65, 25, 8, 8, '#fff2bd') +
      part(70, 18, 4, 9, '#ffefb0') +
      rect(67, 28, 3, 3, '#ffffff');
    return svg('0 0 100 112', flipSprite(sideHumanoid(p) + extra), 'sprite-foe sprite-boss sprite-director');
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
