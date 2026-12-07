// audio.js — suara sintesis WebAudio saja, tanpa file eksternal.
// Peluit, tendangan, dan sorak crowd dibuat dari osilator + noise buffer.
export function createAudio() {
  let ctx = null;
  let crowdGain = null;
  let crowdSrc = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, lowpass) {
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    kick(power) {
      tone(140 + power * 60, 0.09, 'sine', 0.25);
      noiseBurst(0.06, 0.12, 900);
    },
    whistle(times) {
      for (let i = 0; i < times; i++) tone(2350, 0.32, 'square', 0.08, i * 0.4);
    },
    goalCheer() {
      noiseBurst(1.6, 0.35, 2400);
      tone(523, 0.5, 'triangle', 0.12);
      tone(659, 0.5, 'triangle', 0.12, 0.08);
      tone(784, 0.7, 'triangle', 0.12, 0.16);
    },
    crowdStart() {
      const c = ensure();
      if (!c || crowdSrc) return;
      const len = c.sampleRate * 2;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      crowdSrc = c.createBufferSource();
      crowdSrc.buffer = buf;
      crowdSrc.loop = true;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 500;
      crowdGain = c.createGain();
      crowdGain.gain.value = 0.035;
      crowdSrc.connect(f).connect(crowdGain).connect(c.destination);
      crowdSrc.start();
    },
    crowdExcite(level) {
      if (crowdGain) crowdGain.gain.value = 0.035 + level * 0.06;
    },
  };
}
