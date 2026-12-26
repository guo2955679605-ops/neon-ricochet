/* ==========================================================================
   BLUE RICOCHET: SCHALE BOUNCE! — Procedural BGM & Music-Box SFX Engine
   - 3 Adaptive Kawaii Future Bass Tracks (Menu / Battle / Total Assault Boss)
   - All composed in C Major / A Minor to harmonize seamlessly with ball hits!
   - Separate BGM & SFX buses + warm echo send + master dynamics compressor
   ========================================================================== */
(function () {
  const NR = (window.NR = window.NR || {});

  // Bright C Major Pentatonic Music-Box Scale (C5 -> E7) — harmonizes with all 3 BGM tracks!
  const PENTATONIC = [
    523.25, 587.33, 659.25, 783.99, 880.0,
    1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
    2093.0, 2349.32, 2637.02
  ];

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  /* ------------------------------------------------------------------------
     3 COMPLETE 8-BAR (128 SIXTEENTH-STEP) BLUE ARCHIVE INSPIRED TRACKS
     ------------------------------------------------------------------------ */
  const TRACKS = {
    // Track 1: Sunlit Schale Office — Chill Kawaii Future Bass / Rhodes (118 BPM)
    menu: {
      id: 'menu',
      title: '晴空夏莱办公室',
      bpm: 118,
      // 8 bars: Fmaj7 -> G6 -> Em7 -> Am9 -> Dm9 -> G13 -> Cmaj9 -> Gsus4
      chords: [
        [53, 57, 60, 64],
        [55, 59, 62, 64],
        [52, 55, 59, 62],
        [57, 60, 64, 67],
        [50, 53, 57, 60],
        [55, 59, 62, 65],
        [48, 52, 55, 59],
        [55, 60, 62, 67]
      ],
      bass: [41, 43, 40, 45, 38, 43, 36, 43],
      // Delicate shimmering celesta / Rhodes melody (128 steps; null = rest)
      melody: [
        // Bar 1 (Fmaj7)
        76, null, null, 72, null, null, 74, null, 76, null, 79, null, 76, null, null, null,
        // Bar 2 (G6)
        74, null, null, 71, null, null, 72, null, 74, null, 79, null, 74, null, null, null,
        // Bar 3 (Em7)
        76, null, null, 79, null, null, 83, null, 79, null, 76, null, 74, null, 72, null,
        // Bar 4 (Am9)
        72, null, 74, null, 76, null, null, null, 79, null, 76, null, 72, null, null, null,
        // Bar 5 (Dm9)
        74, null, null, 77, null, null, 81, null, 79, null, 77, null, 76, null, 74, null,
        // Bar 6 (G13)
        76, null, null, 74, null, null, 71, null, 74, null, 79, null, 81, null, null, null,
        // Bar 7 (Cmaj9)
        84, null, null, 79, null, null, 76, null, 79, null, 83, null, 84, null, null, null,
        // Bar 8 (Gsus4)
        79, null, 76, null, 74, null, 72, null, 74, null, null, null, 76, null, null, null
      ]
    },

    // Track 2: Connected Pixel Sky — Upbeat Kawaii Future Bass Battle (128 BPM)
    battle: {
      id: 'battle',
      title: '学园弹珠大作战！',
      bpm: 128,
      // 8 bars: Fmaj7 -> G6 -> Em7 -> Am7 -> Dm7 -> Em7 -> Fmaj7 -> G9
      chords: [
        [53, 57, 60, 64],
        [55, 59, 62, 67],
        [52, 55, 59, 64],
        [57, 60, 64, 67],
        [50, 53, 57, 60],
        [52, 55, 59, 62],
        [53, 57, 60, 64],
        [55, 59, 62, 65]
      ],
      bass: [41, 43, 40, 45, 38, 40, 41, 43],
      // Joyful catchy Blue Archive style syncopated lead hook (128 steps)
      melody: [
        // Bar 1 (Fmaj7)
        76, null, 79, null, 81, null, 79, 76, null, 72, 74, null, 76, null, null, null,
        // Bar 2 (G6)
        79, null, 81, null, 83, null, 79, null, 74, null, 76, null, 79, null, null, null,
        // Bar 3 (Em7)
        83, null, 84, null, 83, 79, null, 76, null, 79, 83, null, 79, null, null, null,
        // Bar 4 (Am7)
        81, null, 79, null, 76, null, 72, null, 74, null, 76, null, 79, null, null, null,
        // Bar 5 (Dm7)
        77, null, 81, null, 84, null, 81, 79, null, 77, 76, null, 74, null, null, null,
        // Bar 6 (Em7)
        76, null, 79, null, 83, null, 79, null, 76, null, 79, null, 81, null, null, null,
        // Bar 7 (Fmaj7)
        84, null, 84, 83, 81, null, 79, null, 81, null, 84, null, 86, null, null, null,
        // Bar 8 (G9 lift)
        83, null, 79, null, 81, null, 83, null, 86, null, 84, null, 79, null, null, null
      ]
    },

    // Track 3: Total Assault INSANE — High-Energy Electronic Boss Theme (142 BPM)
    boss: {
      id: 'boss',
      title: '总力战 · INSANE！',
      bpm: 142,
      // Heroic A-minor / C-major compatible progression: Am -> F -> G -> Em -> F -> G -> Dm -> E7sus4/G
      chords: [
        [57, 60, 64, 67],
        [53, 57, 60, 64],
        [55, 59, 62, 67],
        [52, 55, 59, 64],
        [53, 57, 60, 64],
        [55, 59, 62, 67],
        [50, 53, 57, 60],
        [55, 59, 64, 67]
      ],
      bass: [45, 41, 43, 40, 41, 43, 38, 43],
      // Urgent exhilarating anime boss melody (128 steps)
      melody: [
        // Bar 1 (Am7)
        81, null, 81, 84, 83, null, 81, null, 76, null, 79, null, 81, null, 84, null,
        // Bar 2 (Fmaj7)
        86, null, 84, null, 81, null, 79, null, 76, null, 79, 81, 79, null, null, null,
        // Bar 3 (G)
        79, null, 79, 83, 81, null, 79, null, 74, null, 76, null, 79, null, 83, null,
        // Bar 4 (Em7)
        84, null, 83, null, 79, null, 76, null, 79, null, 83, null, 84, null, null, null,
        // Bar 5 (Fmaj7)
        88, null, 86, null, 84, null, 81, null, 84, null, 86, null, 88, null, null, null,
        // Bar 6 (G)
        86, null, 83, null, 79, null, 83, null, 86, null, 88, null, 91, null, null, null,
        // Bar 7 (Dm7)
        89, null, 86, null, 84, null, 81, null, 84, null, 86, null, 84, null, 81, null,
        // Bar 8 (Climactic turnaround)
        83, null, 84, null, 86, null, 88, null, 86, 84, 83, 81, 79, null, null, null
      ]
    }
  };

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.compressor = null;
      this.sfxGain = null;
      this.bgmGain = null;
      this.bgmDelay = null;
      this.noiseBuf = null;

      this.muted = false; // SFX mute
      this.bgmMuted = false; // Independent BGM mute

      // Adaptive BGM Sequencer State
      this.currentTrackId = 'menu';
      this.manualTrackOverride = false;
      this.bgmRunning = false;
      this.bgmStep = 0;
      this.nextNoteTime = 0;
      this.schedulerId = null;
      this.onTrackChange = null;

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
          this.ctx.resume().then(() => this.startBgmLoop()).catch(() => {});
        } else {
          this.startBgmLoop();
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();

        // Master soft limiter/compressor so BGM + 40 bouncing balls stay warm & clear
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.knee.value = 18;
        compressor.ratio.value = 6;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.14;
        compressor.connect(this.ctx.destination);
        this.compressor = compressor;

        // SFX Bus
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.muted ? 0 : 0.42;
        this.sfxGain.connect(compressor);

        // BGM Bus (sits cleanly beneath SFX so both shine!)
        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = this.bgmMuted ? 0 : 0.27;
        this.bgmGain.connect(compressor);

        // Warm Dotted-Eighth Stereo-Feel Echo Bus for BGM sparkle
        this.bgmDelay = this.ctx.createDelay(1.0);
        this.bgmDelay.delayTime.value = 0.34;
        const delayFb = this.ctx.createGain();
        delayFb.gain.value = 0.28;
        const delayFilter = this.ctx.createBiquadFilter();
        delayFilter.type = 'lowpass';
        delayFilter.frequency.value = 2200;
        const delayWet = this.ctx.createGain();
        delayWet.gain.value = 0.24;

        this.bgmDelay.connect(delayFilter);
        delayFilter.connect(delayFb);
        delayFb.connect(this.bgmDelay);
        delayFilter.connect(delayWet);
        delayWet.connect(this.bgmGain);

        // White noise buffer for crisp hi-hats, claps & confetti booms
        const len = Math.floor(this.ctx.sampleRate * 0.4);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

        this.startBgmLoop();
      } catch (_) {
        this.ctx = null;
      }
    }

    /* ----------------------------------------------------------------------
       MUTE & TRACK CONTROLS
       ---------------------------------------------------------------------- */
    setMuted(m) {
      this.muted = !!m;
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.03);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    setBgmMuted(m) {
      this.bgmMuted = !!m;
      if (this.bgmGain && this.ctx) {
        this.bgmGain.gain.setTargetAtTime(this.bgmMuted ? 0 : 0.27, this.ctx.currentTime, 0.05);
      }
    }

    toggleBgmMute() {
      this.setBgmMuted(!this.bgmMuted);
      return this.bgmMuted;
    }

    getTrackInfo() {
      return TRACKS[this.currentTrackId] || TRACKS.menu;
    }

    setBgmScene(trackId, isManual = false) {
      if (!TRACKS[trackId]) return;
      if (!isManual && this.manualTrackOverride) return;
      if (isManual) this.manualTrackOverride = true;
      if (this.currentTrackId === trackId) return;

      this.currentTrackId = trackId;
      // Align gracefully on nearest bar boundary or restart cleanly on section switch
      this.bgmStep = 0;
      if (this.ctx) {
        this.nextNoteTime = this.ctx.currentTime + 0.08;
      }
      if (this.onTrackChange) this.onTrackChange(this.getTrackInfo());
    }

    cycleTrackManual() {
      const order = ['menu', 'battle', 'boss'];
      const nextIdx = (order.indexOf(this.currentTrackId) + 1) % order.length;
      this.setBgmScene(order[nextIdx], true);
      return this.getTrackInfo();
    }

    clearManualOverride() {
      this.manualTrackOverride = false;
    }

    /* ----------------------------------------------------------------------
       LOOKAHEAD MULTI-TRACK BGM SEQUENCER
       ---------------------------------------------------------------------- */
    startBgmLoop() {
      if (!this.ctx || this.bgmRunning) return;
      this.bgmRunning = true;
      this.nextNoteTime = this.ctx.currentTime + 0.08;
      this.schedulerId = setInterval(() => this._scheduleAhead(), 25);
      if (this.onTrackChange) this.onTrackChange(this.getTrackInfo());
    }

    _scheduleAhead() {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const track = TRACKS[this.currentTrackId] || TRACKS.menu;
      const stepDur = 60 / track.bpm / 4; // 16th note duration in seconds

      // Recover cleanly if tab was backgrounded
      if (this.nextNoteTime < this.ctx.currentTime - 0.25) {
        this.nextNoteTime = this.ctx.currentTime + 0.05;
      }

      while (this.nextNoteTime < this.ctx.currentTime + 0.14) {
        if (!this.bgmMuted) {
          this._playBgmStep(track, this.bgmStep, this.nextNoteTime, stepDur);
        }
        this.nextNoteTime += stepDur;
        this.bgmStep = (this.bgmStep + 1) % 128;
      }
    }

    _playBgmStep(track, step, t, stepDur) {
      const bar = Math.floor(step / 16);
      const s = step % 16;
      const chord = track.chords[bar];
      const bassRoot = track.bass[bar];
      const melNote = track.melody[step];

      if (track.id === 'menu') {
        // Warm Rhodes Electric Piano Chords on beat 1 and syncopated beat 2.5
        if (s === 0 || s === 6 || s === 12) {
          const dur = s === 0 ? stepDur * 5.2 : s === 6 ? stepDur * 5.2 : stepDur * 3.8;
          this._synthRhodesChord(chord, t, dur, s === 0 ? 0.15 : 0.11);
        }
        // Gentle sparkling sky arpeggio on offbeats
        if (s % 2 === 0) {
          const arpNote = chord[(s / 2) % chord.length] + 12;
          this._synthPluck(midiToFreq(arpNote), t, stepDur * 1.9, 0.06, 'sine', true);
        }
        // Soft round sub-bass
        if (s === 0 || s === 6 || s === 10) {
          this._synthBass(midiToFreq(bassRoot), t, stepDur * 3.2, 0.22, 'sine');
        }
        // Gentle sky kick & airy shaker hat
        if (s === 0 || s === 8) this._synthKick(t, 0.24, false);
        if (s === 4 || s === 12) this._synthHat(t, 0.045, false);
        if (s % 4 === 2) this._synthHat(t, 0.03, false);
        // Delicate bell melody
        if (melNote) {
          this._synthLead(midiToFreq(melNote), t, stepDur * 2.8, 0.11, 'menu');
        }
      } else if (track.id === 'battle') {
        // Bouncy Kawaii Future Bass chord stabs (classic syncopated pump!)
        if (s === 0 || s === 3 || s === 6 || s === 10 || s === 12) {
          const dur = s === 6 ? stepDur * 3.4 : stepDur * 2.4;
          this._synthFutureChord(chord, t, dur, s === 0 ? 0.15 : 0.115);
        }
        // Energetic octave-jumping anime synth bass!
        if (s % 2 === 0) {
          const oct = s % 4 === 2 ? 12 : 0;
          this._synthBass(midiToFreq(bassRoot + oct), t, stepDur * 1.65, 0.24, 'triangle');
        }
        // Crisp Future-Pop drums
        if (s === 0 || s === 4 || s === 8 || s === 12 || (bar % 2 === 1 && s === 14)) {
          this._synthKick(t, 0.34, false);
        }
        if (s === 4 || s === 12) this._synthClap(t, 0.14);
        if (s % 2 === 0) this._synthHat(t, s % 4 === 2 ? 0.065 : 0.032, s === 10);
        // Sparkling playful anime lead melody!
        if (melNote) {
          this._synthLead(midiToFreq(melNote), t, stepDur * 2.3, 0.135, 'battle');
        }
      } else {
        // TOTAL ASSAULT BOSS (142 BPM!)
        // Driving 16th-note pumping octave bassline
        const bossOct = s % 2 === 1 ? 12 : 0;
        this._synthBass(midiToFreq(bassRoot + bossOct), t, stepDur * 0.9, 0.25, 'sawtooth');

        // Staccato heroic synth chords
        if (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14) {
          this._synthFutureChord(chord, t, stepDur * 1.9, 0.13);
        }
        // Fast 16th crystal arpeggio shimmer
        const arpIdx = s % chord.length;
        this._synthPluck(midiToFreq(chord[arpIdx] + 12), t, stepDur * 0.85, 0.055, 'triangle', true);

        // High-octane four-on-the-floor kick + snare + bar 8 drum fill!
        if (s % 4 === 0) this._synthKick(t, 0.4, true);
        if (s === 4 || s === 12 || (bar === 7 && s >= 12)) {
          this._synthClap(t, bar === 7 && s >= 12 ? 0.18 : 0.16);
        }
        this._synthHat(t, s % 2 === 1 ? 0.06 : 0.03, s === 6 || s === 14);

        // Bright heroic anime boss synth lead!
        if (melNote) {
          this._synthLead(midiToFreq(melNote), t, stepDur * 2.1, 0.15, 'boss');
        }
      }
    }

    /* --- Warm BGM Synth Voices --- */
    _synthRhodesChord(notes, t, dur, vol) {
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1900, t);
      lp.frequency.exponentialRampToValueAtTime(850, t + dur);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      lp.connect(g);
      g.connect(this.bgmGain);
      g.connect(this.bgmDelay);

      const perNote = 1 / notes.length;
      for (const m of notes) {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(midiToFreq(m), t);
        const ng = this.ctx.createGain();
        ng.gain.value = perNote;
        osc.connect(ng);
        ng.connect(lp);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      }
    }

    _synthFutureChord(notes, t, dur, vol) {
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 1.6;
      lp.frequency.setValueAtTime(3400, t);
      lp.frequency.exponentialRampToValueAtTime(780, t + dur);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      lp.connect(g);
      g.connect(this.bgmGain);
      g.connect(this.bgmDelay);

      const perNote = 0.55 / notes.length;
      for (const m of notes) {
        const f = midiToFreq(m);
        // Dual slightly detuned saw+triangle gives lush Future Bass supersaw warmth!
        for (const det of [-5, 5]) {
          const osc = this.ctx.createOscillator();
          osc.type = det < 0 ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(f, t);
          osc.detune.value = det;
          const ng = this.ctx.createGain();
          ng.gain.value = perNote;
          osc.connect(ng);
          ng.connect(lp);
          osc.start(t);
          osc.stop(t + dur + 0.02);
        }
      }
    }

    _synthLead(freq, t, dur, vol, style) {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      osc.type = style === 'menu' ? 'sine' : style === 'battle' ? 'triangle' : 'sawtooth';
      // Subtle kawaii upward pitch grace scoop on attack!
      osc.frequency.setValueAtTime(freq * (style === 'menu' ? 1.0 : 0.985), t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.022);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(style === 'boss' ? 3200 : 2500, t);

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.bgmGain);
      g.connect(this.bgmDelay);

      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    _synthPluck(freq, t, dur, vol, type, sendEcho) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.bgmGain);
      if (sendEcho) g.connect(this.bgmDelay);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    _synthBass(freq, t, dur, vol, type) {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(type === 'sawtooth' ? 920 : 620, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    _synthKick(t, vol, punchy) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(punchy ? 165 : 135, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + 0.14);
    }

    _synthClap(t, vol) {
      if (!this.noiseBuf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850;
      bp.Q.value = 1.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.bgmGain);
      src.start(t);
      src.stop(t + 0.1);
    }

    _synthHat(t, vol, open) {
      if (!this.noiseBuf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 7200;
      const dur = open ? 0.11 : 0.036;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.bgmGain);
      src.start(t);
      src.stop(t + dur + 0.01);
    }

    /* ----------------------------------------------------------------------
       GAMEPLAY SOUND EFFECTS (Harmonized on C Major Pentatonic!)
       ---------------------------------------------------------------------- */
    _canPlay(key, minGapMs) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
      const now = performance.now();
      if (now - (this.lastTime[key] || 0) < minGapMs) return false;
      this.lastTime[key] = now;
      return true;
    }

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
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.055);
    }

    playHit(combo, isCrit, isShielded) {
      if (!this._canPlay('hit', 28)) return;
      const t = this.ctx.currentTime;

      if (isShielded) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(920, t);
        osc.frequency.exponentialRampToValueAtTime(540, t + 0.055);
        g.gain.setValueAtTime(0.13, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.065);
        return;
      }

      const idx = Math.min(PENTATONIC.length - 1, Math.floor(combo / 3));
      const freq = PENTATONIC[idx] * (isCrit ? 1.25 : 1.0);

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.08);
      g.gain.setValueAtTime(isCrit ? 0.19 : 0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.13);

      if (isCrit || combo >= 12) {
        const bell = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        bell.type = 'triangle';
        bell.frequency.setValueAtTime(freq * 2, t);
        bg.gain.setValueAtTime(isCrit ? 0.09 : 0.045, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        bell.connect(bg);
        bg.connect(this.sfxGain);
        bell.start(t);
        bell.stop(t + 0.095);
      }
    }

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
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + (isBig ? 0.21 : 0.11));

      const chime = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(1567.98, t + 0.02);
      cg.gain.setValueAtTime(0.08, t + 0.02);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      chime.connect(cg);
      cg.connect(this.sfxGain);
      chime.start(t + 0.02);
      chime.stop(t + 0.15);
    }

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
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.125);
    }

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
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.08);
    }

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
      g.connect(this.sfxGain);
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
        ng.connect(this.sfxGain);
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
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(1560, t + 0.14);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.17);
    }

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
        g.connect(this.sfxGain);
        osc.start(t + i * 0.055);
        osc.stop(t + i * 0.055 + 0.15);
      });
    }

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
        g.connect(this.sfxGain);
        osc.start(st);
        osc.stop(st + 0.35);
      });
    }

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
        g.connect(this.sfxGain);
        osc.start(st);
        osc.stop(st + 0.4);
      });
      this.playExplosion(true);
    }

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
        g.connect(this.sfxGain);
        osc.start(st);
        osc.stop(st + 0.15);
      });
    }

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
        g.connect(this.sfxGain);
        osc.start(t + offset);
        osc.stop(t + offset + 0.19);
      });
    }
  }

  NR.Audio = new SoundEngine();
})();
