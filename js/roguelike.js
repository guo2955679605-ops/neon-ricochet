/* ==========================================================================
   NEON RICOCHET: OVERDRIVE — Roguelike Progression, Synergies, Waves & Save
   ========================================================================== */
(function () {
  const NR = (window.NR = window.NR || {});

  const SAVE_KEY = 'neon_ricochet_overdrive_v1';

  function defaultSave() {
    return {
      highScore: 0,
      bestWave: 0,
      maxCombo: 0,
      muted: false,
      bgmMuted: false,
      discoveredBalls: { normal: true },
      discoveredSupers: {},
      discoveredRelics: {},
      history: []
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultSave(), parsed);
    } catch (_) {
      return defaultSave();
    }
  }

  function persistSave(save) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (_) {
      // Ignore storage quota / private mode issues
    }
  }

  /* ------------------------------------------------------------------------
     SUPER-WEAPON RECIPE TRACKING & ELIGIBILITY
     ------------------------------------------------------------------------ */
  function getSuperWeaponStatuses(inventory) {
    const out = [];
    for (const id of Object.keys(NR.SUPER_WEAPONS)) {
      const sw = NR.SUPER_WEAPONS[id];
      const [aId, bId] = sw.recipe;
      const a = inventory.balls[aId] || { count: 0, level: 0 };
      const b = inventory.balls[bId] || { count: 0, level: 0 };
      const forged = !!(inventory.balls[id] && inventory.balls[id].count > 0);
      const haveA = a.count > 0;
      const haveB = b.count > 0;
      // Ready when holding both ingredients and total investment >= 3 (very achievable!)
      const ready = !forged && haveA && haveB && (a.count + b.count >= 3 || a.level + b.level >= 3);
      out.push({
        id,
        def: sw,
        aId,
        bId,
        haveA,
        haveB,
        forged,
        ready
      });
    }
    return out;
  }

  function getSynergyHintForBall(ballId, inventory) {
    const statuses = getSuperWeaponStatuses(inventory);
    // Prioritize recipes where player ALREADY owns the partner ball!
    for (const st of statuses) {
      if (st.forged) continue;
      if (st.aId === ballId && st.haveB) {
        return `🔥 与已持有【${NR.BALL_TYPES[st.bId].name}】可融合超武【${st.def.name}】!`;
      }
      if (st.bId === ballId && st.haveA) {
        return `🔥 与已持有【${NR.BALL_TYPES[st.aId].name}】可融合超武【${st.def.name}】!`;
      }
    }
    for (const st of statuses) {
      if (st.forged) continue;
      if (st.aId === ballId) {
        return `🔗 搭配【${NR.BALL_TYPES[st.bId].name}】可解锁超武【${st.def.name}】`;
      }
      if (st.bId === ballId) {
        return `🔗 搭配【${NR.BALL_TYPES[st.aId].name}】可解锁超武【${st.def.name}】`;
      }
    }
    return '';
  }

  /* ------------------------------------------------------------------------
     3-CHOICE UPGRADE DRAFT GENERATOR
     ------------------------------------------------------------------------ */
  function generateUpgradeChoices(state, isBossChest = false) {
    const inv = state.inventory;
    const choices = [];
    const usedKeys = new Set();

    // 1. Check ready Golden Super-Weapon Evolutions
    const readySupers = getSuperWeaponStatuses(inv).filter((s) => s.ready);
    if (readySupers.length > 0 && (isBossChest || Math.random() < 0.72)) {
      const pick = readySupers[Math.floor(Math.random() * readySupers.length)];
      choices.push({
        kind: 'super',
        id: pick.id,
        name: pick.def.name,
        icon: pick.def.icon,
        tag: '金色超武觉醒',
        desc: pick.def.desc,
        synergy: `✨ 配方达成：${NR.BALL_TYPES[pick.aId].name} + ${NR.BALL_TYPES[pick.bId].name}`
      });
      usedKeys.add('super:' + pick.id);
    }

    // Build candidate pool of Special Balls
    const specialBallIds = Object.keys(NR.BALL_TYPES).filter((k) => NR.BALL_TYPES[k].isSpecial);
    const ballPool = specialBallIds.map((id) => {
      const def = NR.BALL_TYPES[id];
      const cur = inv.balls[id] || { count: 0, level: 0 };
      const isNew = cur.count === 0;
      return {
        kind: 'ball',
        id,
        name: isNew ? def.name : `${def.name} Lv.${cur.level + 1}`,
        icon: def.icon,
        tag: isNew ? '新特效球 ×2' : `强化 +1球 / Lv.${cur.level + 1}`,
        desc: isNew
          ? `${def.desc}（加入 2 颗至发射编队）`
          : `弹夹 +1 颗【${def.name}】，且触发范围/连锁/伤害全面提升！`,
        synergy: getSynergyHintForBall(id, inv),
        weight: getSynergyHintForBall(id, inv).startsWith('🔥') ? 2.4 : isNew ? 1.5 : 1.2
      };
    });

    // Build candidate pool of unowned Relics
    const relicPool = Object.keys(NR.RELICS)
      .filter((id) => !inv.relics[id])
      .map((id) => {
        const def = NR.RELICS[id];
        return {
          kind: 'relic',
          id,
          name: def.name,
          icon: def.icon,
          tag: isBossChest ? 'Boss 传说遗物' : '全局被动遗物',
          desc: def.desc,
          synergy: '',
          weight: isBossChest ? 2.0 : 1.35
        };
      });

    // Guarantee at least 1 Relic on Boss Chest (and usually 1 relic + 2 balls on normal level-up)
    function pickWeighted(pool) {
      const avail = pool.filter((item) => !usedKeys.has(`${item.kind}:${item.id}`));
      if (avail.length === 0) return null;
      const totalW = avail.reduce((s, x) => s + (x.weight || 1), 0);
      let r = Math.random() * totalW;
      for (const item of avail) {
        r -= item.weight || 1;
        if (r <= 0) {
          usedKeys.add(`${item.kind}:${item.id}`);
          return item;
        }
      }
      const last = avail[avail.length - 1];
      usedKeys.add(`${last.kind}:${last.id}`);
      return last;
    }

    // Slot 1 or 2: try to include a Relic
    if (relicPool.length > 0 && choices.length < 3) {
      const rCard = pickWeighted(relicPool);
      if (rCard) choices.push(rCard);
    }

    // Fill remaining slots from balls first, then relics
    while (choices.length < 3) {
      const wantRelic = Math.random() < (isBossChest ? 0.5 : 0.35);
      let card = wantRelic ? pickWeighted(relicPool) : pickWeighted(ballPool);
      if (!card) card = pickWeighted(ballPool) || pickWeighted(relicPool);
      if (!card) {
        // Endless fallback overclock card
        const idx = choices.length;
        card = {
          kind: 'overclock',
          id: 'overclock_' + idx,
          name: idx === 0 ? '全弹超频核心' : '量子扩容弹仓',
          icon: idx === 0 ? '🔥' : '⚪',
          tag: '无限超载',
          desc:
            idx === 0
              ? '全队基础伤害永久 +20%，并恢复 20 点护盾生命！'
              : '立即获得 +4 颗普通光球，并全队基础伤害 +10%！',
          synergy: ''
        };
        usedKeys.add('overclock:' + idx);
      }
      choices.push(card);
    }

    // Keep Golden Super-Weapon prominently first if present
    choices.sort((a, b) => (a.kind === 'super' ? -1 : b.kind === 'super' ? 1 : 0));
    return choices;
  }

  /* ------------------------------------------------------------------------
     WAVE & BOSS SPAWNER (Tighter tactical formations; Row 0 stays open!)
     ------------------------------------------------------------------------ */
  function calcWaveBaseHp(wave, diffId = 'hard') {
    const diff = (NR.DIFFICULTIES && NR.DIFFICULTIES[diffId]) || { hpMult: 1.0 };
    let hp;
    if (wave <= 30) {
      // Challenging tactical curve: W1 ~60, W5 ~235, W10 ~680, W20 ~2450, W30 ~5650
      hp = 38 + wave * 20 + Math.pow(wave, 2.18) * 2.9;
    } else {
      const w30 = 38 + 30 * 20 + Math.pow(30, 2.18) * 2.9;
      hp = w30 * Math.pow(1.16, wave - 30);
    }
    return Math.round(hp * diff.hpMult);
  }

  function getOccupiedColsAtRow(state, targetRow) {
    const occ = new Set();
    for (const b of state.bricks) {
      if (b.dead) continue;
      if (targetRow >= b.row && targetRow < b.row + b.hCells) {
        for (let c = b.col; c < b.col + b.wCells; c++) occ.add(c);
      }
    }
    return occ;
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function spawnBossWave(state, wave) {
    const bossKey = wave % 30 === 0 ? 30 : wave % 30 === 20 ? 20 : 10;
    const meta = NR.BOSSES[bossKey];
    const baseHp = calcWaveBaseHp(wave, state.difficulty);
    const endlessMult = wave > 30 ? Math.pow(1.16, wave - 30) : 1;
    // Epic multi-turn Total Assault Boss HP pools!
    const bossHpMult = bossKey === 10 ? 15.0 : bossKey === 20 ? 19.5 : 26.0;
    const bossHp = Math.round(baseHp * bossHpMult * endlessMult);

    const startCol = Math.floor((NR.BOARD.COLS - meta.wCells) / 2);
    const boss = new NR.Brick({
      col: startCol,
      row: 1,
      wCells: meta.wCells,
      hCells: meta.hCells,
      kind: 'boss',
      hp: bossHp,
      bossMeta: meta,
      spawnAbove: true,
      xpValue: 180
    });
    state.bricks.push(boss);

    // Flank Boss with real escorts (Shielded guard on one side, Barrel/Pickup on the other)
    const leftCol = Math.max(0, startCol - 1);
    const rightCol = Math.min(NR.BOARD.COLS - 1, startCol + meta.wCells);
    if (leftCol < startCol) {
      state.bricks.push(
        new NR.Brick({
          col: leftCol,
          row: 1,
          kind: bossKey === 20 ? 'barrel' : 'shield',
          hp: Math.round(baseHp * (bossKey === 20 ? 0.85 : 1.25)),
          spawnAbove: true
        })
      );
    }
    if (rightCol >= startCol + meta.wCells) {
      state.bricks.push(
        new NR.Brick({
          col: rightCol,
          row: 1,
          kind: bossKey === 30 ? 'healer' : 'normal',
          hp: Math.round(baseHp * 1.15),
          spawnAbove: true
        })
      );
    }

    if (meta.ability === 'core_overdrive') {
      ensurePortalOnBoard(state, 4);
    }

    return meta;
  }

  function ensurePortalOnBoard(state, ttl = 3) {
    if (state.portals.length > 0) return;
    // Find an empty cell in rows 5..7 for entry, and put exit in Row 0 (ceiling corridor)
    const entryCandidates = [];
    for (let r = 5; r <= 7; r++) {
      const occ = getOccupiedColsAtRow(state, r);
      for (let c = 1; c < NR.BOARD.COLS - 1; c++) {
        if (!occ.has(c)) entryCandidates.push({ col: c, row: r });
      }
    }
    if (entryCandidates.length === 0) {
      entryCandidates.push({ col: 3, row: 6 });
    }
    const entry = entryCandidates[Math.floor(Math.random() * entryCandidates.length)];
    const exitCol = entry.col <= 3 ? 5 : 1;
    state.portals.push(new NR.PortalPair(entry.col, entry.row, exitCol, 0, ttl));
  }

  function spawnNormalWave(state, wave) {
    const B = NR.BOARD;
    const occRow1 = getOccupiedColsAtRow(state, 1);
    const freeCols = [];
    for (let c = 0; c < B.COLS; c++) {
      if (!occRow1.has(c)) freeCols.push(c);
    }
    if (freeCols.length === 0) return;
    shuffle(freeCols);

    const baseHp = calcWaveBaseHp(wave, state.difficulty);
    // +1 Ball pickup: guaranteed early (W1-6), 75% chance W7+ so ammo growth feels earned
    if (freeCols.length >= 2 && (wave <= 6 || Math.random() < 0.78)) {
      const pickupCol = freeCols.pop();
      state.pickups.push(new NR.Pickup(pickupCol, 1, 'add_ball'));
    }

    // Scarcer bonus pickups (Heal only when genuinely hurt, Energy occasionally)
    if (freeCols.length >= 4) {
      if (state.hp < state.maxHp * 0.58 && Math.random() < 0.28) {
        state.pickups.push(new NR.Pickup(freeCols.pop(), 1, 'heal'));
      } else if (wave % 4 === 0 && Math.random() < 0.5) {
        state.pickups.push(new NR.Pickup(freeCols.pop(), 1, 'energy'));
      }
    }

    // Denser tactical rows: 4 to 6 bricks per row (leaving 1-2 tight skill gaps for ceiling shots!)
    const maxBricks = Math.min(freeCols.length, Math.max(3, B.COLS - 1));
    const minBricks = wave <= 2 ? 4 : wave <= 7 ? 4 : 5;
    const count = Math.min(
      maxBricks,
      minBricks + (Math.random() < (wave >= 12 ? 0.65 : 0.45) ? 1 : 0)
    );
    const chosenCols = freeCols.slice(0, Math.min(count, freeCols.length));

    const triDirs = ['tl', 'tr', 'bl', 'br'];
    let specialSpawnedThisRow = 0;
    const maxSpecials = wave >= 10 ? 3 : 2;

    for (const col of chosenCols) {
      const roll = Math.random();
      let kind = 'normal';
      let hp = Math.round(baseHp * (0.92 + Math.random() * 0.42));
      let orientation = triDirs[Math.floor(Math.random() * 4)];

      if (wave >= 2 && roll < 0.16) {
        kind = 'triangle';
        hp = Math.round(baseHp * 1.0);
      } else if (wave >= 2 && roll < 0.30 && specialSpawnedThisRow < maxSpecials) {
        kind = 'shield';
        hp = Math.round(baseHp * 1.35);
        specialSpawnedThisRow++;
      } else if (wave >= 3 && roll < 0.41 && specialSpawnedThisRow < maxSpecials) {
        kind = 'splitter';
        hp = Math.round(baseHp * 1.15);
        specialSpawnedThisRow++;
      } else if (wave >= 4 && roll < 0.52 && specialSpawnedThisRow < maxSpecials) {
        kind = 'healer';
        hp = Math.round(baseHp * 1.25);
        specialSpawnedThisRow++;
      } else if (wave >= 3 && roll < 0.58 && specialSpawnedThisRow < maxSpecials) {
        // Barrels are rarer high-value tactical opportunities!
        kind = 'barrel';
        hp = Math.round(baseHp * 0.8);
        specialSpawnedThisRow++;
      }

      state.bricks.push(
        new NR.Brick({
          col,
          row: 1,
          kind,
          orientation,
          hp,
          spawnAbove: true
        })
      );
    }

    if (wave >= 5 && wave % 5 === 0) {
      ensurePortalOnBoard(state, 3);
    }
  }

  function runBossEndTurnAbility(state, boss) {
    if (!boss || boss.dead || !boss.bossMeta) return;
    const baseHp = calcWaveBaseHp(state.wave, state.difficulty);
    const ability = boss.bossMeta.ability;
    const spawnRow = Math.min(NR.BOARD.ROWS - 2, boss.row + boss.hCells);
    const occ = getOccupiedColsAtRow(state, spawnRow);
    const free = [];
    for (let c = 0; c < NR.BOARD.COLS; c++) {
      if (!occ.has(c)) free.push(c);
    }
    if (free.length === 0) return;
    shuffle(free);

    if (ability === 'summon_hive') {
      // Summons 2 tough pudding escorts + 1 explosive puffer-bomb!
      const c1 = free.pop();
      state.bricks.push(
        new NR.Brick({ col: c1, row: spawnRow, kind: 'barrel', hp: Math.round(baseHp * 0.75) })
      );
      for (let i = 0; i < 2 && free.length > 0; i++) {
        state.bricks.push(
          new NR.Brick({
            col: free.pop(),
            row: spawnRow,
            kind: i === 0 ? 'splitter' : 'normal',
            hp: Math.round(baseHp * 1.05)
          })
        );
      }
      state.fx.spawnText(boss.cx, boss.y + boss.h + 12, '女皇召唤布丁护卫队！', '#ff5294', 12);
    } else if (ability === 'shield_pulse') {
      // Peroro summons 1-2 Cookie-Shield Knights every single turn!
      const num = state.difficulty === 'insane' ? 2 : 1;
      for (let i = 0; i < num && free.length > 0; i++) {
        state.bricks.push(
          new NR.Brick({ col: free.pop(), row: spawnRow, kind: 'shield', hp: Math.round(baseHp * 1.2) })
        );
      }
      state.fx.spawnText(boss.cx, boss.y + boss.h + 12, '佩洛洛展开饼干护盾阵！', '#1296f5', 12);
    } else if (ability === 'core_overdrive') {
      // Core-X heals 6% if any Nurse Healer is alive on board, and deploys Healer + Shield guard!
      const hasNurse = state.bricks.some((o) => !o.dead && o.kind === 'healer');
      if (hasNurse) {
        const healBoss = Math.round(boss.maxHp * 0.06);
        boss.hp = Math.min(boss.maxHp, boss.hp + healBoss);
        state.fx.spawnText(boss.cx, boss.y + 12, `天使回血 +${NR.formatHp(healBoss)}`, '#12b886', 13);
      }
      if (free.length > 0) {
        state.bricks.push(
          new NR.Brick({ col: free.pop(), row: spawnRow, kind: 'healer', hp: Math.round(baseHp * 1.15) })
        );
      }
      if (free.length > 0) {
        state.bricks.push(
          new NR.Brick({ col: free.pop(), row: spawnRow, kind: 'shield', hp: Math.round(baseHp * 1.25) })
        );
      }
      if (state.portals.length === 0) ensurePortalOnBoard(state, 3);
    }
  }

  NR.Roguelike = {
    loadSave,
    persistSave,
    getSuperWeaponStatuses,
    getSynergyHintForBall,
    generateUpgradeChoices,
    calcWaveBaseHp,
    spawnBossWave,
    spawnNormalWave,
    runBossEndTurnAbility,
    ensurePortalOnBoard
  };
})();
