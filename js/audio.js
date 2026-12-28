/* RECON — tiny procedural WebAudio sound effects. No audio files required. */
(function (global) {
  'use strict';
  const R = (global.Recon = global.Recon || {});
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(ctx.destination);
    } catch (err) {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, startOffset, duration, type, gain, endFreq) {
    if (!ctx) return;
    const t = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(Math.max(30, freq), t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t + duration);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain || 0.04), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  function noise(startOffset, duration, gain, filterFreq) {
    if (!ctx) return;
    const t = ctx.currentTime + startOffset;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 900;
    g.gain.value = gain || 0.05;
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  const SFX = {
    click: function () { tone(520, 0, 0.05, 'triangle', 0.028); },
    select: function () { tone(660, 0, 0.06, 'triangle', 0.03); },
    card: function () { tone(380, 0, 0.07, 'triangle', 0.035, 520); },
    attack: function () {
      tone(170, 0, 0.12, 'sawtooth', 0.045, 80);
      noise(0, 0.09, 0.045, 1400);
    },
    power: function () { tone(392, 0, 0.1, 'sine', 0.035, 523); tone(523, 0.08, 0.14, 'sine', 0.03, 784); },
    heal: function () { tone(520, 0, 0.12, 'sine', 0.03, 780); },
    coin: function () { tone(880, 0, 0.06, 'triangle', 0.04); tone(1320, 0.06, 0.07, 'triangle', 0.035); },
    reward: function () { tone(523, 0, 0.1, 'triangle', 0.04); tone(659, 0.09, 0.12, 'triangle', 0.04); tone(784, 0.19, 0.18, 'triangle', 0.04); },
    upgrade: function () { tone(392, 0, 0.1, 'sine', 0.04, 660); tone(660, 0.1, 0.14, 'sine', 0.035, 880); },
    start: function () { tone(110, 0, 0.3, 'sawtooth', 0.04, 220); noise(0, 0.18, 0.03, 700); },
    endturn: function () { tone(110, 0, 0.1, 'triangle', 0.04, 70); noise(0, 0.06, 0.025, 600); },
    enemy: function () { tone(90, 0, 0.18, 'sawtooth', 0.035, 120); noise(0, 0.12, 0.025, 500); },
    block: function () { tone(720, 0, 0.08, 'triangle', 0.045, 980); tone(430, 0.03, 0.12, 'square', 0.025, 280); noise(0, 0.08, 0.03, 1800); },
    win: function () {
      tone(392, 0, 0.16, 'triangle', 0.045); tone(523, 0.14, 0.16, 'triangle', 0.045);
      tone(659, 0.28, 0.16, 'triangle', 0.045); tone(784, 0.42, 0.35, 'triangle', 0.05);
    },
    lose: function () { tone(330, 0, 0.2, 'sawtooth', 0.05, 247); tone(247, 0.22, 0.22, 'sawtooth', 0.05, 165); tone(165, 0.46, 0.4, 'sawtooth', 0.05, 98); },
    error: function () { tone(150, 0, 0.06, 'square', 0.03); tone(130, 0.09, 0.08, 'square', 0.03); }
  };

  R.audio = {
    unlock: function () {
      const c = ensure();
      if (c && c.state === 'suspended') {
        try { c.resume(); } catch (err) { /* ignore */ }
      }
    },
    play: function (name) {
      const c = ensure();
      if (!c) return;
      if (c.state === 'suspended') {
        try { c.resume(); } catch (err) { /* ignore */ }
      }
      const fn = SFX[name] || SFX.click;
      try { fn(); } catch (err) { /* sound is optional */ }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
