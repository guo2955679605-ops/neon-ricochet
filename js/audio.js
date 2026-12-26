/* ==========================================================================
   NEON RICOCHET: OVERDRIVE — Procedural Web Audio Synthesizer
   Zero external audio files; pentatonic ascending combo notes + compressed SFX
   ========================================================================== */
(function () {
  const NR = (window.NR = window.NR || {});

  // C5 -> C7 Cyberpunk Pentatonic Scale
  const PENTATONIC = [
    523.25, 587.33, 659.25, 783.99, 880.0,
    1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.noiseBuf = null;
      this.lastTime = {
        hit: 0,
        wall: 0,
        laser: 0,
        lightning: 0,
        boom: 0,
        break: 0
      };
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -16;
        compressor.knee.value = 18;
        compressor.ratio.value = 8;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.14;

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.42;

        compressor.connect(this.master);
        this.master.connect(this.ctx.destination);
        this.compressor = compressor;

        // Pre-build 0.5s white noise buffer for explosions & crackles
        const len = Math.floor(this.ctx.sampleRate * 0.5);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      } catch (_) {
        this.ctx = null;
      }
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    _canPlay(key, minGapMs) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
      const now = performance.now();
      if (now - (this.lastTime[key] || 0) < minGapMs) return false;
      this.lastTime[key] = now;
      return true;
    }

    playWall() {
      if (!this._canPlay('wall', 35)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(210, t);
      osc.frequency.exponentialRampToValueAtTime(115, t + 0.045);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      osc.connect(gain);
      gain.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.05);
    }

    playHit(combo, isCrit, isShielded) {
      if (!this._canPlay('hit', 26)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      if (isShielded) {
        // Metallic clink
        osc.type = 'square';
        osc.frequency.setValueAtTime(1320, t);
        osc.frequency.exponentialRampToValueAtTime(640, t + 0.06);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      } else {
        const idx = Math.min(PENTATONIC.length - 1, Math.floor(combo / 3));
        const baseFreq = PENTATONIC[idx] * (isCrit ? 1.25 : 1.0);
        osc.type = isCrit ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(baseFreq, t);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.06, t + 0.07);
        gain.gain.setValueAtTime(isCrit ? 0.2 : 0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      }

      osc.connect(gain);
      gain.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.09);
    }

    playBreak(isBig) {
      if (!this._canPlay('break', 36)) return;
      const t = this.ctx.currentTime;
      // Warm sub punch
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isBig ? 280 : 390, t);
      osc.frequency.exponentialRampToValueAtTime(isBig ? 65 : 120, t + (isBig ? 0.22 : 0.11));
      g.gain.setValueAtTime(isBig ? 0.34 : 0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (isBig ? 0.24 : 0.12));
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + (isBig ? 0.25 : 0.13));

      // Glassy shimmer
      const osc2 = this.ctx.createOscillator();
      const g2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1180 + Math.random() * 400, t);
      osc2.frequency.exponentialRampToValueAtTime(1960, t + 0.07);
      g2.gain.setValueAtTime(0.09, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      osc2.connect(g2);
      g2.connect(this.compressor);
      osc2.start(t);
      osc2.stop(t + 0.08);
    }

    playLaser() {
      if (!this._canPlay('laser', 50)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1250, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.11);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.125);
    }

    playLightning() {
      if (!this._canPlay('lightning', 50)) return;
      const t = this.ctx.currentTime;
      if (this.noiseBuf) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(2400, t);
        filter.Q.value = 3;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        src.connect(filter);
        filter.connect(g);
        g.connect(this.compressor);
        src.start(t);
        src.stop(t + 0.095);
      }
    }

    playExplosion(big) {
      if (!this._canPlay('boom', big ? 45 : 75)) return;
      const t = this.ctx.currentTime;
      const dur = big ? 0.38 : 0.18;

      // Low boom oscillator
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(big ? 150 : 190, t);
      osc.frequency.exponentialRampToValueAtTime(32, t + dur);
      g.gain.setValueAtTime(big ? 0.45 : 0.25, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + dur + 0.02);

      // Filtered noise burst
      if (this.noiseBuf) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(big ? 1200 : 850, t);
        lp.frequency.exponentialRampToValueAtTime(140, t + dur);
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(big ? 0.3 : 0.16, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
        src.connect(lp);
        lp.connect(ng);
        ng.connect(this.compressor);
        src.start(t);
        src.stop(t + dur);
      }
    }

    playPortal() {
      if (!this._canPlay('portal', 70)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(380, t);
      osc.frequency.exponentialRampToValueAtTime(1180, t + 0.14);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.16);
    }

    playPickup() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      [660, 990].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + i * 0.055);
        g.gain.setValueAtTime(0.16, t + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.11);
        osc.connect(g);
        g.connect(this.compressor);
        osc.start(t + i * 0.055);
        osc.stop(t + i * 0.055 + 0.12);
      });
    }

    playLevelUp(isSuper) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const notes = isSuper
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
        : [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = isSuper ? 'triangle' : 'sine';
        const st = t + i * 0.065;
        osc.frequency.setValueAtTime(freq, st);
        g.gain.setValueAtTime(isSuper ? 0.24 : 0.18, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
        osc.connect(g);
        g.connect(this.compressor);
        osc.start(st);
        osc.stop(st + 0.3);
      });
    }

    playUltimate() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.35);
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.46);
      this.playExplosion(true);
    }

    playDamage() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.linearRampToValueAtTime(85, t + 0.25);
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.28);
    }

    playBossWarn() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      [0, 0.22].forEach((offset) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, t + offset);
        osc.frequency.linearRampToValueAtTime(140, t + offset + 0.18);
        g.gain.setValueAtTime(0.22, t + offset);
        g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.19);
        osc.connect(g);
        g.connect(this.compressor);
        osc.start(t + offset);
        osc.stop(t + offset + 0.2);
      });
    }
  }

  NR.Audio = new SoundEngine();
})();
