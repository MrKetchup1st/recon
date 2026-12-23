/* RECON — shared utilities, deterministic RNG, small helpers. */
(function (global) {
  'use strict';
  const R = (global.Recon = global.Recon || {});
  const U = (R.util = {});

  U.clamp = function (n, min, max) {
    return Math.max(min, Math.min(max, n));
  };

  /* mulberry32, stored on the run so runs can be saved/resumed deterministically. */
  U.rng = {
    next(run) {
      let t = (run.rngState = (run.rngState + 0x6d2b79f5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(run, min, max) {
      return Math.floor(U.rng.next(run) * (max - min + 1)) + min;
    },
    pick(run, arr) {
      if (!arr || !arr.length) return null;
      return arr[Math.floor(U.rng.next(run) * arr.length)];
    },
    shuffle(run, arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(U.rng.next(run) * (i + 1));
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
      return arr;
    },
    weightPick(run, entries) {
      const total = entries.reduce((sum, e) => sum + (e.weight > 0 ? e.weight : 0), 0);
      if (total <= 0) return entries.length ? entries[0].value : null;
      let roll = U.rng.next(run) * total;
      for (const e of entries) {
        if (e.weight <= 0) continue;
        roll -= e.weight;
        if (roll < 0) return e.value;
      }
      return entries[entries.length - 1].value;
    }
  };

  U.clone = function (value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  };

  U.escapeHtml = function (value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  U.uid = function (prefix) {
    U._uid = (U._uid || 0) + 1;
    return (prefix || 'c') + U._uid;
  };

  U.formatTime = function (ms) {
    const total = Math.max(0, Math.round(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return m + ':' + String(s).padStart(2, '0');
  };

  U.plural = function (n, word) {
    return n + ' ' + word + (n === 1 ? '' : 's');
  };
})(typeof window !== 'undefined' ? window : globalThis);
