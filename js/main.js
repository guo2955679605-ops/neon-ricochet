/* ==========================================================================
   BLUE RICOCHET: SCHALE BOUNCE! — Game Controller, EX Cut-ins & Combat Loop
   ========================================================================== */
(function () {
  const NR = (window.NR = window.NR || {});

  class Game {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.renderer = new NR.Renderer(this.canvas);
      this.save = NR.Roguelike.loadSave();
      NR.Audio.setMuted(this.save.muted);
      NR.Audio.setBgmMuted(this.save.bgmMuted);
      NR.Audio.onTrackChange = (info) => this.syncBgmUi(info);

      this.selectedLauncherId = 'pulse';
      this.selectedDifficulty = 'hard';
      this.codexTab = 'balls';
      this.pausedPhase = null;
      this.toastTimer = null;
      this.bossBannerTimer = null;
      this.cutinTimer = null;
      this.bubbleTimer = null;

      this.initEmptyState();
      this.cacheDom();
      this.bindEvents();
      this.renderLauncherSelector();
      this.syncStartRecords();
      this.syncMuteButton();
      this.syncBgmUi(NR.Audio.getTrackInfo());
      this.syncStudentVisuals();

      this.lastTimestamp = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    initEmptyState() {
      const B = NR.BOARD;
      this.state = {
        phase: 'menu',
        launcherId: this.selectedLauncherId,
        difficulty: this.selectedDifficulty,
        wave: 1,
        endless: false,
        score: 0,
        hp: 80,
        maxHp: 80,
        level: 1,
        xp: 0,
        xpNext: 95,
        pendingUpgrades: [],
        returnToAimingAfterUpgrade: false,

        baseDamage: 10,
        damageMultBonus: 1.0,
        launchX: B.WIDTH / 2,
        nextLaunchX: B.WIDTH / 2,
        firstLanded: false,
        lastShotAngle: -Math.PI / 2,

        aim: {
          active: false,
          pointerDown: false,
          dragStarted: false,
          downX: 0,
          downY: 0,
          angle: -Math.PI / 2,
          canceled: false
        },

        speedMult: 1,
        volleyTime: 0,
        autoSpedUp: false,
        volleyQueue: [],
        fireTimer: 0,
        firstHitThisVolley: false,
        freezeNextDescent: false,

        combo: 0,
        maxCombo: 0,
        comboQuote30Fired: false,
        comboQuote100Fired: false,
        overloadTriggerAt: 40,
        ultEnergy: 0,
        ultMax: 55,

        inventory: {
          balls: {},
          relics: {}
        },

        bricks: [],
        balls: [],
        pickups: [],
        portals: [],
        fx: new NR.FXManager(),

        shake: 0,
        hitstop: 0,
        damageFlash: 0,

        getTotalBallCount: () => {
          let total = 0;
          for (const k of Object.keys(this.state.inventory.balls)) {
            total += this.state.inventory.balls[k].count;
          }
          return total;
        }
      };
    }

    cacheDom() {
      const $ = (id) => document.getElementById(id);
      this.dom = {
        hudStudentImg: $('hud-student-img'),
        hudStudentSchool: $('hud-student-school'),
        hudStudentQuote: $('hud-student-quote'),
        hudLauncherTag: $('hud-launcher-tag'),
        hudWave: $('hud-wave'),
        hudScore: $('hud-score'),
        hudMaxCombo: $('hud-max-combo'),
        hudBallTotal: $('hud-ball-total'),
        hudBallQueue: $('hud-ball-queue'),
        hudRecipes: $('hud-recipes'),
        hudRelicCount: $('hud-relic-count'),
        hudRelicList: $('hud-relic-list'),
        hudHpText: $('hud-hp-text'),
        hudHpFill: $('hud-hp-fill'),
        hudLvlText: $('hud-lvl-text'),
        hudXpText: $('hud-xp-text'),
        hudXpFill: $('hud-xp-fill'),
        mobWave: $('mob-wave'),
        mobScore: $('mob-score'),
        mobBalls: $('mob-balls'),
        btnMobBgmNext: $('btn-mob-bgm-next'),
        btnMobBuild: $('btn-mob-build'),

        comboBanner: $('combo-banner'),
        comboCount: $('combo-count'),
        stageBubble: $('stage-bubble'),
        stageBubbleImg: $('stage-bubble-img'),
        stageBubbleText: $('stage-bubble-text'),
        exCutin: $('ex-cutin'),
        exCutinImg: $('ex-cutin-img'),
        exCutinName: $('ex-cutin-name'),
        exCutinLine: $('ex-cutin-line'),
        bossBanner: $('boss-banner'),
        bossBannerName: $('boss-banner-name'),
        bossBannerDesc: $('boss-banner-desc'),
        toastBox: $('toast-box'),

        overlayStart: $('overlay-start'),
        overlayUpgrade: $('overlay-upgrade'),
        overlayVictory: $('overlay-victory'),
        overlayGameover: $('overlay-gameover'),
        overlayCodex: $('overlay-codex'),

        recBestWave: $('rec-best-wave'),
        recHighScore: $('rec-high-score'),
        recMaxCombo: $('rec-max-combo'),
        launcherGrid: $('launcher-grid'),

        upgradeBadge: $('upgrade-badge'),
        upgradeTitle: $('upgrade-title'),
        upgradeSubtitle: $('upgrade-subtitle'),
        upgradeCards: $('upgrade-cards'),

        victoryStats: $('victory-stats'),
        gameoverStats: $('gameover-stats'),
        gameoverReason: $('gameover-reason'),
        codexBody: $('codex-body'),

        btnResume: $('btn-resume-game'),
        btnStart: $('btn-start-game'),
        btnOpenCodex: $('btn-open-codex'),
        btnCloseCodex: $('btn-close-codex'),
        btnCodexHud: $('btn-codex-hud'),
        btnBgm: $('btn-bgm'),
        btnBgmNext: $('btn-bgm-next'),
        bgmEq: $('bgm-eq'),
        bgmTrackTitle: $('bgm-track-title'),
        bgmTrackBpm: $('bgm-track-bpm'),
        btnMute: $('btn-mute'),
        btnMenu: $('btn-menu'),
        btnUltimate: $('btn-ultimate'),
        ultFill: $('ult-fill'),
        ultAvatar: $('ult-avatar'),
        ultIcon: $('ult-icon'),
        ultName: $('ult-name'),
        ultStatus: $('ult-status'),
        btnSpeed: $('btn-speed'),
        hudSpeed: $('hud-speed'),
        btnRecall: $('btn-recall'),

        btnEnterEndless: $('btn-enter-endless'),
        btnVictoryMenu: $('btn-victory-menu'),
        btnRestartQuick: $('btn-restart-quick'),
        btnGameoverMenu: $('btn-gameover-menu')
      };
    }

    getActiveStudent() {
      return NR.LAUNCHERS.find((l) => l.id === this.state.launcherId) || NR.LAUNCHERS[0];
    }

    syncStudentVisuals() {
      const lc = this.getActiveStudent();
      if (this.dom.hudStudentImg) this.dom.hudStudentImg.src = lc.portrait;
      if (this.dom.hudStudentSchool) this.dom.hudStudentSchool.textContent = lc.school;
      if (this.dom.hudLauncherTag) this.dom.hudLauncherTag.textContent = lc.name;
      if (this.dom.ultAvatar) this.dom.ultAvatar.src = lc.portrait;
      if (this.dom.stageBubbleImg) this.dom.stageBubbleImg.src = lc.portrait;
      if (this.dom.exCutinImg) this.dom.exCutinImg.src = lc.portrait;
    }

    sayStudentQuote(key) {
      const lc = this.getActiveStudent();
      const line = lc.quotes && lc.quotes[key];
      if (!line) return;
      if (this.dom.hudStudentQuote) {
        this.dom.hudStudentQuote.textContent = `「${line}」`;
      }
      this.dom.stageBubbleImg.src = lc.portrait;
      this.dom.stageBubbleText.textContent = line;
      this.dom.stageBubble.classList.remove('hidden');
      clearTimeout(this.bubbleTimer);
      this.bubbleTimer = setTimeout(() => {
        this.dom.stageBubble.classList.add('hidden');
      }, 2800);
    }

    showExCutin(lc) {
      this.dom.exCutinImg.src = lc.portrait;
      this.dom.exCutinName.textContent = lc.ultName;
      this.dom.exCutinLine.textContent = lc.ultLine;
      this.dom.exCutin.classList.remove('hidden');
      clearTimeout(this.cutinTimer);
      this.cutinTimer = setTimeout(() => {
        this.dom.exCutin.classList.add('hidden');
      }, 1150);
    }

    bindEvents() {
      window.addEventListener('resize', () => this.renderer.resize());

      // Unlock Web Audio & start ambient BGM smoothly on first user interaction anywhere
      const unlockAudio = () => NR.Audio.init();
      window.addEventListener('pointerdown', unlockAudio, { passive: true });
      window.addEventListener('keydown', unlockAudio, { passive: true });

      this.dom.btnResume.addEventListener('click', () => {
        if (this.pausedPhase) {
          this.state.phase = this.pausedPhase;
          this.pausedPhase = null;
          this.dom.overlayStart.classList.add('hidden');
          const hasBoss = this.state.bricks.some((b) => !b.dead && b.kind === 'boss');
          NR.Audio.clearManualOverride();
          NR.Audio.setBgmScene(hasBoss ? 'boss' : 'battle');
          this.syncHud();
        }
      });
      this.dom.btnStart.addEventListener('click', () => {
        NR.Audio.init();
        this.pausedPhase = null;
        this.startNewRun(this.selectedLauncherId);
      });
      this.dom.btnRestartQuick.addEventListener('click', () => {
        NR.Audio.init();
        this.pausedPhase = null;
        this.startNewRun(this.selectedLauncherId);
      });
      this.dom.btnGameoverMenu.addEventListener('click', () => {
        this.pausedPhase = null;
        this.showStartMenu(false);
      });
      this.dom.btnVictoryMenu.addEventListener('click', () => {
        this.pausedPhase = null;
        this.showStartMenu(false);
      });
      this.dom.btnMenu.addEventListener('click', () => {
        const canResume = this.state.phase === 'aiming' || this.state.phase === 'shooting';
        if (canResume) this.pausedPhase = this.state.phase;
        this.showStartMenu(canResume);
      });

      this.dom.btnEnterEndless.addEventListener('click', () => {
        this.state.endless = true;
        this.dom.overlayVictory.classList.add('hidden');
        this.showToast('🔥 进入无尽总力战！开启金色 Boss 宝箱！');
        if (this.state.pendingUpgrades.length > 0) {
          this.openNextUpgradeModal();
        } else {
          this.advanceNextTurn();
        }
      });

      const openCodex = (defaultTab) => {
        if (defaultTab) {
          this.codexTab = defaultTab;
          document.querySelectorAll('.tab-btn').forEach((b) => {
            b.classList.toggle('active', b.dataset.tab === defaultTab);
          });
        }
        this.renderCodex();
        this.dom.overlayCodex.classList.remove('hidden');
      };
      this.dom.btnOpenCodex.addEventListener('click', () => openCodex('balls'));
      this.dom.btnCodexHud.addEventListener('click', () => openCodex(this.state.phase === 'menu' ? 'balls' : 'build'));
      this.dom.btnMobBuild.addEventListener('click', () => openCodex('build'));
      this.dom.btnCloseCodex.addEventListener('click', () => {
        this.dom.overlayCodex.classList.add('hidden');
      });

      document.querySelectorAll('.diff-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.diff-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.selectedDifficulty = btn.dataset.diff || 'hard';
        });
      });

      document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.codexTab = btn.dataset.tab;
          this.renderCodex();
        });
      });

      this.dom.btnBgm.addEventListener('click', () => {
        NR.Audio.init();
        this.save.bgmMuted = NR.Audio.toggleBgmMute();
        NR.Roguelike.persistSave(this.save);
        this.syncMuteButton();
        this.syncBgmUi(NR.Audio.getTrackInfo());
      });

      const cycleBgmAction = () => {
        NR.Audio.init();
        if (this.save.bgmMuted) {
          this.save.bgmMuted = NR.Audio.toggleBgmMute();
          NR.Roguelike.persistSave(this.save);
          this.syncMuteButton();
        }
        const info = NR.Audio.cycleTrackManual();
        this.syncBgmUi(info);
        this.showToast(`🎵 切换曲目：${info.title} (${info.bpm} BPM)`);
      };
      this.dom.btnBgmNext.addEventListener('click', cycleBgmAction);
      if (this.dom.btnMobBgmNext) {
        this.dom.btnMobBgmNext.addEventListener('click', cycleBgmAction);
      }

      this.dom.btnMute.addEventListener('click', () => {
        NR.Audio.init();
        this.save.muted = NR.Audio.toggleMute();
        NR.Roguelike.persistSave(this.save);
        this.syncMuteButton();
      });

      this.dom.btnUltimate.addEventListener('click', () => {
        NR.Audio.init();
        this.triggerUltimate();
      });

      this.dom.btnSpeed.addEventListener('click', () => this.cycleSpeed());
      this.dom.btnRecall.addEventListener('click', () => this.recallBalls());

      window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyB') {
          NR.Audio.init();
          this.save.bgmMuted = NR.Audio.toggleBgmMute();
          NR.Roguelike.persistSave(this.save);
          this.syncMuteButton();
          this.syncBgmUi(NR.Audio.getTrackInfo());
        } else if (e.code === 'KeyM') {
          NR.Audio.init();
          this.save.muted = NR.Audio.toggleMute();
          NR.Roguelike.persistSave(this.save);
          this.syncMuteButton();
        } else if (e.code === 'KeyF') {
          this.cycleSpeed();
        } else if (e.code === 'KeyR') {
          this.recallBalls();
        } else if (e.code === 'Space') {
          if (this.state.phase === 'aiming' || this.state.phase === 'shooting') {
            e.preventDefault();
            NR.Audio.init();
            this.triggerUltimate();
          }
        }
      });

      const canvas = this.canvas;
      const getCoords = (e) => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - rect.left) / rect.width) * NR.BOARD.WIDTH,
          y: ((e.clientY - rect.top) / rect.height) * NR.BOARD.HEIGHT
        };
      };

      const updateAimFromPoint = (pt, smooth = false) => {
        const s = this.state;
        const dx = pt.x - s.launchX;
        const dy = pt.y - NR.BOARD.LAUNCH_Y;
        if (dy > 16) {
          s.aim.canceled = true;
          return;
        }
        s.aim.canceled = false;
        let angle = Math.atan2(Math.min(-12, dy), dx);
        const minRad = -Math.PI + 0.21;
        const maxRad = -0.21;
        angle = Math.max(minRad, Math.min(maxRad, angle));
        if (smooth && Number.isFinite(s.aim.angle)) {
          s.aim.angle = s.aim.angle + (angle - s.aim.angle) * 0.72;
        } else {
          s.aim.angle = angle;
        }
      };

      // Prevent long-press context menu & touch scrolling while aiming on phones
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      canvas.addEventListener('pointerdown', (e) => {
        NR.Audio.init();
        if (this.state.phase !== 'aiming') return;
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        const pt = getCoords(e);
        this.state.aim.pointerDown = true;
        this.state.aim.active = true;
        this.state.aim.downX = pt.x;
        this.state.aim.downY = pt.y;
        updateAimFromPoint(pt, false);
      });

      canvas.addEventListener('pointermove', (e) => {
        if (this.state.phase !== 'aiming') return;
        const pt = getCoords(e);
        if (e.pointerType === 'mouse' || this.state.aim.pointerDown) {
          this.state.aim.active = true;
          // Slight smoothing on touch prevents thumb jitter near the launcher
          updateAimFromPoint(pt, e.pointerType === 'touch');
        }
      });

      canvas.addEventListener('pointerup', (e) => {
        if (this.state.phase !== 'aiming' || !this.state.aim.pointerDown) return;
        // On touchscreens, keep the stable pre-lift angle to avoid thumb-lift aim twitch!
        if (e.pointerType !== 'touch') {
          const pt = getCoords(e);
          updateAimFromPoint(pt, false);
        }
        this.state.aim.pointerDown = false;
        if (!this.state.aim.canceled) {
          this.fireVolley(this.state.aim.angle);
        } else {
          this.state.aim.canceled = false;
        }
      });

      canvas.addEventListener('pointercancel', () => {
        this.state.aim.pointerDown = false;
        this.state.aim.canceled = false;
      });

      canvas.addEventListener('pointerleave', () => {
        if (this.state.phase === 'aiming' && !this.state.aim.pointerDown) {
          this.state.aim.active = false;
        }
      });
    }

    /* ======================================================================
       BLUE ARCHIVE STUDENT ROSTER SELECTOR
       ====================================================================== */
    renderLauncherSelector() {
      const grid = this.dom.launcherGrid;
      grid.innerHTML = '';
      for (const lc of NR.LAUNCHERS) {
        const card = document.createElement('div');
        card.className = 'launcher-card' + (lc.id === this.selectedLauncherId ? ' selected' : '');
        card.innerHTML = `
          <div class="lc-top">
            <img class="lc-portrait" src="${lc.portrait}" alt="${lc.name}" />
            <div class="lc-title-wrap">
              <span class="lc-school">${lc.school}</span>
              <span class="lc-name">${lc.name}</span>
            </div>
          </div>
          <div class="lc-balls">${lc.starterDesc}</div>
          <div class="lc-ult"><strong>${lc.ultName}</strong>：${lc.ultDesc}</div>
        `;
        card.addEventListener('click', () => {
          this.selectedLauncherId = lc.id;
          this.state.launcherId = lc.id;
          this.renderLauncherSelector();
          this.syncStudentVisuals();
          if (this.dom.hudStudentQuote && lc.quotes) {
            this.dom.hudStudentQuote.textContent = `「${lc.quotes.start}」`;
          }
        });
        grid.appendChild(card);
      }
    }

    syncStartRecords() {
      this.dom.recBestWave.textContent = this.save.bestWave;
      this.dom.recHighScore.textContent = this.save.highScore.toLocaleString();
      this.dom.recMaxCombo.textContent = this.save.maxCombo;
    }

    syncMuteButton() {
      this.dom.btnMute.textContent = this.save.muted ? '🔇' : '🔊';
      this.dom.btnMute.classList.toggle('muted-btn', !!this.save.muted);
      if (this.dom.btnBgm) {
        this.dom.btnBgm.classList.toggle('active-bgm', !this.save.bgmMuted);
        this.dom.btnBgm.classList.toggle('muted-btn', !!this.save.bgmMuted);
      }
      if (this.dom.bgmEq) {
        this.dom.bgmEq.classList.toggle('paused', !!this.save.bgmMuted);
      }
    }

    syncBgmUi(info) {
      if (!info) return;
      if (this.dom.bgmTrackTitle) this.dom.bgmTrackTitle.textContent = info.title;
      if (this.dom.bgmTrackBpm) this.dom.bgmTrackBpm.textContent = `${info.bpm} BPM`;
      if (this.dom.bgmEq) this.dom.bgmEq.classList.toggle('paused', !!this.save.bgmMuted);
    }

    showStartMenu(allowResume = false) {
      this.state.phase = 'menu';
      NR.Audio.clearManualOverride();
      NR.Audio.setBgmScene('menu');
      this.dom.overlayUpgrade.classList.add('hidden');
      this.dom.overlayVictory.classList.add('hidden');
      this.dom.overlayGameover.classList.add('hidden');
      this.dom.overlayCodex.classList.add('hidden');
      this.dom.bossBanner.classList.add('hidden');
      this.dom.comboBanner.classList.add('hidden');
      this.dom.exCutin.classList.add('hidden');
      this.dom.btnResume.classList.toggle('hidden', !allowResume);
      this.dom.overlayStart.classList.remove('hidden');
      this.syncStartRecords();
      this.renderLauncherSelector();
    }

    startNewRun(launcherId) {
      this.initEmptyState();
      const s = this.state;
      const lc = NR.LAUNCHERS.find((l) => l.id === launcherId) || NR.LAUNCHERS[0];
      const diff = NR.DIFFICULTIES[this.selectedDifficulty] || NR.DIFFICULTIES.hard;
      s.launcherId = lc.id;
      s.difficulty = diff.id;
      s.hp = diff.playerHp;
      s.maxHp = diff.playerHp;
      s.ultMax = lc.ultChargeNeeded;
      s.ultEnergy = Math.round(lc.ultChargeNeeded * 0.15);

      for (const [bId, cnt] of Object.entries(lc.starterBalls)) {
        s.inventory.balls[bId] = { count: cnt, level: 1 };
        this.save.discoveredBalls[bId] = true;
      }
      NR.Roguelike.persistSave(this.save);

      this.dom.overlayStart.classList.add('hidden');
      this.dom.overlayGameover.classList.add('hidden');
      this.dom.overlayVictory.classList.add('hidden');
      this.dom.overlayUpgrade.classList.add('hidden');

      NR.Roguelike.spawnNormalWave(s, 1);
      for (const b of s.bricks) {
        b.row += 1;
        b.syncTargetPosition();
        b.y = b.targetY;
      }
      for (const p of s.pickups) {
        p.row += 1;
        p.syncTargetPosition();
        p.y = p.targetY;
      }
      NR.Roguelike.spawnNormalWave(s, 1);

      s.phase = 'aiming';
      s.aim.active = true;
      s.aim.angle = -Math.PI * 0.42;
      NR.Audio.clearManualOverride();
      NR.Audio.setBgmScene('battle');
      this.syncStudentVisuals();
      this.syncHud();
      this.sayStudentQuote('start');
    }

    /* ======================================================================
       VOLLEY LAUNCH, SPEED, RECALL & BLUE ARCHIVE EX SKILLS
       ====================================================================== */
    buildInterleavedVolleyQueue() {
      const inv = this.state.inventory.balls;
      const specials = [];
      const normals = [];

      for (const [id, entry] of Object.entries(inv)) {
        if (entry.count <= 0) continue;
        for (let i = 0; i < entry.count; i++) {
          if (id === 'normal') normals.push({ type: 'normal', level: entry.level });
          else specials.push({ type: id, level: entry.level });
        }
      }

      specials.sort((a, b) => {
        const sa = NR.SUPER_WEAPONS[a.type] ? 1 : 0;
        const sb = NR.SUPER_WEAPONS[b.type] ? 1 : 0;
        return sb - sa;
      });

      const queue = [];
      const total = specials.length + normals.length;
      let si = 0;
      let ni = 0;
      for (let i = 0; i < total; i++) {
        const wantSpecial =
          si < specials.length &&
          (ni >= normals.length || (i % Math.max(1, Math.floor(total / Math.max(1, specials.length))) === 0));
        if (wantSpecial) queue.push(specials[si++]);
        else if (ni < normals.length) queue.push(normals[ni++]);
        else if (si < specials.length) queue.push(specials[si++]);
      }
      return queue;
    }

    fireVolley(angle) {
      const s = this.state;
      if (s.phase !== 'aiming') return;

      s.phase = 'shooting';
      s.aim.active = false;
      s.lastShotAngle = angle;
      s.volleyQueue = this.buildInterleavedVolleyQueue();
      s.fireTimer = 0;
      s.volleyTime = 0;
      s.autoSpedUp = false;
      s.firstLanded = false;
      s.nextLaunchX = s.launchX;
      s.firstHitThisVolley = false;
      s.combo = 0;
      s.comboQuote30Fired = false;
      s.comboQuote100Fired = false;
      s.overloadTriggerAt = 40;

      if (s.inventory.relics.turbo_core) {
        this.gainUltEnergy(s.ultMax * 0.18);
      }

      this.dom.btnRecall.disabled = false;
      this.syncHud();
    }

    spawnBallFromQueue() {
      const s = this.state;
      const item = s.volleyQueue.shift();
      if (!item) return;

      const B = NR.BOARD;
      const ang = s.lastShotAngle;
      const splitsLeft =
        item.type === 'split'
          ? item.level
          : item.type === 'prism' || item.type === 'thunder_swarm'
            ? 2
            : 0;

      s.balls.push(
        new NR.Ball({
          x: s.launchX,
          y: B.LAUNCH_Y,
          vx: Math.cos(ang) * B.BALL_SPEED,
          vy: Math.sin(ang) * B.BALL_SPEED,
          type: item.type,
          level: item.level,
          splitsLeft
        })
      );
    }

    cycleSpeed() {
      const s = this.state;
      s.speedMult = s.speedMult === 1 ? 2 : s.speedMult === 2 ? 4 : 1;
      this.dom.hudSpeed.textContent = `${s.speedMult}x`;
    }

    recallBalls() {
      const s = this.state;
      if (s.phase !== 'shooting') return;
      s.volleyQueue.length = 0;
      if (!s.firstLanded) {
        s.firstLanded = true;
        s.nextLaunchX = s.launchX;
      }
      for (const b of s.balls) b.returning = true;
      this.dom.btnRecall.disabled = true;
    }

    gainUltEnergy(amount) {
      const s = this.state;
      const mult = s.inventory.relics.turbo_core ? 1.6 : 1.0;
      s.ultEnergy = Math.min(s.ultMax, s.ultEnergy + amount * mult);
      this.syncUltimateButton();
    }

    triggerUltimate() {
      const s = this.state;
      if (s.phase !== 'aiming' && s.phase !== 'shooting') return;
      if (s.ultEnergy < s.ultMax) return;

      const lc = this.getActiveStudent();
      s.ultEnergy = 0;
      NR.Audio.playUltimate();
      this.showExCutin(lc);
      s.shake = Math.max(s.shake, 10);
      s.hitstop = 0.16; // Brief dramatic anime cut-in freeze frame!

      const B = NR.BOARD;
      const powerBase = this.getEffectiveBaseDamage();
      const aliveBricks = s.bricks.filter((b) => !b.dead);

      if (s.launcherId === 'pulse') {
        const colScores = new Array(B.COLS).fill(0);
        for (const b of aliveBricks) {
          for (let c = b.col; c < b.col + b.wCells; c++) colScores[c] += b.hp;
        }
        const cols = [0, 1, 2, 3, 4, 5, 6].sort((a, b) => colScores[b] - colScores[a]).slice(0, 3);
        for (const col of cols) {
          const lx = B.WALL_PAD + (col + 0.5) * B.CELL_W;
          s.fx.spawnLaser(lx, B.TOP_PAD, lx, B.DANGER_Y, '#1ea7ff', 28, 0.52);
          for (const br of aliveBricks) {
            if (!br.dead && col >= br.col && col < br.col + br.wCells) {
              this.applyDamage(br, powerBase * 7.5, { color: '#0d85e8', bypassShield: true, isCrit: true });
            }
          }
        }
      } else if (s.launcherId === 'storm') {
        const strikes = Math.min(28, Math.max(8, aliveBricks.length * 2));
        for (let i = 0; i < strikes; i++) {
          const targets = s.bricks.filter((b) => !b.dead);
          if (targets.length === 0) break;
          const t = targets[Math.floor(Math.random() * targets.length)];
          s.fx.spawnLightning(B.WIDTH / 2 + (Math.random() - 0.5) * 180, B.TOP_PAD, t.cx, t.cy, '#ffae00', 0.32);
          this.applyDamage(t, powerBase * 3.8, { color: '#d97706', bypassShield: true });
        }
      } else if (s.launcherId === 'phantom') {
        const current = s.balls.filter((b) => !b.dead && !b.returning);
        if (current.length >= 2) {
          let spawned = 0;
          for (const b of current) {
            if (s.balls.length >= B.MAX_ACTIVE_BALLS || spawned >= 50) break;
            const ang = Math.atan2(b.vy, b.vx) + (Math.random() < 0.5 ? 0.24 : -0.24);
            s.balls.push(
              new NR.Ball({
                x: b.x,
                y: b.y,
                vx: Math.cos(ang) * B.BALL_SPEED,
                vy: Math.sin(ang) * B.BALL_SPEED,
                type: b.type,
                level: b.level,
                isClone: true,
                dmgMult: 0.9
              })
            );
            spawned++;
          }
          s.fx.spawnRing(B.WIDTH / 2, B.HEIGHT * 0.45, 220, '#ff66a8', 0.45, 6);
        } else {
          if (s.phase === 'aiming') {
            s.phase = 'shooting';
            s.aim.active = false;
            s.firstLanded = false;
            s.nextLaunchX = s.launchX;
            s.combo = 0;
            s.volleyTime = 0;
            s.autoSpedUp = false;
            s.firstHitThisVolley = false;
            s.overloadTriggerAt = 40;
            this.dom.btnRecall.disabled = false;
          }
          for (let i = 0; i < 14; i++) {
            const fan = -Math.PI + 0.35 + (i / 13) * (Math.PI - 0.7);
            s.balls.push(
              new NR.Ball({
                x: s.launchX,
                y: B.LAUNCH_Y,
                vx: Math.cos(fan) * B.BALL_SPEED,
                vy: Math.sin(fan) * B.BALL_SPEED,
                type: i % 3 === 0 ? 'split' : 'normal',
                level: 2,
                isClone: true,
                splitsLeft: i % 3 === 0 ? 1 : 0,
                dmgMult: 1.0
              })
            );
          }
        }
      } else if (s.launcherId === 'singularity') {
        s.freezeNextDescent = true;
        s.fx.spawnRing(B.WIDTH / 2, B.DANGER_Y * 0.5, 280, '#9b5cff', 0.52, 7);
        s.fx.spawnBlackhole(B.WIDTH / 2, B.DANGER_Y * 0.48, 130, powerBase * 2.2, true);
        for (const br of aliveBricks) {
          this.applyDamage(br, powerBase * 5.2, { color: '#7c3aed', bypassShield: true });
        }
      }

      if (s.phase === 'aiming') {
        s.bricks = s.bricks.filter((b) => !b.dead);
        if (s.justClearedCampaign) {
          s.justClearedCampaign = false;
          this.triggerCampaignVictory();
          return;
        }
        const boardCleared = s.bricks.length === 0;
        if (boardCleared) {
          s.score += s.wave * 250;
          if (s.inventory.relics.nano_vamp) this.healPlayer(14);
          s.returnToAimingAfterUpgrade = false;
          if (s.pendingUpgrades.length > 0) this.openNextUpgradeModal();
          else this.advanceNextTurn();
          return;
        }
        if (s.pendingUpgrades.length > 0) {
          s.returnToAimingAfterUpgrade = true;
          this.openNextUpgradeModal();
          return;
        }
      }

      this.syncHud();
    }

    /* ======================================================================
       COMBAT, SPECIAL BALLS & SUPER-WEAPON TRIGGERS
       ====================================================================== */
    getEffectiveBaseDamage() {
      const s = this.state;
      const lvlScale = 1 + (s.level - 1) * 0.14;
      const comboAmp = s.inventory.relics.combo_amp
        ? 1 + Math.floor(s.combo / 25) * 0.14
        : 1.0;
      return s.baseDamage * lvlScale * s.damageMultBonus * comboAmp;
    }

    handleBrickHit(ball, brick, hit) {
      const s = this.state;
      const def = NR.getBallDef(ball.type);

      s.combo++;
      if (s.combo > s.maxCombo) s.maxCombo = s.combo;
      this.gainUltEnergy(1);

      if (s.combo >= 30 && !s.comboQuote30Fired) {
        s.comboQuote30Fired = true;
        this.sayStudentQuote('combo30');
      } else if (s.combo >= 100 && !s.comboQuote100Fired) {
        s.comboQuote100Fired = true;
        this.sayStudentQuote('combo100');
      }

      if (s.inventory.relics.overload_coil && s.combo >= s.overloadTriggerAt) {
        s.overloadTriggerAt += 40;
        this.triggerOverloadCoil();
      }

      let dmg = this.getEffectiveBaseDamage() * (def.dmgMult || 1.0) * ball.dmgMult;
      if (ball.level > 1) dmg *= 1 + (ball.level - 1) * 0.2;

      if (s.inventory.relics.kinetic_wall && ball.wallBounces > 0) {
        dmg *= 1 + Math.min(6, ball.wallBounces) * 0.22;
      }
      if (s.inventory.relics.ceiling_king && ball.hitCeiling) {
        dmg *= 1.45;
      }

      let critChance = 0.06;
      if (s.inventory.relics.crit_prism) critChance += 0.24;
      if (s.inventory.relics.holo_sight) critChance += 0.12;
      const isCrit = Math.random() < critChance;
      if (isCrit) dmg *= 2.0;

      const isFrontShielded =
        (brick.kind === 'shield' || (brick.kind === 'boss' && brick.bossMeta && brick.bossMeta.hasFrontShield)) &&
        hit.face === 'bottom';

      let finalDmg = dmg;
      if (isFrontShielded) {
        finalDmg *= 0.15;
        s.fx.spawnText(hit.hitX, hit.hitY - 6, '饼干盾!', '#0d85e8', 11);
      } else if (brick.kind === 'shield' && hit.face !== 'bottom') {
        finalDmg *= 1.3;
      }

      NR.Audio.playHit(s.combo, isCrit, isFrontShielded);
      s.fx.spawnParticles(hit.hitX, hit.hitY, isCrit ? '#ffb81c' : def.color, isCrit ? 8 : 5, 160);

      if (!s.firstHitThisVolley) {
        s.firstHitThisVolley = true;
        if (s.inventory.relics.first_strike) {
          this.triggerExplosion(hit.hitX, hit.hitY, 120, this.getEffectiveBaseDamage() * 5.0, '#ff5692', true);
        }
      }

      if (ball.type === 'frost' || ball.type === 'prism' || ball.isPrismClone) {
        brick.fragileTurns = 2;
        brick.fragileMult = ball.type === 'prism' || ball.isPrismClone ? 1.5 : 1.35;
      }

      const killed = this.applyDamage(brick, finalDmg, {
        isCrit,
        color: isCrit ? '#e58e00' : '#1d3152',
        bypassShield: false
      });

      this.triggerBallSpecialEffect(ball, brick, hit);
      this.syncComboOverlay();

      const canPierce = ball.type === 'frost' || ball.type === 'prism' || ball.isPrismClone;
      return canPierce && killed;
    }

    triggerBallSpecialEffect(ball, brick, hit) {
      const s = this.state;
      const base = this.getEffectiveBaseDamage();
      const lvl = ball.level || 1;

      if (ball.type === 'laser') {
        const dualAxis = lvl >= 3 && Math.random() < 0.35;
        const horizontal = Math.random() < 0.55;
        const laserDmg = base * (0.72 + lvl * 0.16);
        if (horizontal || dualAxis) this.fireRowLaser(brick.cy, laserDmg, '#1ea7ff');
        if (!horizontal || dualAxis) this.fireColLaser(brick.cx, laserDmg, '#ff66a8');
      } else if (ball.type === 'lightning' || ball.isElectricClone) {
        const jumps = ball.isElectricClone ? 2 : 2 + lvl;
        const arcDmg = base * (ball.isElectricClone ? 0.55 : 0.68 + lvl * 0.15);
        this.fireChainLightning(brick, jumps, arcDmg, '#ffae00');
      } else if (ball.type === 'bomb') {
        const rad = 92 + lvl * 10;
        const boomDmg = base * (0.85 + lvl * 0.22);
        this.triggerExplosion(hit.hitX, hit.hitY, rad, boomDmg, '#ff5294', false);
      } else if (ball.type === 'split' && ball.splitsLeft > 0) {
        ball.splitsLeft--;
        this.spawnSplitClones(ball, 2, 0.68 + lvl * 0.08, false, false);
      } else if (ball.type === 'blackhole') {
        const rad = 84 + lvl * 9;
        s.fx.spawnBlackhole(hit.hitX, hit.hitY, rad, base * (0.45 + lvl * 0.12), false);
      } else if (ball.type === 'railgun') {
        const megaDmg = base * 1.35;
        this.fireRowLaser(brick.cy, megaDmg, '#ffb81c', 14);
        this.fireColLaser(brick.cx, megaDmg, '#1ea7ff', 14);
        this.fireChainLightning(brick, 4, base * 1.0, '#ffb81c');
        s.shake = Math.max(s.shake, 4.5);
      } else if (ball.type === 'supernova') {
        s.fx.spawnBlackhole(hit.hitX, hit.hitY, 125, base * 0.9, true);
      } else if (ball.type === 'prism' && ball.splitsLeft > 0) {
        ball.splitsLeft--;
        this.spawnSplitClones(ball, 3, 0.85, false, true);
      } else if (ball.type === 'thunder_swarm') {
        this.fireChainLightning(brick, 3, base * 0.85, '#ffb81c');
        if (ball.splitsLeft > 0) {
          ball.splitsLeft--;
          this.spawnSplitClones(ball, 2, 0.78, true, false);
        }
      }
    }

    fireRowLaser(y, dmg, color, width = 9) {
      const s = this.state;
      const B = NR.BOARD;
      NR.Audio.playLaser();
      s.fx.spawnLaser(B.WALL_PAD, y, B.WIDTH - B.WALL_PAD, y, color, width, 0.22);
      for (const br of s.bricks) {
        if (!br.dead && y >= br.y - 4 && y <= br.y + br.h + 4) {
          this.applyDamage(br, dmg, { color, bypassShield: true, silentText: true });
        }
      }
    }

    fireColLaser(x, dmg, color, width = 9) {
      const s = this.state;
      const B = NR.BOARD;
      NR.Audio.playLaser();
      s.fx.spawnLaser(x, B.TOP_PAD, x, B.DANGER_Y, color, width, 0.22);
      for (const br of s.bricks) {
        if (!br.dead && x >= br.x - 4 && x <= br.x + br.w + 4) {
          this.applyDamage(br, dmg, { color, bypassShield: true, silentText: true });
        }
      }
    }

    fireChainLightning(sourceBrick, maxJumps, dmg, color) {
      const s = this.state;
      NR.Audio.playLightning();
      const others = s.bricks
        .filter((b) => !b.dead && b.id !== sourceBrick.id)
        .map((b) => ({ b, d: Math.hypot(b.cx - sourceBrick.cx, b.cy - sourceBrick.cy) }))
        .filter((o) => o.d < 210)
        .sort((a, b) => a.d - b.d)
        .slice(0, maxJumps);

      let prevX = sourceBrick.cx;
      let prevY = sourceBrick.cy;
      for (const item of others) {
        if (item.b.dead) continue;
        s.fx.spawnLightning(prevX, prevY, item.b.cx, item.b.cy, color, 0.2);
        this.applyDamage(item.b, dmg, { color, bypassShield: true, silentText: true });
        prevX = item.b.cx;
        prevY = item.b.cy;
      }
    }

    triggerExplosion(x, y, radius, dmg, color, big) {
      const s = this.state;
      NR.Audio.playExplosion(big);
      s.fx.spawnRing(x, y, radius, color, big ? 0.38 : 0.28, big ? 6 : 4);
      s.fx.spawnParticles(x, y, color, big ? 18 : 10, big ? 250 : 185);
      s.shake = Math.max(s.shake, big ? 7.5 : 3.2);
      if (big) s.hitstop = Math.max(s.hitstop, 0.025);

      for (const br of s.bricks) {
        if (br.dead) continue;
        const dist = Math.hypot(br.cx - x, br.cy - y);
        if (dist <= radius + Math.max(br.w, br.h) * 0.45) {
          this.applyDamage(br, dmg, { color, bypassShield: true, silentText: !big });
        }
      }
    }

    spawnSplitClones(ball, count, dmgMult, isElectric, isPrism) {
      const s = this.state;
      const B = NR.BOARD;
      const baseAngle = Math.atan2(ball.vy, ball.vx);
      const spread = count === 3 ? [-0.45, 0, 0.45] : [-0.42, 0.42];
      for (let i = 0; i < spread.length; i++) {
        if (s.balls.length >= B.MAX_ACTIVE_BALLS) break;
        const ang = baseAngle + spread[i];
        s.balls.push(
          new NR.Ball({
            x: ball.x,
            y: ball.y,
            vx: Math.cos(ang) * B.BALL_SPEED,
            vy: Math.sin(ang) * B.BALL_SPEED,
            type: isElectric ? 'lightning' : isPrism ? 'frost' : 'normal',
            level: ball.level,
            isClone: true,
            isElectricClone: isElectric,
            isPrismClone: isPrism,
            dmgMult
          })
        );
      }
    }

    triggerOverloadCoil() {
      const s = this.state;
      const B = NR.BOARD;
      const targets = s.bricks.filter((b) => !b.dead);
      if (targets.length === 0) return;
      const dmg = this.getEffectiveBaseDamage() * 8.0;
      for (let i = 0; i < Math.min(3, targets.length); i++) {
        const t = targets[Math.floor(Math.random() * targets.length)];
        if (t.dead) continue;
        s.fx.spawnLightning(t.cx, B.TOP_PAD, t.cx, t.cy, '#1ea7ff', 0.26);
        this.applyDamage(t, dmg, { color: '#0d85e8', isCrit: true, bypassShield: true });
      }
      NR.Audio.playLightning();
    }

    applyDamage(brick, rawDmg, opts = {}) {
      if (brick.dead) return false;
      const s = this.state;

      let dmg = rawDmg;
      if (brick.fragileTurns > 0) dmg *= brick.fragileMult || 1.35;
      dmg = Math.max(1, Math.round(dmg));

      brick.hp -= dmg;
      brick.hitFlash = 1.0;
      brick.hitScale = brick.kind === 'boss' ? 1.04 : 1.1;

      let executed = false;
      if (
        brick.hp > 0 &&
        brick.kind !== 'boss' &&
        s.inventory.relics.exec_chip &&
        brick.hp / brick.maxHp <= 0.2
      ) {
        brick.hp = 0;
        executed = true;
      }

      if (!opts.silentText || opts.isCrit || executed) {
        const txt = executed ? '💮 满分!' : opts.isCrit ? `${dmg}!` : `${dmg}`;
        s.fx.spawnText(
          brick.cx,
          brick.y + 6,
          txt,
          executed ? '#ff3377' : opts.color || '#1d3152',
          opts.isCrit || executed ? 16 : 12.5
        );
      }

      const diffScoreMult = (NR.DIFFICULTIES[s.difficulty] && NR.DIFFICULTIES[s.difficulty].scoreMult) || 1.0;
      s.score += Math.round(dmg * diffScoreMult);

      if (brick.hp <= 0) {
        this.killBrick(brick, executed);
        return true;
      }
      return false;
    }

    killBrick(brick, executed) {
      if (brick.dead) return;
      brick.dead = true;
      const s = this.state;

      const isBoss = brick.kind === 'boss';
      const isElite = brick.kind === 'shield' || brick.kind === 'splitter' || brick.kind === 'healer';
      NR.Audio.playBreak(isBoss || isElite);
      s.fx.spawnParticles(brick.cx, brick.cy, isBoss ? '#ffbe2e' : '#ff66a8', isBoss ? 36 : 12, isBoss ? 290 : 190);
      s.fx.spawnParticles(brick.cx, brick.cy, '#1ea7ff', isBoss ? 20 : 6, 170);

      const diffScoreMult = (NR.DIFFICULTIES[s.difficulty] && NR.DIFFICULTIES[s.difficulty].scoreMult) || 1.0;
      s.score += Math.round(brick.maxHp * (isBoss ? 5 : 1.5) * diffScoreMult);
      this.gainXp(brick.xpValue + (executed ? 2 : 0));

      if ((isElite || isBoss) && s.inventory.relics.nano_vamp) {
        this.healPlayer(12);
      }

      if (brick.kind === 'barrel') {
        const boomDmg = Math.max(this.getEffectiveBaseDamage() * 5.8, brick.maxHp * 1.9);
        this.triggerExplosion(brick.cx, brick.cy, 124, boomDmg, '#ff5692', true);
      }

      if (brick.kind === 'splitter') {
        const B = NR.BOARD;
        const miniHp = Math.max(12, Math.round(brick.maxHp * 0.46));
        for (const dc of [-1, 1]) {
          const nc = brick.col + dc;
          if (nc < 0 || nc >= B.COLS) continue;
          const occupied = s.bricks.some(
            (o) => !o.dead && nc >= o.col && nc < o.col + o.wCells && brick.row >= o.row && brick.row < o.row + o.hCells
          );
          if (!occupied) {
            s.bricks.push(new NR.Brick({ col: nc, row: brick.row, kind: 'normal', hp: miniHp, xpValue: 6 }));
          }
        }
      }

      if (isBoss) {
        s.shake = 14;
        s.hitstop = 0.08;
        s.fx.spawnRing(brick.cx, brick.cy, 240, '#ffbe2e', 0.6, 8);
        s.pendingUpgrades.push({ isBossChest: true });
        this.showToast(`🏆 击败 ${brick.bossMeta ? brick.bossMeta.name : 'BOSS'}！获得金色补给箱！`);
        // Return smoothly to upbeat battle track once Total Assault Boss falls
        if (!s.bricks.some((o) => !o.dead && o.kind === 'boss')) {
          NR.Audio.clearManualOverride();
          NR.Audio.setBgmScene('battle');
        }
        if (s.wave === NR.BOARD.MAX_WAVE_CAMPAIGN && !s.endless) {
          s.justClearedCampaign = true;
        }
      }
    }

    gainXp(amount) {
      const s = this.state;
      s.xp += amount;
      while (s.xp >= s.xpNext) {
        s.xp -= s.xpNext;
        s.level++;
        s.xpNext = Math.round(95 + (s.level - 1) * 56 + Math.pow(s.level - 1, 1.45) * 18);
        s.pendingUpgrades.push({ isBossChest: false });
      }
    }

    healPlayer(amount) {
      const s = this.state;
      const before = s.hp;
      s.hp = Math.min(s.maxHp, s.hp + amount);
      if (s.hp > before) {
        s.fx.spawnText(s.launchX, NR.BOARD.LAUNCH_Y - 26, `+${Math.round(s.hp - before)} ♥`, '#12b886', 14);
      }
    }

    /* ======================================================================
       END OF VOLLEY -> UPGRADES -> ADVANCE -> NEXT WAVE
       ====================================================================== */
    onVolleyFinished() {
      const s = this.state;
      s.balls.length = 0;
      s.launchX = s.nextLaunchX;
      this.dom.btnRecall.disabled = true;
      this.dom.comboBanner.classList.add('hidden');

      s.bricks = s.bricks.filter((b) => !b.dead);
      s.pickups = s.pickups.filter((p) => !p.collected);

      if (s.bricks.length === 0) {
        s.score += s.wave * 250;
        this.showToast(`✨ PERFECT CLEAR! 清屏加分 +${s.wave * 250}`);
        if (s.inventory.relics.nano_vamp) this.healPlayer(14);
      }

      if (s.justClearedCampaign) {
        s.justClearedCampaign = false;
        this.triggerCampaignVictory();
        return;
      }

      if (s.pendingUpgrades.length > 0) {
        this.openNextUpgradeModal();
        return;
      }

      this.advanceNextTurn();
    }

    openNextUpgradeModal() {
      const s = this.state;
      const next = s.pendingUpgrades.shift();
      if (!next) {
        this.advanceNextTurn();
        return;
      }

      s.phase = 'upgrading';
      const choices = NR.Roguelike.generateUpgradeChoices(s, next.isBossChest);
      const hasSuper = choices.some((c) => c.kind === 'super');
      NR.Audio.playLevelUp(hasSuper || next.isBossChest);

      this.dom.upgradeBadge.textContent = next.isBossChest
        ? '🏆 总力战补给 · 金色传说宝箱'
        : `★ LEVEL ${s.level} · 战术补给三选一`;
      this.dom.upgradeBadge.className = 'upgrade-badge' + (next.isBossChest ? ' boss-chest' : '');
      this.dom.upgradeTitle.textContent = hasSuper ? '✨ 金色【联合奥义】觉醒就绪！' : '老师，请选择一项强化！';
      this.dom.upgradeSubtitle.textContent = hasSuper
        ? '双球羁绊达成！立即觉醒超强金色联合奥义'
        : '扩充魔弹编队或装备学园饰品，凑齐配方觉醒联合奥义';

      const container = this.dom.upgradeCards;
      container.innerHTML = '';

      for (const card of choices) {
        const el = document.createElement('button');
        el.className = `upg-card type-${card.kind}`;
        const tagClass =
          card.kind === 'super' ? 'tag-gold' : card.kind === 'relic' ? 'tag-violet' : 'tag-cyan';
        el.innerHTML = `
          <div class="upg-icon">${card.icon}</div>
          <div class="upg-body">
            <div class="upg-top">
              <span class="upg-name">${card.name}</span>
              <span class="upg-tag ${tagClass}">${card.tag}</span>
            </div>
            <div class="upg-desc">${card.desc}</div>
            ${card.synergy ? `<div class="upg-synergy">${card.synergy}</div>` : ''}
          </div>
        `;
        el.addEventListener('click', () => this.applyUpgradeChoice(card));
        container.appendChild(el);
      }

      this.dom.overlayUpgrade.classList.remove('hidden');
      this.syncHud();
    }

    applyUpgradeChoice(card) {
      const s = this.state;
      const inv = s.inventory;

      if (card.kind === 'super') {
        inv.balls[card.id] = { count: 2, level: 1 };
        this.save.discoveredSupers[card.id] = true;
        NR.Audio.playLevelUp(true);
        this.showToast(`🌟 联合奥义【${card.name}】×2 装填完毕！`);
        this.sayStudentQuote('super');
      } else if (card.kind === 'ball') {
        const cur = inv.balls[card.id];
        if (!cur || cur.count === 0) inv.balls[card.id] = { count: 2, level: 1 };
        else {
          cur.count += 1;
          cur.level += 1;
        }
        this.save.discoveredBalls[card.id] = true;
      } else if (card.kind === 'relic') {
        inv.relics[card.id] = true;
        this.save.discoveredRelics[card.id] = true;
        if (card.id === 'nano_vamp') {
          s.maxHp += 15;
          this.healPlayer(20);
        } else if (card.id === 'ball_factory') {
          inv.balls.normal = inv.balls.normal || { count: 0, level: 1 };
          inv.balls.normal.count += 3;
        }
      } else if (card.kind === 'overclock') {
        if (card.id === 'overclock_0') {
          s.damageMultBonus += 0.2;
          this.healPlayer(20);
        } else {
          inv.balls.normal.count += 4;
          s.damageMultBonus += 0.1;
        }
      }

      NR.Roguelike.persistSave(this.save);
      this.dom.overlayUpgrade.classList.add('hidden');
      this.syncHud();

      if (s.pendingUpgrades.length > 0) {
        this.openNextUpgradeModal();
      } else if (s.returnToAimingAfterUpgrade) {
        s.returnToAimingAfterUpgrade = false;
        s.phase = 'aiming';
        this.syncHud();
      } else {
        this.advanceNextTurn();
      }
    }

    advanceNextTurn() {
      const s = this.state;
      const B = NR.BOARD;

      const diff = NR.DIFFICULTIES[s.difficulty] || NR.DIFFICULTIES.hard;

      for (const h of s.bricks) {
        if (h.dead || h.kind !== 'healer') continue;
        const healAmt = Math.max(12, Math.round(h.maxHp * 0.28));
        for (const o of s.bricks) {
          if (o.dead || o.id === h.id || o.kind === 'boss') continue;
          if (Math.abs(o.col - h.col) <= 1 && Math.abs(o.row - h.row) <= 1) {
            o.hp = Math.min(o.maxHp, o.hp + healAmt);
          }
        }
        s.fx.spawnRing(h.cx, h.cy, 72, '#12b886', 0.35, 3);
      }

      const activeBoss = s.bricks.find((b) => !b.dead && b.kind === 'boss');
      if (activeBoss) NR.Roguelike.runBossEndTurnAbility(s, activeBoss);

      let breachDamage = 0;
      const frozen = s.freezeNextDescent;
      s.freezeNextDescent = false;

      if (!frozen) {
        for (const b of s.bricks) {
          if (b.dead) continue;
          if (b.fragileTurns > 0) b.fragileTurns--;
          b.row += 1;
          b.syncTargetPosition();

          if (b.row + b.hCells > B.ROWS) {
            if (b.kind === 'boss') {
              breachDamage += diff.breachBoss;
              b.row = Math.max(2, b.row - 2);
              b.syncTargetPosition();
              s.fx.spawnRing(b.cx, B.DANGER_Y, 150, '#ff4585', 0.45, 6);
            } else {
              breachDamage += b.kind === 'normal' || b.kind === 'triangle' ? diff.breachNormal : diff.breachElite;
              b.dead = true;
              s.fx.spawnParticles(b.cx, B.DANGER_Y, '#ff5692', 14, 210);
              s.fx.spawnRing(b.cx, B.DANGER_Y, 64, '#ff5692', 0.3, 4);
            }
          }
        }

        for (const p of s.pickups) {
          if (p.collected) continue;
          p.row += 1;
          p.syncTargetPosition();
          if (p.row >= B.ROWS) p.collected = true;
        }
      }

      s.bricks = s.bricks.filter((b) => !b.dead);
      s.pickups = s.pickups.filter((p) => !p.collected);

      for (const pt of s.portals) pt.ttlTurns--;
      s.portals = s.portals.filter((pt) => pt.ttlTurns > 0);

      if (breachDamage > 0) {
        if (s.inventory.relics.aegis_reflect) {
          breachDamage = Math.round(breachDamage * 0.6);
          this.fireRowLaser(B.DANGER_Y - B.CELL_H * 0.5, this.getEffectiveBaseDamage() * 4.5, '#1ea7ff', 14);
          this.fireRowLaser(B.DANGER_Y - B.CELL_H * 1.5, this.getEffectiveBaseDamage() * 4.5, '#1ea7ff', 14);
        }
        s.hp = Math.max(0, s.hp - breachDamage);
        s.damageFlash = 1.0;
        s.shake = 10;
        NR.Audio.playDamage();
        this.sayStudentQuote('hurt');
        s.fx.spawnText(B.WIDTH / 2, B.DANGER_Y - 14, `-${breachDamage} ♥ 结界受创!`, '#ff2667', 16);

        if (s.hp <= 0) {
          this.triggerGameOver();
          return;
        }
      }

      s.wave++;
      // Scale EX Ultimate charge requirement gently with wave so late-game requires real huge combos!
      const lc = this.getActiveStudent();
      s.ultMax = lc.ultChargeNeeded + Math.floor((s.wave - 1) * 3.5);
      if (s.inventory.relics.ball_factory && s.wave % 3 === 0) {
        s.inventory.balls.normal.count += 1;
        this.showToast('🎁 扭蛋补给机：自动补充 +1 颗星光魔导弹！');
      }

      const hasBossAlready = s.bricks.some((b) => !b.dead && b.kind === 'boss');
      if (s.wave % 10 === 0 && !hasBossAlready) {
        const bossMeta = NR.Roguelike.spawnBossWave(s, s.wave);
        this.showBossBanner(bossMeta);
      } else {
        NR.Roguelike.spawnNormalWave(s, s.wave);
      }

      s.phase = 'aiming';
      this.syncHud();
    }

    /* ======================================================================
       VICTORY, GAME OVER, RECORDS & CODEX
       ====================================================================== */
    saveRunRecord(isVictory) {
      const s = this.state;
      if (s.score > this.save.highScore) this.save.highScore = s.score;
      if (s.wave > this.save.bestWave) this.save.bestWave = s.wave;
      if (s.maxCombo > this.save.maxCombo) this.save.maxCombo = s.maxCombo;

      const lc = this.getActiveStudent();
      const now = new Date();
      const dateStr = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      const diffBadge = s.difficulty === 'insane' ? ' 🔥INSANE' : '';
      this.save.history.unshift({
        date: dateStr,
        launcher: lc.name + diffBadge,
        wave: s.wave,
        score: s.score,
        maxCombo: s.maxCombo,
        victory: !!isVictory
      });
      this.save.history = this.save.history.sort((a, b) => b.score - a.score).slice(0, 10);
      NR.Roguelike.persistSave(this.save);
    }

    triggerCampaignVictory() {
      const s = this.state;
      s.phase = 'victory';
      this.saveRunRecord(true);
      NR.Audio.playLevelUp(true);

      const supersCount = Object.keys(NR.SUPER_WEAPONS).filter(
        (id) => s.inventory.balls[id] && s.inventory.balls[id].count > 0
      ).length;

      this.dom.victoryStats.innerHTML = `
        <div class="res-stat"><span>通关波次</span><strong class="sky">WAVE ${s.wave}</strong></div>
        <div class="res-stat"><span>当前总分</span><strong class="amber">${s.score.toLocaleString()}</strong></div>
        <div class="res-stat"><span>本局最高连击</span><strong class="pink">${s.maxCombo}</strong></div>
        <div class="res-stat"><span>觉醒联合奥义</span><strong class="mint">${supersCount}</strong></div>
      `;
      this.dom.overlayVictory.classList.remove('hidden');
      this.syncHud();
    }

    triggerGameOver() {
      const s = this.state;
      s.phase = 'gameover';
      this.saveRunRecord(s.wave >= NR.BOARD.MAX_WAVE_CAMPAIGN);

      const isNewRecord = s.score >= this.save.highScore && s.score > 0;
      this.dom.gameoverReason.textContent = isNewRecord
        ? '🎉 老师太强啦！刷新了夏莱历史最高分纪录！'
        : '没关系老师，喝杯草莓奶茶换位学生再战一局吧！';

      this.dom.gameoverStats.innerHTML = `
        <div class="res-stat"><span>抵达波次</span><strong class="sky">WAVE ${s.wave}</strong></div>
        <div class="res-stat"><span>最终总分</span><strong class="amber">${s.score.toLocaleString()}</strong></div>
        <div class="res-stat"><span>最高连击</span><strong class="pink">${s.maxCombo}</strong></div>
        <div class="res-stat"><span>弹夹魔弹</span><strong class="mint">${s.getTotalBallCount()} 颗</strong></div>
      `;
      this.dom.overlayGameover.classList.remove('hidden');
      this.syncHud();
    }

    renderCodex() {
      const body = this.dom.codexBody;
      body.innerHTML = '';

      if (this.codexTab === 'build') {
        const s = this.state;
        const ballEntries = Object.entries(s.inventory.balls).filter(([, e]) => e.count > 0);
        if (ballEntries.length === 0) {
          body.innerHTML = '<div class="empty-hint">出击后可在此实时查看当前魔弹编队、联合奥义进度与饰品。</div>';
          return;
        }
        const bSec = document.createElement('div');
        bSec.className = 'codex-entry';
        bSec.style.flexDirection = 'column';
        bSec.innerHTML = `<strong style="color:#0b6bd4;margin-bottom:6px">当前魔弹编队（共 ${s.getTotalBallCount()} 颗）</strong>`;
        const pills = document.createElement('div');
        pills.className = 'ball-queue-list';
        for (const [id, e] of ballEntries) {
          const def = NR.getBallDef(id);
          const p = document.createElement('div');
          p.className = 'ball-pill' + (def.isSuper ? ' super-pill' : '');
          p.innerHTML = `<span class="ball-dot" style="background:${def.color}"></span><span>${def.name} ×${e.count}</span>${e.level > 1 ? `<span class="ball-lvl">Lv.${e.level}</span>` : ''}`;
          pills.appendChild(p);
        }
        bSec.appendChild(pills);
        body.appendChild(bSec);

        for (const st of NR.Roguelike.getSuperWeaponStatuses(s.inventory)) {
          const row = document.createElement('div');
          row.className = 'recipe-row' + (st.forged ? ' forged' : st.ready ? ' ready' : '');
          const stateTag = st.forged ? '<span class="mint">已觉醒 ✓</span>' : st.ready ? '<span class="amber">升级可融合!</span>' : '<span class="hint-text">未合成</span>';
          row.innerHTML = `
            <div class="recipe-top"><span>${st.def.icon} ${st.def.name}</span>${stateTag}</div>
            <div class="recipe-ing">
              <span class="ing-chip ${st.haveA ? 'owned' : ''}">${NR.BALL_TYPES[st.aId].name}</span>
              <span>+</span>
              <span class="ing-chip ${st.haveB ? 'owned' : ''}">${NR.BALL_TYPES[st.bId].name}</span>
            </div>
          `;
          body.appendChild(row);
        }

        for (const id of Object.keys(s.inventory.relics)) {
          const r = NR.RELICS[id];
          const item = document.createElement('div');
          item.className = 'codex-entry';
          item.innerHTML = `<div class="codex-ic">${r.icon}</div><div class="codex-info"><strong>${r.name} <span class="tag-violet">装备中</span></strong><p>${r.desc}</p></div>`;
          body.appendChild(item);
        }
      } else if (this.codexTab === 'balls') {
        for (const [id, sw] of Object.entries(NR.SUPER_WEAPONS)) {
          const unlocked = !!this.save.discoveredSupers[id];
          const [aId, bId] = sw.recipe;
          const div = document.createElement('div');
          div.className = 'codex-entry golden' + (unlocked ? '' : ' locked');
          div.innerHTML = `
            <div class="codex-ic">${sw.icon}</div>
            <div class="codex-info">
              <strong>${sw.name} <span class="tag-gold">${unlocked ? '已觉醒' : '未觉醒'}</span></strong>
              <p>配方：${NR.BALL_TYPES[aId].name} + ${NR.BALL_TYPES[bId].name}<br/>${sw.desc}</p>
            </div>
          `;
          body.appendChild(div);
        }
        for (const [id, bt] of Object.entries(NR.BALL_TYPES)) {
          const unlocked = !!this.save.discoveredBalls[id];
          const div = document.createElement('div');
          div.className = 'codex-entry' + (unlocked ? '' : ' locked');
          div.innerHTML = `
            <div class="codex-ic">${bt.icon}</div>
            <div class="codex-info">
              <strong>${bt.name} <span class="tag-cyan">${unlocked ? '已收录' : '未遇过'}</span></strong>
              <p>${bt.desc}</p>
            </div>
          `;
          body.appendChild(div);
        }
      } else if (this.codexTab === 'relics') {
        for (const [id, rel] of Object.entries(NR.RELICS)) {
          const unlocked = !!this.save.discoveredRelics[id];
          const div = document.createElement('div');
          div.className = 'codex-entry' + (unlocked ? '' : ' locked');
          div.innerHTML = `
            <div class="codex-ic">${rel.icon}</div>
            <div class="codex-info">
              <strong>${rel.name} <span class="tag-violet">${unlocked ? '已收集' : '未发现'}</span></strong>
              <p>${rel.desc}</p>
            </div>
          `;
          body.appendChild(div);
        }
      } else {
        if (this.save.history.length === 0) {
          body.innerHTML = '<div class="empty-hint">暂无战绩记录，快带领学生们出击第一局吧！</div>';
        } else {
          this.save.history.forEach((h, i) => {
            const row = document.createElement('div');
            row.className = 'history-row';
            row.innerHTML = `
              <div>
                <strong>#${i + 1} ${h.launcher} ${h.victory ? '🏆' : ''}</strong>
                <div style="font-size:10.5px;color:#587299">${h.date} · WAVE ${h.wave} · 连击 ${h.maxCombo}</div>
              </div>
              <strong class="amber" style="font-size:15px">${h.score.toLocaleString()}</strong>
            `;
            body.appendChild(row);
          });
        }
      }
    }

    /* ======================================================================
       HUD SYNC & FEEDBACK BANNERS
       ====================================================================== */
    showToast(msg) {
      this.dom.toastBox.textContent = msg;
      this.dom.toastBox.classList.remove('hidden');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.dom.toastBox.classList.add('hidden');
      }, 2800);
    }

    showBossBanner(meta) {
      NR.Audio.playBossWarn();
      NR.Audio.clearManualOverride();
      NR.Audio.setBgmScene('boss');
      this.dom.bossBannerName.textContent = meta.name;
      this.dom.bossBannerDesc.textContent = meta.subtitle;
      this.dom.bossBanner.classList.remove('hidden');
      clearTimeout(this.bossBannerTimer);
      this.bossBannerTimer = setTimeout(() => {
        this.dom.bossBanner.classList.add('hidden');
      }, 3200);
    }

    syncComboOverlay() {
      const s = this.state;
      if (s.combo >= 3) {
        this.dom.comboBanner.classList.remove('hidden');
        this.dom.comboCount.textContent = s.combo;
        const scale = Math.min(1.24, 1 + Math.min(25, s.combo) * 0.008);
        this.dom.comboBanner.style.transform = `scale(${scale})`;
      }
    }

    syncUltimateButton() {
      const s = this.state;
      const lc = this.getActiveStudent();
      const pct = Math.min(100, Math.round((s.ultEnergy / s.ultMax) * 100));
      const ready = pct >= 100 && (s.phase === 'aiming' || s.phase === 'shooting');

      this.dom.ultFill.style.width = `${pct}%`;
      this.dom.ultIcon.textContent = lc.ultIcon;
      this.dom.ultName.textContent = lc.ultName;
      this.dom.ultStatus.textContent = ready
        ? '✦ EX 就绪！点击或按空格发动特写！'
        : `EX 充能 ${pct}% (按空格释放)`;
      this.dom.btnUltimate.disabled = !ready;
      this.dom.btnUltimate.classList.toggle('ready', ready);
    }

    syncHud() {
      const s = this.state;
      const lc = this.getActiveStudent();
      const waveLabel = s.endless ? `${s.wave} ∞` : `${s.wave} / ${NR.BOARD.MAX_WAVE_CAMPAIGN}`;
      const totalBalls = s.getTotalBallCount();

      this.syncStudentVisuals();
      this.dom.hudWave.textContent = waveLabel;
      this.dom.hudScore.textContent = s.score.toLocaleString();
      this.dom.hudMaxCombo.textContent = s.maxCombo;
      this.dom.hudBallTotal.textContent = totalBalls;

      this.dom.mobWave.textContent = waveLabel;
      this.dom.mobScore.textContent = s.score.toLocaleString();
      this.dom.mobBalls.textContent = totalBalls;

      const hpPct = Math.max(0, Math.min(100, (s.hp / s.maxHp) * 100));
      this.dom.hudHpText.textContent = `${Math.round(s.hp)} / ${s.maxHp}`;
      this.dom.hudHpFill.style.width = `${hpPct}%`;

      const xpPct = Math.max(0, Math.min(100, (s.xp / s.xpNext) * 100));
      this.dom.hudLvlText.textContent = `★ LV.${s.level}`;
      this.dom.hudXpText.textContent = `${Math.round(s.xp)} / ${s.xpNext}`;
      this.dom.hudXpFill.style.width = `${xpPct}%`;

      // Ball Queue Pills
      const qEl = this.dom.hudBallQueue;
      qEl.innerHTML = '';
      for (const [id, entry] of Object.entries(s.inventory.balls)) {
        if (entry.count <= 0) continue;
        const def = NR.getBallDef(id);
        const pill = document.createElement('div');
        pill.className = 'ball-pill' + (def.isSuper ? ' super-pill' : '');
        pill.title = def.desc;
        pill.innerHTML = `
          <span class="ball-dot" style="background:${def.color}"></span>
          <span>${def.name} ×${entry.count}</span>
          ${entry.level > 1 ? `<span class="ball-lvl">Lv.${entry.level}</span>` : ''}
        `;
        qEl.appendChild(pill);
      }

      // Super-Weapon Recipe Tracker
      const recEl = this.dom.hudRecipes;
      recEl.innerHTML = '';
      for (const st of NR.Roguelike.getSuperWeaponStatuses(s.inventory)) {
        const row = document.createElement('div');
        row.className = 'recipe-row' + (st.forged ? ' forged' : st.ready ? ' ready' : '');
        const stateTag = st.forged
          ? '<span class="mint">已觉醒 ✓</span>'
          : st.ready
            ? '<span class="amber">升级可融合!</span>'
            : '<span class="hint-text">未合成</span>';
        row.innerHTML = `
          <div class="recipe-top">
            <span>${st.def.icon} ${st.def.name}</span>
            ${stateTag}
          </div>
          <div class="recipe-ing">
            <span class="ing-chip ${st.haveA ? 'owned' : ''}">${NR.BALL_TYPES[st.aId].name}</span>
            <span>+</span>
            <span class="ing-chip ${st.haveB ? 'owned' : ''}">${NR.BALL_TYPES[st.bId].name}</span>
          </div>
        `;
        recEl.appendChild(row);
      }

      // Active Relics
      const relIds = Object.keys(s.inventory.relics);
      this.dom.hudRelicCount.textContent = relIds.length;
      const relEl = this.dom.hudRelicList;
      if (relIds.length === 0) {
        relEl.innerHTML = '<div class="empty-hint">升级或通关总力战 Boss 获取学园饰品</div>';
      } else {
        relEl.innerHTML = '';
        for (const id of relIds) {
          const r = NR.RELICS[id];
          const item = document.createElement('div');
          item.className = 'relic-item';
          item.innerHTML = `
            <span class="relic-icon">${r.icon}</span>
            <div class="relic-info">
              <strong>${r.name}</strong>
              <span>${r.desc}</span>
            </div>
          `;
          relEl.appendChild(item);
        }
      }

      this.dom.hudSpeed.textContent = `${s.speedMult}x`;
      this.syncUltimateButton();
    }

    /* ======================================================================
       MAIN LOOP
       ====================================================================== */
    loop(ts) {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTimestamp) / 1000));
      this.lastTimestamp = ts;

      this.update(rawDt);
      this.renderer.render(this.state, rawDt);

      requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
      const s = this.state;

      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 36);
      if (s.damageFlash > 0) s.damageFlash = Math.max(0, s.damageFlash - dt * 2.6);

      if (s.hitstop > 0) {
        s.hitstop = Math.max(0, s.hitstop - dt);
        return;
      }

      for (const b of s.bricks) if (!b.dead) b.update(dt);
      for (const p of s.pickups) if (!p.collected) p.update(dt);
      for (const pt of s.portals) pt.update(dt);

      s.fx.update(
        dt,
        (bh) => {
          for (const br of s.bricks) {
            if (br.dead) continue;
            if (Math.hypot(br.cx - bh.x, br.cy - bh.y) <= bh.radius + br.w * 0.4) {
              this.applyDamage(br, bh.damagePerTick, {
                color: bh.isSupernova ? '#ff5294' : '#7c3aed',
                bypassShield: true,
                silentText: true
              });
            }
          }
        },
        (bh) => {
          this.triggerExplosion(bh.x, bh.y, 165, this.getEffectiveBaseDamage() * 4.5, '#ffbe2e', true);
        }
      );

      if (s.phase !== 'shooting') return;

      s.volleyTime += dt;
      if (s.volleyTime > 8.5 && s.speedMult === 1 && !s.autoSpedUp) {
        s.autoSpedUp = true;
        s.speedMult = 2;
        this.dom.hudSpeed.textContent = '2x';
        this.showToast('⏩ 超长连弹！已自动切换至 2x 作战倍速');
      }

      const simDt = dt * s.speedMult;

      if (s.volleyQueue.length > 0) {
        s.fireTimer -= simDt;
        while (s.fireTimer <= 0 && s.volleyQueue.length > 0) {
          this.spawnBallFromQueue();
          s.fireTimer += NR.BOARD.FIRE_INTERVAL;
        }
      }

      const callbacks = {
        onWall: (ball, side) => {
          NR.Audio.playWall();
          if (side === 'top' && s.inventory.relics.ceiling_king) {
            s.fx.spawnParticles(ball.x, NR.BOARD.TOP_PAD + 4, '#ffbe2e', 4, 110);
          }
        },
        onPickup: (pickup) => {
          NR.Audio.playPickup();
          if (pickup.kind === 'add_ball') {
            s.inventory.balls.normal = s.inventory.balls.normal || { count: 0, level: 1 };
            s.inventory.balls.normal.count += 1;
            s.fx.spawnText(pickup.x, pickup.y, '+1 魔弹', '#1296f5', 13);
            s.fx.spawnParticles(pickup.x, pickup.y, '#1ea7ff', 10, 150);
          } else if (pickup.kind === 'heal') {
            this.healPlayer(15);
            s.fx.spawnParticles(pickup.x, pickup.y, '#12b886', 12, 150);
          } else if (pickup.kind === 'energy') {
            this.gainUltEnergy(s.ultMax * 0.32);
            s.fx.spawnText(pickup.x, pickup.y, '+32% EX', '#f59e0b', 13);
            s.fx.spawnParticles(pickup.x, pickup.y, '#ffbe2e', 12, 150);
          }
          this.syncHud();
        },
        onPortal: (portal) => {
          NR.Audio.playPortal();
          s.fx.spawnRing(portal.entryX, portal.entryY, 34, '#189eff', 0.25, 3);
          s.fx.spawnRing(portal.exitX, portal.exitY, 38, '#ff5692', 0.28, 3);
          s.fx.spawnParticles(portal.exitX, portal.exitY, '#ff66a8', 8, 160);
        },
        onBrickHit: (ball, brick, hit) => this.handleBrickHit(ball, brick, hit),
        onLand: (ball) => {
          if (!s.firstLanded && !ball.isClone) {
            s.firstLanded = true;
            s.nextLaunchX = ball.x;
          }
        }
      };

      const chunks = s.speedMult;
      const chunkDt = simDt / chunks;
      for (let c = 0; c < chunks; c++) {
        for (let i = 0; i < s.balls.length; i++) {
          const b = s.balls[i];
          if (!b.dead) NR.Physics.stepBall(b, chunkDt, s, callbacks);
        }
      }

      s.balls = s.balls.filter((b) => !b.dead);

      this.dom.hudScore.textContent = s.score.toLocaleString();
      this.dom.mobScore.textContent = s.score.toLocaleString();
      this.dom.hudMaxCombo.textContent = s.maxCombo;
      this.dom.hudXpText.textContent = `${Math.round(s.xp)} / ${s.xpNext}`;
      this.dom.hudXpFill.style.width = `${Math.min(100, (s.xp / s.xpNext) * 100)}%`;

      if (s.volleyQueue.length === 0 && s.balls.length === 0) {
        this.onVolleyFinished();
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.NR_GAME = new Game();
  });
})();
