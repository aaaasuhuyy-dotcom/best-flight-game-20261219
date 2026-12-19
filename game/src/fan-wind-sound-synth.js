// Procedural sound: paper wind that rises with speed, a desk-fan hum
// when you catch the gust, ring chimes, and a paper crumple. No assets.
export class FanWindSound {
  constructor() { this.ctx = null; this.windGain = null; this.fanGain = null; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.ctx = ctx;
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; data[i] = last * 3.2; }
      const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
      const windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 700; windFilter.Q.value = 0.6;
      this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
      noise.connect(windFilter).connect(this.windGain).connect(ctx.destination);
      noise.start();
      this.windFilter = windFilter;
      const hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 92;
      const humFilter = ctx.createBiquadFilter(); humFilter.type = 'lowpass'; humFilter.frequency.value = 320;
      this.fanGain = ctx.createGain(); this.fanGain.gain.value = 0;
      hum.connect(humFilter).connect(this.fanGain).connect(ctx.destination);
      hum.start();
    } catch { /* sound is a garnish, never a blocker */ }
  }
  update(speed01, gust01, stalled) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // wind swells with speed and with gust strength; stall flutter drops pitch
    this.windGain.gain.setTargetAtTime(0.015 + speed01 * 0.11 + gust01 * 0.05, t, 0.12);
    this.windFilter.frequency.setTargetAtTime(420 + speed01 * 1100 + gust01 * 380 + (stalled ? -160 : 0), t, 0.15);
    this.fanGain.gain.setTargetAtTime(gust01 * 0.055, t, 0.2);
  }
  thud() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.22);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.32);
  }
  chime(step = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    [660, 880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * (1 + step * 0.04);
      g.gain.setValueAtTime(0.0001, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.5);
      o.connect(g).connect(ctx.destination); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.55);
    });
  }
  crumple() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    for (let i = 0; i < 7; i++) {
      const src = ctx.createBufferSource();
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * (1 - j / d.length);
      src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1400;
      const g = ctx.createGain(); g.gain.value = 0.16;
      src.connect(f).connect(g).connect(ctx.destination);
      src.start(t + i * 0.09);
    }
  }
}
