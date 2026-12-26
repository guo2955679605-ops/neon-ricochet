/* ==========================================================================
   BLUE RICOCHET: SCHALE BOUNCE! — Music-Box Celesta & Cute Jelly SFX Engine
   Bright sparkling bells, bubbly jelly pops, magical girl EX fanfares
   ========================================================================== */
(function () {
  const NR = (window.NR = window.NR || {});

  // Bright cheerful Major Pentatonic Music-Box Scale (C5 -> E7)
  const PENTATONIC = [
    523.25, 587.33, 659.25, 783.99, 880.0,
    1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
    2093.0, 2349.32, 2637.02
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
        compressor.threshold.value = -14;
        compressor.knee.value = 18;
        compressor.ratio.value = 6;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.14;

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.4;

        compressor.connect(this.master);
        this.master.connect(this.ctx.destination);
        this.compressor = compressor;

        const len = Math.floor(this.ctx.sampleRate * 0.4);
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
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.4, this.ctx.currentTime, 0.02);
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

    // Soft marimba bubble tap on wall bounce
    playWall() {
      if (!this._canPlay('wall', 36)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.04);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain);
      gain.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.055);
    }

    // Sparkling music-box celesta + cute boing on slime hit!
    playHit(combo, isCrit, isShielded) {
      if (!this._canPlay('hit', 28)) return;
      const t = this.ctx.currentTime;

      if (isShielded) {
        // Playful crisp biscuit-shield "tock"
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(920, t);
        osc.frequency.exponentialRampToValueAtTime(540, t + 0.055);
        g.gain.setValueAtTime(0.13, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        osc.connect(g);
        g.connect(this.compressor);
        osc.start(t);
        osc.stop(t + 0.065);
        return;
      }

      const idx = Math.min(PENTATONIC.length - 1, Math.floor(combo / 3));
      const freq = PENTATONIC[idx] * (isCrit ? 1.25 : 1.0);

      // Celesta fundamental
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.08);
      g.gain.setValueAtTime(isCrit ? 0.19 : 0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.13);

      // Shimmering bell overtone on crits or high combos
      if (isCrit || combo >= 12) {
        const bell = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        bell.type = 'triangle';
        bell.frequency.setValueAtTime(freq * 2, t);
        bg.gain.setValueAtTime(isCrit ? 0.09 : 0.045, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        bell.connect(bg);
        bg.connect(this.compressor);
        bell.start(t);
        bell.stop(t + 0.095);
      }
    }

    // Cute bubbly jelly "pop-boing!" + sparkle chime on break
    playBreak(isBig) {
      if (!this._canPlay('break', 38)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isBig ? 260 : 340, t);
      osc.frequency.exponentialRampToValueAtTime(isBig ? 740 : 880, t + (isBig ? 0.16 : 0.085));
      g.gain.setValueAtTime(isBig ? 0.28 : 0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (isBig ? 0.2 : 0.1));
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + (isBig ? 0.21 : 0.11));

      // Twinkle star chime
      const chime = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(1567.98, t + 0.02);
      cg.gain.setValueAtTime(0.08, t + 0.02);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      chime.connect(cg);
      cg.connect(this.compressor);
      chime.start(t + 0.02);
      chime.stop(t + 0.15);
    }

    // Magical starlight beam twinkle
    playLaser() {
      if (!this._canPlay('laser', 50)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1680, t);
      osc.frequency.exponentialRampToValueAtTime(660, t + 0.11);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.125);
    }

    // Sparkly electric cat-ear zap
    playLightning() {
      if (!this._canPlay('lightning', 50)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1960, t);
      osc.frequency.exponentialRampToValueAtTime(980, t + 0.06);
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.08);
    }

    // Fluffy strawberry confetti boom!
    playExplosion(big) {
      if (!this._canPlay('boom', big ? 45 : 75)) return;
      const t = this.ctx.currentTime;
      const dur = big ? 0.34 : 0.17;

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(big ? 210 : 240, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + dur);
      g.gain.setValueAtTime(big ? 0.36 : 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + dur + 0.02);

      if (this.noiseBuf) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(big ? 1600 : 1200, t);
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(big ? 0.18 : 0.1, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.7);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(this.compressor);
        src.start(t);
        src.stop(t + dur);
      }
    }

    // Ethereal fairy warp whoosh
    playPortal() {
      if (!this._canPlay('portal', 70)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(1560, t + 0.14);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.17);
    }

    // Sweet two-note crystal chime pickup
    playPickup() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      [880, 1318.51].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + i * 0.055);
        g.gain.setValueAtTime(0.15, t + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.14);
        osc.connect(g);
        g.connect(this.compressor);
        osc.start(t + i * 0.055);
        osc.stop(t + i * 0.055 + 0.15);
      });
    }

    // Cheerful anime gacha-sparkle level up / Super-Weapon chord!
    playLevelUp(isSuper) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const notes = isSuper
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0]
        : [587.33, 739.99, 880.0, 1174.66];
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const st = t + i * 0.055;
        osc.frequency.setValueAtTime(freq, st);
        g.gain.setValueAtTime(isSuper ? 0.2 : 0.16, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.34);
        osc.connect(g);
        g.connect(this.compressor);
        osc.start(st);
        osc.stop(st + 0.35);
      });
    }

    // Triumphant Blue Archive EX-Skill activation fanfare!
    playUltimate() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 987.77, 1318.51, 1567.98].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i >= 4 ? 'triangle' : 'sine';
        const st = t + i * 0.045;
        osc.frequency.setValueAtTime(freq, st);
        g.gain.setValueAtTime(0.22, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.38);
        osc.connect(g);
        g.connect(this.compressor);
        osc.start(st);
        osc.stop(st + 0.4);
      });
      this.playExplosion(true);
    }

    // Cute cartoon "aww-boing" when barrier takes damage
    playDamage() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      [340, 230].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const st = t + i * 0.09;
        osc.frequency.setValueAtTime(freq, st);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, st + 0.12);
        g.gain.setValueAtTime(0.22, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
        osc.connect(g);
        g.connect(this.compressor);
        osc.start(st);
        osc.stop(st + 0.15);
      });
    }

    // Playful Total Assault Boss alert!
    playBossWarn() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      [0, 0.22].forEach((offset) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, t + offset);
        osc.frequency.linearRampToValueAtTime(587.33, t + offset + 0.16);
        g.gain.setValueAtTime(0.2, t + offset);
        g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.18);
        osc.connect(g);
        g.connect(this.compressor);
        osc.start(t + offset);
        osc.stop(t + offset + 0.19);
      });
    }
  }

  NR.Audio = new SoundEngine();
})();
