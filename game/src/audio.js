// Emberhollow — all sound is synthesized with WebAudio: no audio files, no
// network. A tiny synth voice per effect, plus wind that breathes with the
// weather and a fire crackle that follows the nearest campfire.
export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    wind: null,
    muted: false,
    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return true;
      }
      try {
        const Ctx = window.AudioContext ?? window.webkitAudioContext;
        if (!Ctx) return false;
        this.ctx = new Ctx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
        this.startWind();
      } catch {
        return false;
      }
      return true;
    },
    startWind() {
      const ctx = this.ctx;
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const gain = ctx.createGain();
      gain.gain.value = 0.05;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start();
      this.wind = { gain, filter };
    },
    setWind(intensity) {
      if (this.wind) {
        this.wind.gain.gain.setTargetAtTime(0.03 + intensity * 0.06, this.ctx.currentTime, 0.5);
        this.wind.filter.frequency.setTargetAtTime(320 + intensity * 500, this.ctx.currentTime, 0.5);
      }
    },
    tone(freq, dur, type, vol, slideTo) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    },
    noise(dur, vol, freq) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = freq ?? 1200;
      const gain = this.ctx.createGain();
      gain.gain.value = vol;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start(t);
    },
    chop() { this.noise(0.09, 0.5, 900); this.tone(140, 0.08, 'triangle', 0.35, 70); },
    hit() { this.noise(0.08, 0.45, 1600); this.tone(220, 0.07, 'square', 0.22, 110); },
    thump() { this.tone(90, 0.16, 'sine', 0.5, 45); this.noise(0.1, 0.3, 500); },
    pickup() { this.tone(660, 0.09, 'sine', 0.3, 880); this.tone(990, 0.12, 'sine', 0.22, 1320); },
    craft() { this.tone(523, 0.12, 'triangle', 0.3); setTimeout(() => this.tone(784, 0.18, 'triangle', 0.3), 90); },
    hurt() { this.tone(220, 0.25, 'sawtooth', 0.4, 90); this.noise(0.15, 0.3, 700); },
    howl() {
      if (!this.ctx || this.muted) return;
      this.tone(340, 0.9, 'sine', 0.12, 520);
      setTimeout(() => this.tone(520, 0.7, 'sine', 0.09, 300), 500);
    },
    wolfDown() { this.tone(180, 0.4, 'sawtooth', 0.3, 50); this.noise(0.3, 0.25, 500); },
    breakWood() { this.noise(0.25, 0.5, 800); this.tone(120, 0.15, 'triangle', 0.3, 60); },
    dawn() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.25, 'triangle', 0.25), i * 110)); },
    dusk() { [392, 330, 262].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.22), i * 130)); },
    night() { this.tone(196, 0.8, 'sine', 0.25, 130); this.noise(0.4, 0.12, 300); },
  };
  return audio;
}
