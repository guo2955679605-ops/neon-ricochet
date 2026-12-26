/* ==========================================================================
   NEON RICOCHET: OVERDRIVE — Game Configuration & Content Tables
   ========================================================================== */
(function () {
  const NR = (window.NR = window.NR || {});

  NR.BOARD = {
    WIDTH: 448,
    HEIGHT: 640,
    WALL_PAD: 14,
    TOP_PAD: 14,
    COLS: 7,
    ROWS: 10, // Row 0 = top ceiling corridor; Rows 1..9 = grid; crossing row 9 bottom = breach
    CELL_W: 60, // 7 * 60 = 420 -> 14..434
    CELL_H: 54, // 10 * 54 = 540 -> 14..554
    DANGER_Y: 14 + 10 * 54, // 554
    LAUNCH_Y: 602,
    BALL_RADIUS: 6.2,
    BALL_SPEED: 740,
    FIRE_INTERVAL: 0.058, // seconds between consecutive balls in volley
    MAX_ACTIVE_BALLS: 145, // safety cap for silky 60fps even with Quantum Clone + Split
    MAX_WAVE_CAMPAIGN: 30
  };

  /* ------------------------------------------------------------------------
     4 STARTER LAUNCHERS (All unlocked out-of-the-box)
     ------------------------------------------------------------------------ */
  NR.LAUNCHERS = [
    {
      id: 'pulse',
      name: '脉冲光学炮',
      icon: '💠',
      color: '#00f0ff',
      starterBalls: { normal: 4, laser: 2 },
      starterDesc: '普通球×4 + 激光球×2',
      ultName: '天基轨道光束',
      ultIcon: '⚡',
      ultDesc: '召唤 3 道贯穿全场的巨型轨道激光，灼烧高价值列并无视护盾',
      ultChargeNeeded: 55
    },
    {
      id: 'storm',
      name: '雷暴过载核',
      icon: '🌩️',
      color: '#ffd53d',
      starterBalls: { normal: 4, lightning: 2 },
      starterDesc: '普通球×4 + 闪电球×2',
      ultName: '全频电磁风暴',
      ultIcon: '🌩️',
      ultDesc: '向场上所有敌人连续劈下 5 轮高频连锁落雷，收割残血极爽',
      ultChargeNeeded: 55
    },
    {
      id: 'phantom',
      name: '幻影裂变舱',
      icon: '❇️',
      color: '#39ff7a',
      starterBalls: { normal: 5, split: 2 },
      starterDesc: '普通球×5 + 分裂球×2',
      ultName: '量子镜像倍增',
      ultIcon: '✨',
      ultDesc: '将空中飞行中的弹珠原地复制翻倍！（无球飞行时直接齐射 14 颗幻影球）',
      ultChargeNeeded: 60
    },
    {
      id: 'singularity',
      name: '奇点重装炮',
      icon: '🌀',
      color: '#b666ff',
      starterBalls: { normal: 3, bomb: 1, blackhole: 1 },
      starterDesc: '普通球×3 + 炸弹球×1 + 黑洞球×1',
      ultName: '引力坍缩冲击',
      ultIcon: '🌌',
      ultDesc: '引爆全屏震荡波重创全体方块，并冻结本回合敌方下压 1 次',
      ultChargeNeeded: 60
    }
  ];

  /* ------------------------------------------------------------------------
     BASE & SPECIAL BALL DEFINITIONS
     ------------------------------------------------------------------------ */
  NR.BALL_TYPES = {
    normal: {
      id: 'normal',
      name: '脉冲光球',
      icon: '⚪',
      color: '#e8fbff',
      glow: '#00f0ff',
      dmgMult: 1.0,
      isSpecial: false,
      desc: '稳定高速的基础光能弹珠，拾取棋盘上的 +1 球体可持续扩充数量。'
    },
    laser: {
      id: 'laser',
      name: '激光球',
      icon: '🔷',
      color: '#00f0ff',
      glow: '#00aaff',
      dmgMult: 1.05,
      isSpecial: true,
      desc: '每次撞击方块释放贯穿整行或整列的霓虹激光（无视正面护盾），升级提升激光伤害与双轴概率。'
    },
    lightning: {
      id: 'lightning',
      name: '闪电球',
      icon: '⚡',
      color: '#ffe64d',
      glow: '#ffae00',
      dmgMult: 1.05,
      isSpecial: true,
      desc: '命中时激发链式电弧弹射周围 3~6 个相邻方块，专克密集砖阵。'
    },
    bomb: {
      id: 'bomb',
      name: '爆破炸弹球',
      icon: '💥',
      color: '#ff6b2b',
      glow: '#ff2a55',
      dmgMult: 1.1,
      isSpecial: true,
      desc: '撞击触发范围等离子爆破，对周围 3×3 区域造成高额溅射伤害与微震反馈。'
    },
    split: {
      id: 'split',
      name: '裂变分裂球',
      icon: '✳️',
      color: '#39ff7a',
      glow: '#00d957',
      dmgMult: 0.95,
      isSpecial: true,
      desc: '首次命中后裂变出 2 颗高速镜像子球继续连弹，升级增加单回合触发次数！'
    },
    blackhole: {
      id: 'blackhole',
      name: '引力黑洞球',
      icon: '🌀',
      color: '#c47dff',
      glow: '#8822ff',
      dmgMult: 1.0,
      isSpecial: true,
      desc: '命中生成短暂微型奇点，持续脉冲绞杀周围方块并轻微牵引路过的友方弹珠集火。'
    },
    frost: {
      id: 'frost',
      name: '极寒冰晶球',
      icon: '❄️',
      color: '#7cf7ff',
      glow: '#38c8ff',
      dmgMult: 1.15,
      isSpecial: true,
      desc: '给命中目标附加【脆化】（受击伤害 +35%），且直接穿透斩杀残血脆皮砖不减速！'
    }
  };

  /* ------------------------------------------------------------------------
     4 GOLDEN DUAL-BALL FUSION SUPER-WEAPONS
     ------------------------------------------------------------------------ */
  NR.SUPER_WEAPONS = {
    railgun: {
      id: 'railgun',
      name: '电磁十字轨道炮',
      icon: '☄️',
      color: '#ffd53d',
      glow: '#00f0ff',
      recipe: ['laser', 'lightning'],
      dmgMult: 1.55,
      isSuper: true,
      desc: '【激光 + 闪电】每次撞击同时射出十字全屏轨道激光，并沿光束引爆高额连锁落雷！加入 2 颗金色超武球。'
    },
    supernova: {
      id: 'supernova',
      name: '坍缩超新星',
      icon: '🌟',
      color: '#ffae2b',
      glow: '#ff2a85',
      recipe: ['bomb', 'blackhole'],
      dmgMult: 1.65,
      isSuper: true,
      desc: '【炸弹 + 黑洞】命中生成巨型引力奇点持续绞杀，坍缩后触发大范围金色超新星二次震爆！加入 2 颗金色超武球。'
    },
    prism: {
      id: 'prism',
      name: '极光幻影暴雨',
      icon: '💎',
      color: '#66fff5',
      glow: '#ff66e0',
      recipe: ['split', 'frost'],
      dmgMult: 1.45,
      isSuper: true,
      desc: '【分裂 + 冰晶】每次触发裂变出 3 颗穿透极光棱镜，挂上 +50% 深度脆化并横穿残血阵线！加入 2 颗金色超武球。'
    },
    thunder_swarm: {
      id: 'thunder_swarm',
      name: '雷霆万钧蜂群',
      icon: '🔱',
      color: '#fff066',
      glow: '#39ff7a',
      recipe: ['lightning', 'split'],
      dmgMult: 1.45,
      isSuper: true,
      desc: '【闪电 + 分裂】分裂出的每一颗子球都携带高频高压电弧，钻进顶缝瞬间化身全屏电网！加入 2 颗金色超武球。'
    }
  };

  /* Helper to look up any ball definition (base, special, or super) */
  NR.getBallDef = function (id) {
    return NR.BALL_TYPES[id] || NR.SUPER_WEAPONS[id] || NR.BALL_TYPES.normal;
  };

  /* ------------------------------------------------------------------------
     12 GLOBAL PASSIVE RELICS
     ------------------------------------------------------------------------ */
  NR.RELICS = {
    overload_coil: {
      id: 'overload_coil',
      name: '过载线圈',
      icon: '⚡',
      desc: '每累计 40 次连击，自动召唤 3 道高能天雷轰击随机方块（8×基础伤害）。'
    },
    holo_sight: {
      id: 'holo_sight',
      name: '全息瞄准镜',
      icon: '🎯',
      desc: '瞄准辅助线升级为【完整二次反弹预测】，且全队暴击率 +12%。'
    },
    kinetic_wall: {
      id: 'kinetic_wall',
      name: '动能回弹壁',
      icon: '🔋',
      desc: '弹珠每次撞击左右墙壁，本回合伤害提升 +22%（最高叠加至 +132%）。'
    },
    nano_vamp: {
      id: 'nano_vamp',
      name: '嗜血纳米盾',
      icon: '💚',
      desc: '立即恢复 20 HP 且上限 +15；此后每次击杀精英/Boss 或清屏回复 14 HP。'
    },
    crit_prism: {
      id: 'crit_prism',
      name: '暴击棱镜',
      icon: '💎',
      desc: '所有弹珠与特效暴击率 +24%，暴击造成 2.0× 金色爆发伤害。'
    },
    exec_chip: {
      id: 'exec_chip',
      name: '处决芯片',
      icon: '☠️',
      desc: '任意命中血量低于 20% 的非 Boss 方块时，直接秒杀汽化并额外送 2 点经验。'
    },
    turbo_core: {
      id: 'turbo_core',
      name: '急速充能器',
      icon: '🚀',
      desc: '主动大招连击充能速度 +60%，且每回合开局自动获得 +18% 大招能量。'
    },
    first_strike: {
      id: 'first_strike',
      name: '先手核爆弹',
      icon: '💣',
      desc: '每回合第一颗命中方块的弹珠触发大范围先手震荡波（5×基础伤害）。'
    },
    ceiling_king: {
      id: 'ceiling_king',
      name: '天花板霸主',
      icon: '👑',
      desc: '弹珠只要撞击过顶部天花板，本回合剩余时间伤害永久提升 +45%！'
    },
    ball_factory: {
      id: 'ball_factory',
      name: '量子增殖炉',
      icon: '🧬',
      desc: '立即获得 +3 颗普通光球，且此后每推进 3 波自动额外 +1 颗光球。'
    },
    combo_amp: {
      id: 'combo_amp',
      name: '谐振增幅器',
      icon: '📡',
      desc: '单回合内连击每满 25 次，本回合全队伤害额外叠乘 +14%，越弹越恐怖！'
    },
    aegis_reflect: {
      id: 'aegis_reflect',
      name: '反伤力场盾',
      icon: '🛡️',
      desc: '方块触底造成的生命伤害降低 40%，且受伤时自动发射横扫全屏的反击激光。'
    }
  };

  /* ------------------------------------------------------------------------
     3 CAMPAIGN STAGE BOSSES (Waves 10, 20, 30; recycled in Endless)
     ------------------------------------------------------------------------ */
  NR.BOSSES = {
    10: {
      id: 'prism_warden',
      name: '重装棱镜守卫',
      subtitle: '底部带 75% 减伤棱镜盾，打墙壁绕顶缝反弹破核！',
      wCells: 2,
      hCells: 2,
      color: '#00d2ff',
      accent: '#ffd53d',
      hasFrontShield: true,
      ability: 'shield_pulse'
    },
    20: {
      id: 'hive_matriarch',
      name: '蜂巢裂变母体',
      subtitle: '每回合召唤护卫砖与炸药桶，引爆炸药桶反噬母体！',
      wCells: 3,
      hCells: 2,
      color: '#ff2a85',
      accent: '#39ff7a',
      hasFrontShield: false,
      ability: 'summon_hive'
    },
    30: {
      id: 'neon_core_x',
      name: '霓虹主脑 CORE-X',
      subtitle: '终极核心：部署虫洞并召唤再生无人机，全力集火摧毁！',
      wCells: 3,
      hCells: 2,
      color: '#b666ff',
      accent: '#ffd53d',
      hasFrontShield: true,
      ability: 'core_overdrive'
    }
  };
})();
