/* ==========================================================================
   NEON RICOCHET: OVERDRIVE — Game Controller, State Machine & Combat Engine
   ========================================================================== */
(function () {
  const NR = (window.NR = window.NR || {});

  class Game {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.renderer = new NR.Renderer(this.canvas);
      this.save = NR.Roguelike.loadSave();
      NR.Audio.setMuted(this.save.muted);

      this.selectedLauncherId = 'pulse';
      this.codexTab = 'balls';
      this.pausedPhase = null;
      this.toastTimer = null;
      this.bossBannerTimer = null;

      this.initEmptyState();
      this.cacheDom();
      this.bindEvents();
      this.renderLauncherSelector();
      this.syncStartRecords();
      this.syncMuteButton();

      this.lastTimestamp = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    initEmptyState() {
      const B = NR.BOARD;
      this.state = {
        phase: 'menu', // menu | aiming | shooting | upgrading | victory | gameover
        launcherId: this.selectedLauncherId,
        wave: 1,
        endless: false,
        score: 0,
        hp: 100,
        maxHp: 100,
        level: 1,
        xp: 0,
        xpNext: 75,
        pendingUpgrades: [], // queue of { isBossChest }
        returnToAimingAfterUpgrade: false,

        baseDamage: 12,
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
        btnMobBuild: $('btn-mob-build'),

        comboBanner: $('combo-banner'),
        comboCount: $('combo-count'),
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
        btnMute: $('btn-mute'),
        btnMenu: $('btn-menu'),
        btnUltimate: $('btn-ultimate'),
        ultFill: $('ult-fill'),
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

    bindEvents() {
      window.addEventListener('resize', () => this.renderer.resize());

      // Start & Menus
      this.dom.btnResume.addEventListener('click', () => {
        if (this.pausedPhase) {
          this.state.phase = this.pausedPhase;
          this.pausedPhase = null;
          this.dom.overlayStart.classList.add('hidden');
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
        this.showToast('🔥 已进入无尽狂暴模式！开启 Boss 宝箱！');
        if (this.state.pendingUpgrades.length > 0) {
          this.openNextUpgradeModal();
        } else {
          this.advanceNextTurn();
        }
      });

      // Codex & Live Build Modal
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

      document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.codexTab = btn.dataset.tab;
          this.renderCodex();
        });
      });

      // Audio mute
      this.dom.btnMute.addEventListener('click', () => {
        NR.Audio.init();
        this.save.muted = NR.Audio.toggleMute();
        NR.Roguelike.persistSave(this.save);
        this.syncMuteButton();
      });

      // Bottom Arcade Controls
      this.dom.btnUltimate.addEventListener('click', () => {
        NR.Audio.init();
        this.triggerUltimate();
      });

      this.dom.btnSpeed.addEventListener('click', () => {
        this.cycleSpeed();
      });

      this.dom.btnRecall.addEventListener('click', () => {
        this.recallBalls();
      });

      // Keyboard shortcuts
      window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyM') {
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

      // Pointer Aiming & Firing (works smoothly on Mouse hover+click, Mouse drag, and Touch drag!)
      const canvas = this.canvas;
      const getCoords = (e) => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - rect.left) / rect.width) * NR.BOARD.WIDTH,
          y: ((e.clientY - rect.top) / rect.height) * NR.BOARD.HEIGHT
        };
      };

      const updateAimFromPoint = (pt) => {
        const s = this.state;
        const dx = pt.x - s.launchX;
        const dy = pt.y - NR.BOARD.LAUNCH_Y;
        if (dy > 16) {
          s.aim.canceled = true;
          return;
        }
        s.aim.canceled = false;
        let angle = Math.atan2(Math.min(-12, dy), dx);
        // Clamp angle safely away from flat horizontal (-168° to -12°)
        const minRad = -Math.PI + 0.21;
        const maxRad = -0.21;
        angle = Math.max(minRad, Math.min(maxRad, angle));
        s.aim.angle = angle;
      };

      canvas.addEventListener('pointerdown', (e) => {
        NR.Audio.init();
        if (this.state.phase !== 'aiming') return;
        e.preventDefault();
        canvas.setPointerCapture(e.pointerId);
        const pt = getCoords(e);
        this.state.aim.pointerDown = true;
        this.state.aim.active = true;
        this.state.aim.downX = pt.x;
        this.state.aim.downY = pt.y;
        updateAimFromPoint(pt);
      });

      canvas.addEventListener('pointermove', (e) => {
        if (this.state.phase !== 'aiming') return;
        const pt = getCoords(e);
        if (e.pointerType === 'mouse' || this.state.aim.pointerDown) {
          this.state.aim.active = true;
          updateAimFromPoint(pt);
        }
      });

      canvas.addEventListener('pointerup', (e) => {
        if (this.state.phase !== 'aiming' || !this.state.aim.pointerDown) return;
        const pt = getCoords(e);
        updateAimFromPoint(pt);
        this.state.aim.pointerDown = false;
        if (!this.state.aim.canceled) {
          this.fireVolley(this.state.aim.angle);
        } else {
          this.state.aim.canceled = false;
        }
      });

      canvas.addEventListener('pointerleave', () => {
        if (this.state.phase === 'aiming' && !this.state.aim.pointerDown) {
          this.state.aim.active = false;
        }
      });
    }

    /* ======================================================================
       RUN INITIALIZATION & UI SETUP
       ====================================================================== */
    renderLauncherSelector() {
      const grid = this.dom.launcherGrid;
      grid.innerHTML = '';
      for (const lc of NR.LAUNCHERS) {
        const card = document.createElement('div');
        card.className = 'launcher-card' + (lc.id === this.selectedLauncherId ? ' selected' : '');
        card.innerHTML = `
          <div class="lc-head">
            <span class="lc-icon">${lc.icon}</span>
            <span class="lc-name">${lc.name}</span>
          </div>
          <div class="lc-balls">${lc.starterDesc}</div>
          <div class="lc-ult">大招 <strong>${lc.ultName}</strong>：${lc.ultDesc}</div>
        `;
        card.addEventListener('click', () => {
          this.selectedLauncherId = lc.id;
          this.renderLauncherSelector();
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
    }

    showStartMenu(allowResume = false) {
      this.state.phase = 'menu';
      this.dom.overlayUpgrade.classList.add('hidden');
      this.dom.overlayVictory.classList.add('hidden');
      this.dom.overlayGameover.classList.add('hidden');
      this.dom.overlayCodex.classList.add('hidden');
      this.dom.bossBanner.classList.add('hidden');
      this.dom.comboBanner.classList.add('hidden');
      this.dom.btnResume.classList.toggle('hidden', !allowResume);
      this.dom.overlayStart.classList.remove('hidden');
      this.syncStartRecords();
      this.renderLauncherSelector();
    }

    startNewRun(launcherId) {
      this.initEmptyState();
      const s = this.state;
      const lc = NR.LAUNCHERS.find((l) => l.id === launcherId) || NR.LAUNCHERS[0];
      s.launcherId = lc.id;
      s.ultMax = lc.ultChargeNeeded;
      s.ultEnergy = Math.round(lc.ultChargeNeeded * 0.25); // Give a tasty starter head-start

      // Populate starter balls & mark discovered
      for (const [bId, cnt] of Object.entries(lc.starterBalls)) {
        s.inventory.balls[bId] = { count: cnt, level: 1 };
        this.save.discoveredBalls[bId] = true;
      }
      NR.Roguelike.persistSave(this.save);

      // Hide overlays
      this.dom.overlayStart.classList.add('hidden');
      this.dom.overlayGameover.classList.add('hidden');
      this.dom.overlayVictory.classList.add('hidden');
      this.dom.overlayUpgrade.classList.add('hidden');

      // Spawn Wave 1 (plus a slight pre-populated Wave 0 row at row 2 for immediate aiming fun!)
      NR.Roguelike.spawnNormalWave(s, 1);
      // Push wave 1 down to row 2 and spawn fresh row 1 so board starts exciting!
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
      this.syncHud();
      this.showToast(`⚡ ${lc.name} 已就绪！找准角度钻进顶缝连弹！`);
    }

    /* ======================================================================
       VOLLEY LAUNCH, SPEED, RECALL & ULTIMATES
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

      // Put Golden Super-Weapons right near the front for instant dopamine!
      specials.sort((a, b) => {
        const sa = NR.SUPER_WEAPONS[a.type] ? 1 : 0;
        const sb = NR.SUPER_WEAPONS[b.type] ? 1 : 0;
        return sb - sa;
      });

      // Interleave specials smoothly across normals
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
      s.overloadTriggerAt = 40;

      // Turbo Core grants +18% ultimate energy at turn start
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

      const ball = new NR.Ball({
        x: s.launchX,
        y: B.LAUNCH_Y,
        vx: Math.cos(ang) * B.BALL_SPEED,
        vy: Math.sin(ang) * B.BALL_SPEED,
        type: item.type,
        level: item.level,
        splitsLeft
      });
      s.balls.push(ball);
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
      for (const b of s.balls) {
        b.returning = true;
      }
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

      s.ultEnergy = 0;
      NR.Audio.playUltimate();
      s.shake = Math.max(s.shake, 11);
      s.hitstop = 0.04;

      const B = NR.BOARD;
      const powerBase = this.getEffectiveBaseDamage();
      const aliveBricks = s.bricks.filter((b) => !b.dead);

      if (s.launcherId === 'pulse') {
        // 3 Wide Orbital Lasers down the highest-HP columns
        const colScores = new Array(B.COLS).fill(0);
        for (const b of aliveBricks) {
          for (let c = b.col; c < b.col + b.wCells; c++) {
            colScores[c] += b.hp;
          }
        }
        const cols = [0, 1, 2, 3, 4, 5, 6].sort((a, b) => colScores[b] - colScores[a]).slice(0, 3);
        for (const col of cols) {
          const lx = B.WALL_PAD + (col + 0.5) * B.CELL_W;
          s.fx.spawnLaser(lx, B.TOP_PAD, lx, B.DANGER_Y, '#00f0ff', 28, 0.45);
          for (const br of aliveBricks) {
            if (!br.dead && col >= br.col && col < br.col + br.wCells) {
              this.applyDamage(br, powerBase * 7.5, { color: '#00f0ff', bypassShield: true, isCrit: true });
            }
          }
        }
        this.showToast('⚡ 天基轨道光束发射！');
      } else if (s.launcherId === 'storm') {
        // 5 Rapid EMP Tempest Strikes across the whole board
        const strikes = Math.min(28, Math.max(8, aliveBricks.length * 2));
        for (let i = 0; i < strikes; i++) {
          const targets = s.bricks.filter((b) => !b.dead);
          if (targets.length === 0) break;
          const t = targets[Math.floor(Math.random() * targets.length)];
          s.fx.spawnLightning(B.WIDTH / 2 + (Math.random() - 0.5) * 180, B.TOP_PAD, t.cx, t.cy, '#ffd53d', 0.28);
          this.applyDamage(t, powerBase * 3.8, { color: '#ffd53d', bypassShield: true });
        }
        this.showToast('🌩️ 全频电磁风暴横扫全场！');
      } else if (s.launcherId === 'phantom') {
        // Duplicate every active flying ball (or spawn 14 instant phantom balls if aiming)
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
          s.fx.spawnRing(B.WIDTH / 2, B.HEIGHT * 0.45, 220, '#39ff7a', 0.4, 5);
          this.showToast(`✨ 量子镜像倍增！额外生成 ${spawned} 颗幻影弹珠！`);
        } else {
          // Aiming burst: immediately shoot 14 fan-spread phantom balls!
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
          this.showToast('✨ 量子幻影齐射 14 颗弹珠！');
        }
      } else if (s.launcherId === 'singularity') {
        // Gravity Collapse: board-wide AoE + freeze next brick descent!
        s.freezeNextDescent = true;
        s.fx.spawnRing(B.WIDTH / 2, B.DANGER_Y * 0.5, 280, '#b666ff', 0.5, 7);
        s.fx.spawnBlackhole(B.WIDTH / 2, B.DANGER_Y * 0.48, 130, powerBase * 2.2, true);
        for (const br of aliveBricks) {
          this.applyDamage(br, powerBase * 5.2, { color: '#c47dff', bypassShield: true });
        }
        this.showToast('🌌 引力坍缩！全屏重击 + 冻结下回合方块下压！');
      }

      // If Ultimate fired while aiming, resolve immediate clear / campaign victory / level-ups cleanly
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
       COMBAT, DAMAGE, SPECIAL BALLS & SUPER-WEAPON TRIGGERS
       ====================================================================== */
    getEffectiveBaseDamage() {
      const s = this.state;
      // Scale base damage modestly with level so progression feels crisp
      const lvlScale = 1 + (s.level - 1) * 0.14;
      const comboAmp = s.inventory.relics.combo_amp
        ? 1 + Math.floor(s.combo / 25) * 0.14
        : 1.0;
      return s.baseDamage * lvlScale * s.damageMultBonus * comboAmp;
    }

    handleBrickHit(ball, brick, hit) {
      const s = this.state;
      const def = NR.getBallDef(ball.type);

      // Increment combo & check Overload Coil milestone
      s.combo++;
      if (s.combo > s.maxCombo) s.maxCombo = s.combo;
      this.gainUltEnergy(1);

      if (s.inventory.relics.overload_coil && s.combo >= s.overloadTriggerAt) {
        s.overloadTriggerAt += 40;
        this.triggerOverloadCoil();
      }

      // Compute damage with ball type, wall bounce relic, ceiling king relic & crit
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

      // Front shield check (bottom hits reduced by 80%; flanking top/side deals bonus crit!)
      const isFrontShielded =
        (brick.kind === 'shield' || (brick.kind === 'boss' && brick.bossMeta && brick.bossMeta.hasFrontShield)) &&
        hit.face === 'bottom';

      let finalDmg = dmg;
      if (isFrontShielded) {
        finalDmg *= 0.2;
        s.fx.spawnText(hit.hitX, hit.hitY - 6, 'SHIELD', '#7cf7ff', 10);
      } else if (brick.kind === 'shield' && hit.face !== 'bottom') {
        finalDmg *= 1.35; // Reward flanking!
      }

      NR.Audio.playHit(s.combo, isCrit, isFrontShielded);
      s.fx.spawnParticles(hit.hitX, hit.hitY, isCrit ? '#ffd53d' : def.color, isCrit ? 8 : 5, 160);

      // First Strike Relic
      if (!s.firstHitThisVolley) {
        s.firstHitThisVolley = true;
        if (s.inventory.relics.first_strike) {
          this.triggerExplosion(hit.hitX, hit.hitY, 120, this.getEffectiveBaseDamage() * 5.0, '#ff7b29', true);
        }
      }

      // Apply Frost / Prism fragile debuff BEFORE damage calculation on subsequent effects
      if (ball.type === 'frost' || ball.type === 'prism' || ball.isPrismClone) {
        brick.fragileTurns = 2;
        brick.fragileMult = ball.type === 'prism' || ball.isPrismClone ? 1.5 : 1.35;
      }

      const killed = this.applyDamage(brick, finalDmg, {
        isCrit,
        color: isCrit ? '#ffd53d' : def.color,
        bypassShield: false
      });

      // Trigger Special Ball / Super-Weapon Effects
      this.triggerBallSpecialEffect(ball, brick, hit);

      this.syncComboOverlay();

      // Frost / Prism Piercing: if hit destroyed the brick, keep flying right through!
      const canPierce = ball.type === 'frost' || ball.type === 'prism' || ball.isPrismClone;
      return canPierce && killed;
    }

    triggerBallSpecialEffect(ball, brick, hit) {
      const s = this.state;
      const B = NR.BOARD;
      const base = this.getEffectiveBaseDamage();
      const lvl = ball.level || 1;

      if (ball.type === 'laser') {
        const dualAxis = lvl >= 3 && Math.random() < 0.35;
        const horizontal = Math.random() < 0.55;
        const laserDmg = base * (0.72 + lvl * 0.16);
        if (horizontal || dualAxis) this.fireRowLaser(brick.cy, laserDmg, '#00f0ff');
        if (!horizontal || dualAxis) this.fireColLaser(brick.cx, laserDmg, '#00f0ff');
      } else if (ball.type === 'lightning' || ball.isElectricClone) {
        const jumps = ball.isElectricClone ? 2 : 2 + lvl;
        const arcDmg = base * (ball.isElectricClone ? 0.55 : 0.68 + lvl * 0.15);
        this.fireChainLightning(brick, jumps, arcDmg, '#ffe64d');
      } else if (ball.type === 'bomb') {
        const rad = 92 + lvl * 10;
        const boomDmg = base * (0.85 + lvl * 0.22);
        this.triggerExplosion(hit.hitX, hit.hitY, rad, boomDmg, '#ff6b2b', false);
      } else if (ball.type === 'split' && ball.splitsLeft > 0) {
        ball.splitsLeft--;
        this.spawnSplitClones(ball, 2, 0.68 + lvl * 0.08, false, false);
      } else if (ball.type === 'blackhole') {
        const rad = 84 + lvl * 9;
        s.fx.spawnBlackhole(hit.hitX, hit.hitY, rad, base * (0.45 + lvl * 0.12), false);
      }
      // --- 4 GOLDEN SUPER-WEAPONS ---
      else if (ball.type === 'railgun') {
        const megaDmg = base * 1.35;
        this.fireRowLaser(brick.cy, megaDmg, '#ffd53d', 14);
        this.fireColLaser(brick.cx, megaDmg, '#00f0ff', 14);
        this.fireChainLightning(brick, 4, base * 1.0, '#ffd53d');
        s.shake = Math.max(s.shake, 4.5);
      } else if (ball.type === 'supernova') {
        s.fx.spawnBlackhole(hit.hitX, hit.hitY, 125, base * 0.9, true);
      } else if (ball.type === 'prism' && ball.splitsLeft > 0) {
        ball.splitsLeft--;
        this.spawnSplitClones(ball, 3, 0.85, false, true);
      } else if (ball.type === 'thunder_swarm') {
        this.fireChainLightning(brick, 3, base * 0.85, '#fff066');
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
      s.fx.spawnParticles(x, y, color, big ? 18 : 10, big ? 260 : 190);
      s.shake = Math.max(s.shake, big ? 8 : 3.5);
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
        s.fx.spawnLightning(t.cx, B.TOP_PAD, t.cx, t.cy, '#00f0ff', 0.26);
        this.applyDamage(t, dmg, { color: '#00f0ff', isCrit: true, bypassShield: true });
      }
      NR.Audio.playLightning();
    }

    applyDamage(brick, rawDmg, opts = {}) {
      if (brick.dead) return false;
      const s = this.state;

      let dmg = rawDmg;
      if (brick.fragileTurns > 0) {
        dmg *= brick.fragileMult || 1.35;
      }
      dmg = Math.max(1, Math.round(dmg));

      brick.hp -= dmg;
      brick.hitFlash = 1.0;
      brick.hitScale = brick.kind === 'boss' ? 1.04 : 1.1;

      // Execution Chip Relic: vaporize non-Boss bricks below 20% HP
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
        const txt = executed ? '☠ 处决' : opts.isCrit ? `${dmg}!` : `${dmg}`;
        s.fx.spawnText(
          brick.cx,
          brick.y + 8,
          txt,
          executed ? '#ff2a85' : opts.color || '#ffffff',
          opts.isCrit || executed ? 16 : 12.5
        );
      }

      s.score += dmg;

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
      s.fx.spawnParticles(brick.cx, brick.cy, isBoss ? '#ffd53d' : '#00f0ff', isBoss ? 36 : 14, isBoss ? 300 : 200);

      // Score & XP
      s.score += Math.round(brick.maxHp * (isBoss ? 5 : 1.5));
      this.gainXp(brick.xpValue + (executed ? 2 : 0));

      // Nano Vamp heal on Elite / Boss kill
      if ((isElite || isBoss) && s.inventory.relics.nano_vamp) {
        this.healPlayer(14);
      }

      // Barrel chain detonation!
      if (brick.kind === 'barrel') {
        const boomDmg = Math.max(this.getEffectiveBaseDamage() * 6.5, brick.maxHp * 2.2);
        this.triggerExplosion(brick.cx, brick.cy, 128, boomDmg, '#ff6b2b', true);
      }

      // Slime Splitter splits into 2 mini bricks in adjacent free slots!
      if (brick.kind === 'splitter') {
        const B = NR.BOARD;
        const miniHp = Math.max(8, Math.round(brick.maxHp * 0.34));
        const dirs = [-1, 1];
        for (const dc of dirs) {
          const nc = brick.col + dc;
          if (nc < 0 || nc >= B.COLS) continue;
          const occupied = s.bricks.some(
            (o) => !o.dead && nc >= o.col && nc < o.col + o.wCells && brick.row >= o.row && brick.row < o.row + o.hCells
          );
          if (!occupied) {
            s.bricks.push(
              new NR.Brick({
                col: nc,
                row: brick.row,
                kind: 'normal',
                hp: miniHp,
                xpValue: 6
              })
            );
          }
        }
      }

      // Boss defeated celebration + guaranteed Boss Chest!
      if (isBoss) {
        s.shake = 16;
        s.hitstop = 0.07;
        s.fx.spawnRing(brick.cx, brick.cy, 240, '#ffd53d', 0.6, 8);
        s.pendingUpgrades.push({ isBossChest: true });
        this.showToast(`🏆 击败 ${brick.bossMeta ? brick.bossMeta.name : 'BOSS'}！获得金色传说宝箱！`);

        // Campaign Victory Check at Wave 30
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
        s.xpNext = Math.round(75 + (s.level - 1) * 42 + Math.pow(s.level - 1, 1.35) * 14);
        s.pendingUpgrades.push({ isBossChest: false });
      }
    }

    healPlayer(amount) {
      const s = this.state;
      const before = s.hp;
      s.hp = Math.min(s.maxHp, s.hp + amount);
      if (s.hp > before) {
        s.fx.spawnText(s.launchX, NR.BOARD.LAUNCH_Y - 22, `+${Math.round(s.hp - before)} HP`, '#39ff7a', 14);
      }
    }

    /* ======================================================================
       END OF VOLLEY -> UPGRADES -> ADVANCE BRICKS -> NEXT WAVE
       ====================================================================== */
    onVolleyFinished() {
      const s = this.state;
      s.balls.length = 0;
      s.launchX = s.nextLaunchX;
      this.dom.btnRecall.disabled = true;
      this.dom.comboBanner.classList.add('hidden');

      // Clean up dead bricks & collected pickups
      s.bricks = s.bricks.filter((b) => !b.dead);
      s.pickups = s.pickups.filter((p) => !p.collected);

      // Full-clear bonus!
      if (s.bricks.length === 0) {
        s.score += s.wave * 250;
        this.showToast(`✨ FULL CLEAR! 清屏奖励 +${s.wave * 250} 分`);
        if (s.inventory.relics.nano_vamp) this.healPlayer(14);
      }

      // Check Wave 30 Campaign Victory modal BEFORE normal turn transition
      if (s.justClearedCampaign) {
        s.justClearedCampaign = false;
        this.triggerCampaignVictory();
        return;
      }

      // Check queued Level-Up / Boss Chest upgrades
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
        ? '🏆 BOSS CHEST · 金色传说宝箱'
        : `★ LEVEL ${s.level} · 肉鸽三选一`;
      this.dom.upgradeBadge.className = 'upgrade-badge' + (next.isBossChest ? ' boss-chest' : '');
      this.dom.upgradeTitle.textContent = hasSuper ? '金色超武觉醒就绪！' : '选择一项核心强化';
      this.dom.upgradeSubtitle.textContent = hasSuper
        ? '你的双球组合已满足融合配方，立即觉醒金色超武！'
        : '扩充特效球编队或装备全局遗物，凑齐配方解锁超武';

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
        this.showToast(`🌟 觉醒超武【${card.name}】×2 已装填入弹夹！`);
      } else if (card.kind === 'ball') {
        const cur = inv.balls[card.id];
        if (!cur || cur.count === 0) {
          inv.balls[card.id] = { count: 2, level: 1 };
        } else {
          cur.count += 1;
          cur.level += 1;
        }
        this.save.discoveredBalls[card.id] = true;
      } else if (card.kind === 'relic') {
        inv.relics[card.id] = true;
        this.save.discoveredRelics[card.id] = true;
        // Immediate relic acquisition effects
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

      // 1. Healer Totem Bricks heal adjacent bricks before stepping down
      for (const h of s.bricks) {
        if (h.dead || h.kind !== 'healer') continue;
        const healAmt = Math.max(8, Math.round(h.maxHp * 0.22));
        for (const o of s.bricks) {
          if (o.dead || o.id === h.id || o.kind === 'boss') continue;
          if (Math.abs(o.col - h.col) <= 1 && Math.abs(o.row - h.row) <= 1) {
            o.hp = Math.min(o.maxHp, o.hp + healAmt);
          }
        }
        s.fx.spawnRing(h.cx, h.cy, 72, '#39ff7a', 0.35, 3);
      }

      // 2. Boss active ability (if a boss is alive)
      const activeBoss = s.bricks.find((b) => !b.dead && b.kind === 'boss');
      if (activeBoss) {
        NR.Roguelike.runBossEndTurnAbility(s, activeBoss);
      }

      // 3. Step all bricks & pickups down 1 row (unless frozen by Singularity Ultimate!)
      let breachDamage = 0;
      const frozen = s.freezeNextDescent;
      s.freezeNextDescent = false;

      if (!frozen) {
        for (const b of s.bricks) {
          if (b.dead) continue;
          if (b.fragileTurns > 0) b.fragileTurns--;

          b.row += 1;
          b.syncTargetPosition();

          // Check breach past Danger Floor (row + hCells > ROWS)
          if (b.row + b.hCells > B.ROWS) {
            if (b.kind === 'boss') {
              // Boss slams shield for heavy damage and bounces back 2 rows!
              breachDamage += 35;
              b.row = Math.max(2, b.row - 2);
              b.syncTargetPosition();
              s.fx.spawnRing(b.cx, B.DANGER_Y, 150, '#ff2a55', 0.45, 6);
            } else {
              // Normal/Elite brick explodes against player's shield line!
              breachDamage += b.kind === 'normal' || b.kind === 'triangle' ? 14 : 20;
              b.dead = true;
              s.fx.spawnParticles(b.cx, B.DANGER_Y, '#ff3355', 16, 220);
              s.fx.spawnRing(b.cx, B.DANGER_Y, 64, '#ff3355', 0.3, 4);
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

      // Decay wormhole portals
      for (const pt of s.portals) pt.ttlTurns--;
      s.portals = s.portals.filter((pt) => pt.ttlTurns > 0);

      // Apply shield breach damage (with Aegis Reflect relic mitigation & retaliation!)
      if (breachDamage > 0) {
        if (s.inventory.relics.aegis_reflect) {
          breachDamage = Math.round(breachDamage * 0.6);
          // Retaliation horizontal laser sweeps rows 8 & 9!
          this.fireRowLaser(B.DANGER_Y - B.CELL_H * 0.5, this.getEffectiveBaseDamage() * 4.5, '#00f0ff', 14);
          this.fireRowLaser(B.DANGER_Y - B.CELL_H * 1.5, this.getEffectiveBaseDamage() * 4.5, '#00f0ff', 14);
        }
        s.hp = Math.max(0, s.hp - breachDamage);
        s.damageFlash = 1.0;
        s.shake = 12;
        NR.Audio.playDamage();
        s.fx.spawnText(B.WIDTH / 2, B.DANGER_Y - 14, `-${breachDamage} HP 护盾受创!`, '#ff3355', 16);

        if (s.hp <= 0) {
          this.triggerGameOver();
          return;
        }
      }

      // 4. Advance wave counter & Ball Factory periodic bonus
      s.wave++;
      if (s.inventory.relics.ball_factory && s.wave % 3 === 0) {
        s.inventory.balls.normal.count += 1;
        this.showToast('🧬 量子增殖炉：自动增产 +1 脉冲光球！');
      }

      // 5. Spawn new wave (or Boss every 10 waves!)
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

      const lc = NR.LAUNCHERS.find((l) => l.id === s.launcherId);
      const now = new Date();
      const dateStr = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      this.save.history.unshift({
        date: dateStr,
        launcher: lc ? lc.name : '脉冲光学炮',
        wave: s.wave,
        score: s.score,
        maxCombo: s.maxCombo,
        victory: !!isVictory
      });
      this.save.history = this.save.history
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);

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
        <div class="res-stat"><span>通关波次</span><strong class="cyan">WAVE ${s.wave}</strong></div>
        <div class="res-stat"><span>当前总分</span><strong class="gold">${s.score.toLocaleString()}</strong></div>
        <div class="res-stat"><span>本局最高连击</span><strong class="magenta">${s.maxCombo}</strong></div>
        <div class="res-stat"><span>觉醒超武数</span><strong class="lime">${supersCount}</strong></div>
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
        ? '🎉 恭喜刷新个人历史最高分纪录！'
        : '护盾生命归零，换一套发射器流派再战一局！';

      this.dom.gameoverStats.innerHTML = `
        <div class="res-stat"><span>抵达波次</span><strong class="cyan">WAVE ${s.wave}</strong></div>
        <div class="res-stat"><span>最终得分</span><strong class="gold">${s.score.toLocaleString()}</strong></div>
        <div class="res-stat"><span>最高连击</span><strong class="magenta">${s.maxCombo}</strong></div>
        <div class="res-stat"><span>弹夹总量</span><strong class="lime">${s.getTotalBallCount()} 球</strong></div>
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
          body.innerHTML = '<div class="empty-hint">开始一局游戏后，可在此实时查看当前弹夹、超武进度与遗物。</div>';
          return;
        }
        // Current Ball Queue
        const bSec = document.createElement('div');
        bSec.className = 'codex-entry';
        bSec.style.flexDirection = 'column';
        bSec.innerHTML = `<strong style="color:#00f0ff;margin-bottom:6px">当前弹夹编队（共 ${s.getTotalBallCount()} 球）</strong>`;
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

        // Live Super-Weapon Recipe Progress
        for (const st of NR.Roguelike.getSuperWeaponStatuses(s.inventory)) {
          const row = document.createElement('div');
          row.className = 'recipe-row' + (st.forged ? ' forged' : st.ready ? ' ready' : '');
          const stateTag = st.forged ? '<span class="lime">已觉醒 ✓</span>' : st.ready ? '<span class="gold">下次升级可融合!</span>' : '<span class="hint-text">未合成</span>';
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

        // Active Relics
        const relIds = Object.keys(s.inventory.relics);
        for (const id of relIds) {
          const r = NR.RELICS[id];
          const item = document.createElement('div');
          item.className = 'codex-entry';
          item.innerHTML = `<div class="codex-ic">${r.icon}</div><div class="codex-info"><strong>${r.name} <span class="tag-violet">生效中</span></strong><p>${r.desc}</p></div>`;
          body.appendChild(item);
        }
      } else if (this.codexTab === 'balls') {
        // 4 Super-Weapons first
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
        // Base & Special balls
        for (const [id, bt] of Object.entries(NR.BALL_TYPES)) {
          const unlocked = !!this.save.discoveredBalls[id];
          const div = document.createElement('div');
          div.className = 'codex-entry' + (unlocked ? '' : ' locked');
          div.innerHTML = `
            <div class="codex-ic">${bt.icon}</div>
            <div class="codex-info">
              <strong>${bt.name} <span class="tag-cyan">${unlocked ? '已解锁' : '未遇过'}</span></strong>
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
          body.innerHTML = '<div class="empty-hint">暂无历史战绩，快开始第一局冲击高分吧！</div>';
        } else {
          this.save.history.forEach((h, i) => {
            const row = document.createElement('div');
            row.className = 'history-row';
            row.innerHTML = `
              <div>
                <strong>#${i + 1} ${h.launcher} ${h.victory ? '🏆' : ''}</strong>
                <div style="font-size:10.5px;color:#8ea4cc">${h.date} · WAVE ${h.wave} · 连击 ${h.maxCombo}</div>
              </div>
              <strong class="gold" style="font-size:15px">${h.score.toLocaleString()}</strong>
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
      this.dom.bossBannerName.textContent = meta.name;
      this.dom.bossBannerDesc.textContent = meta.subtitle;
      this.dom.bossBanner.classList.remove('hidden');
      clearTimeout(this.bossBannerTimer);
      this.bossBannerTimer = setTimeout(() => {
        this.dom.bossBanner.classList.add('hidden');
      }, 3100);
    }

    syncComboOverlay() {
      const s = this.state;
      if (s.combo >= 3) {
        this.dom.comboBanner.classList.remove('hidden');
        this.dom.comboCount.textContent = s.combo;
        const scale = Math.min(1.25, 1 + Math.min(25, s.combo) * 0.008);
        this.dom.comboBanner.style.transform = `scale(${scale})`;
      }
    }

    syncUltimateButton() {
      const s = this.state;
      const lc = NR.LAUNCHERS.find((l) => l.id === s.launcherId) || NR.LAUNCHERS[0];
      const pct = Math.min(100, Math.round((s.ultEnergy / s.ultMax) * 100));
      const ready = pct >= 100 && (s.phase === 'aiming' || s.phase === 'shooting');

      this.dom.ultFill.style.width = `${pct}%`;
      this.dom.ultIcon.textContent = lc.ultIcon;
      this.dom.ultName.textContent = lc.ultName;
      this.dom.ultStatus.textContent = ready
        ? '⚡ 充能完毕！点击或按空格释放'
        : `连击充能 ${pct}% (空格释放)`;
      this.dom.btnUltimate.disabled = !ready;
      this.dom.btnUltimate.classList.toggle('ready', ready);
    }

    syncHud() {
      const s = this.state;
      const lc = NR.LAUNCHERS.find((l) => l.id === s.launcherId) || NR.LAUNCHERS[0];
      const waveLabel = s.endless ? `${s.wave} ∞` : `${s.wave} / ${NR.BOARD.MAX_WAVE_CAMPAIGN}`;
      const totalBalls = s.getTotalBallCount();

      this.dom.hudLauncherTag.textContent = lc.name;
      this.dom.hudWave.textContent = waveLabel;
      this.dom.hudScore.textContent = s.score.toLocaleString();
      this.dom.hudMaxCombo.textContent = s.maxCombo;
      this.dom.hudBallTotal.textContent = totalBalls;

      this.dom.mobWave.textContent = waveLabel;
      this.dom.mobScore.textContent = s.score.toLocaleString();
      this.dom.mobBalls.textContent = totalBalls;

      // HP & XP Bars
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
          <span class="ball-dot" style="background:${def.color};box-shadow:0 0 8px ${def.glow || def.color}"></span>
          <span>${def.name} ×${entry.count}</span>
          ${entry.level > 1 ? `<span class="ball-lvl">Lv.${entry.level}</span>` : ''}
        `;
        qEl.appendChild(pill);
      }

      // Super-Weapon Recipe Tracker
      const recEl = this.dom.hudRecipes;
      recEl.innerHTML = '';
      const statuses = NR.Roguelike.getSuperWeaponStatuses(s.inventory);
      for (const st of statuses) {
        const row = document.createElement('div');
        row.className = 'recipe-row' + (st.forged ? ' forged' : st.ready ? ' ready' : '');
        const stateTag = st.forged
          ? '<span class="lime">已觉醒 ✓</span>'
          : st.ready
            ? '<span class="gold">升级可融合!</span>'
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
        relEl.innerHTML = '<div class="empty-hint">升级或击败 Boss 获得全局遗物被动</div>';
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
       MAIN REQUESTANIMATIONFRAME LOOP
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

      // Update bricks, pickups, portals animations
      for (const b of s.bricks) if (!b.dead) b.update(dt);
      for (const p of s.pickups) if (!p.collected) p.update(dt);
      for (const pt of s.portals) pt.update(dt);

      // Update visual FX & Blackhole/Supernova periodic ticks
      s.fx.update(
        dt,
        (bh) => {
          for (const br of s.bricks) {
            if (br.dead) continue;
            if (Math.hypot(br.cx - bh.x, br.cy - bh.y) <= bh.radius + br.w * 0.4) {
              this.applyDamage(br, bh.damagePerTick, {
                color: bh.isSupernova ? '#ffd53d' : '#c47dff',
                bypassShield: true,
                silentText: true
              });
            }
          }
        },
        (bh) => {
          // Supernova collapse detonation!
          this.triggerExplosion(bh.x, bh.y, 165, this.getEffectiveBaseDamage() * 4.5, '#ffd53d', true);
        }
      );

      if (s.phase !== 'shooting') return;

      // Auto speed-up after 8.5s at 1x so marathon ceiling bounces feel awesome!
      s.volleyTime += dt;
      if (s.volleyTime > 8.5 && s.speedMult === 1 && !s.autoSpedUp) {
        s.autoSpedUp = true;
        s.speedMult = 2;
        this.dom.hudSpeed.textContent = '2x';
        this.showToast('⏩ 超长连弹！已自动切换至 2x 倍速');
      }

      const simDt = dt * s.speedMult;

      // Sequential firing from volley queue
      if (s.volleyQueue.length > 0) {
        s.fireTimer -= simDt;
        while (s.fireTimer <= 0 && s.volleyQueue.length > 0) {
          this.spawnBallFromQueue();
          s.fireTimer += NR.BOARD.FIRE_INTERVAL;
        }
      }

      // Step all active balls
      const callbacks = {
        onWall: (ball, side) => {
          NR.Audio.playWall();
          if (side === 'top' && s.inventory.relics.ceiling_king) {
            s.fx.spawnParticles(ball.x, NR.BOARD.TOP_PAD + 4, '#ffd53d', 4, 110);
          }
        },
        onPickup: (pickup) => {
          NR.Audio.playPickup();
          if (pickup.kind === 'add_ball') {
            s.inventory.balls.normal = s.inventory.balls.normal || { count: 0, level: 1 };
            s.inventory.balls.normal.count += 1;
            s.fx.spawnText(pickup.x, pickup.y, '+1 弹珠', '#00f0ff', 13);
            s.fx.spawnParticles(pickup.x, pickup.y, '#00f0ff', 10, 150);
          } else if (pickup.kind === 'heal') {
            this.healPlayer(20);
            s.fx.spawnParticles(pickup.x, pickup.y, '#39ff7a', 12, 150);
          } else if (pickup.kind === 'energy') {
            this.gainUltEnergy(s.ultMax * 0.4);
            s.fx.spawnText(pickup.x, pickup.y, '+40% 能量', '#ffd53d', 13);
            s.fx.spawnParticles(pickup.x, pickup.y, '#ffd53d', 12, 150);
          }
          this.syncHud();
        },
        onPortal: (portal, ball) => {
          NR.Audio.playPortal();
          s.fx.spawnRing(portal.entryX, portal.entryY, 34, '#00f0ff', 0.25, 3);
          s.fx.spawnRing(portal.exitX, portal.exitY, 38, '#ff2a85', 0.28, 3);
          s.fx.spawnParticles(portal.exitX, portal.exitY, '#ff2a85', 8, 160);
        },
        onBrickHit: (ball, brick, hit) => this.handleBrickHit(ball, brick, hit),
        onLand: (ball) => {
          // Only primary (non-clone) ball landing sets next turn launch X
          if (!s.firstLanded && !ball.isClone) {
            s.firstLanded = true;
            s.nextLaunchX = ball.x;
          }
        }
      };

      // Run in fixed chunks when speedMult > 1 so collision precision stays 100% identical
      const chunks = s.speedMult;
      const chunkDt = simDt / chunks;
      for (let c = 0; c < chunks; c++) {
        for (let i = 0; i < s.balls.length; i++) {
          const b = s.balls[i];
          if (!b.dead) {
            NR.Physics.stepBall(b, chunkDt, s, callbacks);
          }
        }
      }

      // Prune landed balls
      s.balls = s.balls.filter((b) => !b.dead);

      // Update live score & XP smoothly while shooting
      this.dom.hudScore.textContent = s.score.toLocaleString();
      this.dom.mobScore.textContent = s.score.toLocaleString();
      this.dom.hudMaxCombo.textContent = s.maxCombo;
      this.dom.hudXpText.textContent = `${Math.round(s.xp)} / ${s.xpNext}`;
      this.dom.hudXpFill.style.width = `${Math.min(100, (s.xp / s.xpNext) * 100)}%`;

      // Finish volley once queue is empty & all balls landed
      if (s.volleyQueue.length === 0 && s.balls.length === 0) {
        this.onVolleyFinished();
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.NR_GAME = new Game();
  });
})();
