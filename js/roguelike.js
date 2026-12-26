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
     WAVE & BOSS SPAWNER (Spawns into Row 1; Row 0 stays open Ceiling Corridor!)
     ------------------------------------------------------------------------ */
  function calcWaveBaseHp(wave) {
    if (wave <= 30) {
      // Smoothly scales from ~26 at wave 1 up to ~740 at wave 29
      return Math.round(22 + wave * 12 + Math.pow(wave, 1.82) * 1.15);
    }
    // Endless overdrive escalation
    const w30 = calcWaveBaseHp(30);
    return Math.round(w30 * Math.pow(1.135, wave - 30));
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
    const baseHp = calcWaveBaseHp(wave);
    const endlessMult = wave > 30 ? Math.pow(1.15, wave - 30) : 1;
    const bossHpMult = bossKey === 10 ? 11.5 : bossKey === 20 ? 15.5 : 21.0;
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
      xpValue: 160
    });
    state.bricks.push(boss);

    // Flank with 1 barrel + 1 pickup so boss wave starts tactically fun!
    const leftCol = Math.max(0, startCol - 1);
    const rightCol = Math.min(NR.BOARD.COLS - 1, startCol + meta.wCells);
    if (leftCol < startCol) {
      state.bricks.push(
        new NR.Brick({
          col: leftCol,
          row: 1,
          kind: 'barrel',
          hp: Math.round(baseHp * 0.65),
          spawnAbove: true
        })
      );
    }
    if (rightCol >= startCol + meta.wCells) {
      state.pickups.push(new NR.Pickup(rightCol, 1, 'add_ball'));
    }

    // Core-X also deploys an immediate ceiling wormhole!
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

    const baseHp = calcWaveBaseHp(wave);
    // Guarantee +1 ball pickup in 1 free slot
    const pickupCol = freeCols.pop();
    state.pickups.push(new NR.Pickup(pickupCol, 1, 'add_ball'));

    // Optional bonus pickup (Heal if wounded, or Energy bolt every 3 waves)
    if (freeCols.length >= 3) {
      if (state.hp < state.maxHp * 0.72 && Math.random() < 0.48) {
        state.pickups.push(new NR.Pickup(freeCols.pop(), 1, 'heal'));
      } else if (wave % 3 === 0 && Math.random() < 0.65) {
        state.pickups.push(new NR.Pickup(freeCols.pop(), 1, 'energy'));
      }
    }

    // Decide how many bricks to place in row 1 (keep at least 1 gap for ceiling-sneak shots!)
    const maxBricks = Math.min(freeCols.length, Math.max(2, Math.min(5, freeCols.length - 1)));
    const count = Math.max(2, Math.min(maxBricks, 2 + Math.floor(Math.random() * 3) + (wave >= 8 ? 1 : 0)));
    const chosenCols = freeCols.slice(0, Math.min(count, freeCols.length));

    const triDirs = ['tl', 'tr', 'bl', 'br'];
    let specialSpawnedThisRow = 0;

    for (const col of chosenCols) {
      const roll = Math.random();
      let kind = 'normal';
      let hp = Math.round(baseHp * (0.85 + Math.random() * 0.35));
      let orientation = triDirs[Math.floor(Math.random() * 4)];

      if (wave >= 2 && roll < 0.19) {
        kind = 'triangle';
        hp = Math.round(baseHp * 0.9);
      } else if (wave >= 3 && roll < 0.28 && specialSpawnedThisRow < 2) {
        kind = 'barrel';
        hp = Math.round(baseHp * 0.62);
        specialSpawnedThisRow++;
      } else if (wave >= 4 && roll < 0.38 && specialSpawnedThisRow < 2) {
        kind = 'shield';
        hp = Math.round(baseHp * 1.15);
        specialSpawnedThisRow++;
      } else if (wave >= 5 && roll < 0.47 && specialSpawnedThisRow < 2) {
        kind = 'splitter';
        hp = Math.round(baseHp * 0.95);
        specialSpawnedThisRow++;
      } else if (wave >= 6 && roll < 0.54 && specialSpawnedThisRow < 2) {
        kind = 'healer';
        hp = Math.round(baseHp * 1.05);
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

    // Wormhole Portal every 4 waves starting wave 4
    if (wave >= 4 && wave % 4 === 0) {
      ensurePortalOnBoard(state, 3);
    }
  }

  function runBossEndTurnAbility(state, boss) {
    if (!boss || boss.dead || !boss.bossMeta) return;
    const baseHp = calcWaveBaseHp(state.wave);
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
      // Summon 1 guard brick and 1 explosive barrel beside Boss (risk/reward!)
      const c1 = free.pop();
      state.bricks.push(
        new NR.Brick({ col: c1, row: spawnRow, kind: 'barrel', hp: Math.round(baseHp * 0.55) })
      );
      if (free.length > 0) {
        const c2 = free.pop();
        state.bricks.push(
          new NR.Brick({ col: c2, row: spawnRow, kind: 'normal', hp: Math.round(baseHp * 0.75) })
        );
      }
      state.fx.spawnText(boss.cx, boss.y + boss.h + 12, '母体产卵 · 打爆炸药桶反噬!', '#39ff7a', 12);
    } else if (ability === 'shield_pulse' && state.wave % 2 === 0) {
      const c1 = free.pop();
      state.bricks.push(
        new NR.Brick({ col: c1, row: spawnRow, kind: 'shield', hp: Math.round(baseHp * 0.9) })
      );
    } else if (ability === 'core_overdrive') {
      const c1 = free.pop();
      state.bricks.push(
        new NR.Brick({
          col: c1,
          row: spawnRow,
          kind: Math.random() < 0.5 ? 'healer' : 'barrel',
          hp: Math.round(baseHp * 0.85)
        })
      );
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
