/* ==========================================================================
   BLUE RICOCHET: SCHALE BOUNCE! — Game Config & Blue Archive Student Roster
   ========================================================================== */
(function () {
  const NR = (window.NR = window.NR || {});

  NR.BOARD = {
    WIDTH: 448,
    HEIGHT: 640,
    WALL_PAD: 14,
    TOP_PAD: 14,
    COLS: 7,
    ROWS: 10, // Row 0 = Sky Bounce Corridor; Rows 1..9 = active grid
    CELL_W: 60,
    CELL_H: 54,
    DANGER_Y: 14 + 10 * 54, // 554
    LAUNCH_Y: 602,
    BALL_RADIUS: 6.4,
    BALL_SPEED: 740,
    FIRE_INTERVAL: 0.058,
    MAX_ACTIVE_BALLS: 145,
    MAX_WAVE_CAMPAIGN: 30
  };

  NR.DIFFICULTIES = {
    hard: {
      id: 'hard',
      label: 'HARD · 战术挑战',
      badge: 'HARD',
      hpMult: 1.0,
      playerHp: 80,
      breachNormal: 20,
      breachElite: 28,
      breachBoss: 45,
      scoreMult: 1.0,
      desc: '密集阵型 + 强力精英 + 多回合总力战 Boss'
    },
    insane: {
      id: 'insane',
      label: 'INSANE · 总力战极限',
      badge: '🔥INSANE',
      hpMult: 1.45,
      playerHp: 60,
      breachNormal: 26,
      breachElite: 34,
      breachBoss: 55,
      scoreMult: 1.5,
      desc: '60 HP 极限容错 · 敌血 ×1.45 · 总分 ×1.5'
    }
  };

  /* ------------------------------------------------------------------------
     4 BLUE ARCHIVE STYLE HALO STUDENTS (All unlocked out-of-the-box!)
     ------------------------------------------------------------------------ */
  NR.LAUNCHERS = [
    {
      id: 'pulse',
      name: '白洲·星奈',
      school: '对策战术部',
      icon: '💠',
      portrait: 'assets/char_hoshina.jpg',
      color: '#1ea7ff',
      haloColor: '#38c8ff',
      starterBalls: { normal: 4, laser: 2 },
      starterDesc: '星光弹×4 + 极光射线×2',
      ultName: 'EX · 星穹光轨齐射',
      ultIcon: '✨',
      ultDesc: '召唤 3 道贯穿全场的彩虹星穹激光，无视饼干护盾精准清场',
      ultLine: '「老师，请看好了——战术光束，全弹齐射！」',
      ultChargeNeeded: 78,
      quotes: {
        start: '老师早安~ 今天也要一起守护学园哦！',
        combo30: '哇！老师找的角度太精准啦✨！',
        combo100: '全屏都在闪闪发光！老师超神啦！',
        super: '联合奥义觉醒！快看我的新魔法！',
        hurt: '呜哇好痛！老师快拦住小史莱姆 >_<'
      }
    },
    {
      id: 'storm',
      name: '雷鸣·爱丽丝',
      school: '游戏开发部',
      icon: '⚡',
      portrait: 'assets/char_arisu.jpg',
      color: '#ffae19',
      haloColor: '#ffd43b',
      starterBalls: { normal: 4, lightning: 2 },
      starterDesc: '星光弹×4 + 电光猫球×2',
      ultName: 'EX · 光之剑雷霆风暴',
      ultIcon: '⚡',
      ultDesc: '挥动光之剑劈下多轮高频连锁落雷，横扫全场软萌怪',
      ultLine: '「邦邦咔邦！光之剑充能完毕，老师接招吧⚡！」',
      ultChargeNeeded: 78,
      quotes: {
        start: '邦邦咔邦！勇者爱丽丝申请出战！',
        combo30: '连击数狂飙！好像打出了隐藏成就！',
        combo100: '全屏闪电！这就是传说中的 SSR 连段！',
        super: '获得金色传说神器！邦邦咔邦✨！',
        hurt: '警报！HP 下降，勇者需要老师应援！'
      }
    },
    {
      id: 'phantom',
      name: '樱咲·桃奈',
      school: '甜点茶话会',
      icon: '🌸',
      portrait: 'assets/char_momona.jpg',
      color: '#ff6699',
      haloColor: '#ff8ec0',
      starterBalls: { normal: 5, split: 2 },
      starterDesc: '星光弹×5 + 樱花分身×2',
      ultName: 'EX · 樱吹雪镜像大军',
      ultIcon: '🌸',
      ultDesc: '空中弹珠原地复制翻倍！（瞄准时直接齐射 14 颗樱花幻影球）',
      ultLine: '「老师加油~ 一个不够，就变成一百个陪你打🌸！」',
      ultChargeNeeded: 84,
      quotes: {
        start: '老师~ 今天的下午茶弹珠作战开始咯！',
        combo30: '樱花飘满天空啦，好梦幻呀~',
        combo100: '好多好多小分身！老师世界第一厉害！',
        super: '梦幻奥义完成！送给老师的甜甜礼物✨！',
        hurt: '呜呜蝴蝶结歪掉啦……老师帮帮我！'
      }
    },
    {
      id: 'singularity',
      name: '黑羽·露露',
      school: '美食爆破部',
      icon: '🍓',
      portrait: 'assets/char_lulu.jpg',
      color: '#9b5cff',
      haloColor: '#c084ff',
      starterBalls: { normal: 3, bomb: 1, blackhole: 1 },
      starterDesc: '星光弹×3 + 草莓爆弹×1 + 星云黑洞×1',
      ultName: 'EX · 深渊甜点引力坍缩',
      ultIcon: '🍓',
      ultDesc: '引爆全屏草莓星云冲击波，并冻结本回合敌方下压 1 次',
      ultLine: '「哼、才不是为了老师才放大招的……统统吸进去吧🍓！」',
      ultChargeNeeded: 84,
      quotes: {
        start: '哼，既然老师拜托了，本小姐就勉强出战吧！',
        combo30: '切、这种程度对本小姐来说轻轻松松！',
        combo100: '不愧是本小姐和老师的完美默契！',
        super: '终极魔法觉醒！老师可别看呆了哦✨！',
        hurt: '可恶的布丁怪！敢撞本小姐，加倍奉还！'
      }
    }
  ];

  /* ------------------------------------------------------------------------
     BASE & SPECIAL MAGIC BALL DEFINITIONS
     ------------------------------------------------------------------------ */
  NR.BALL_TYPES = {
    normal: {
      id: 'normal',
      name: '星光魔导弹',
      icon: '⭐',
      color: '#25a8ff',
      glow: '#7cd4ff',
      dmgMult: 1.0,
      isSpecial: false,
      desc: '清透高速的基础星光弹，拾取棋盘上的 +1 星星泡泡可持续增加数量。'
    },
    laser: {
      id: 'laser',
      name: '极光彩虹射线',
      icon: '🌈',
      color: '#199cff',
      glow: '#62e0ff',
      dmgMult: 1.05,
      isSpecial: true,
      desc: '撞击萌怪时射出贯穿整行或整列的星穹彩虹激光（无视饼干盾），升级提升伤害与双轴概率。'
    },
    lightning: {
      id: 'lightning',
      name: '电光猫耳弹',
      icon: '⚡',
      color: '#ffae00',
      glow: '#ffe047',
      dmgMult: 1.05,
      isSpecial: true,
      desc: '命中时激发可爱闪亮电弧弹射周围 3~6 只史莱姆，密集布丁阵克星！'
    },
    bomb: {
      id: 'bomb',
      name: '草莓奶油爆弹',
      icon: '🍓',
      color: '#ff4f86',
      glow: '#ff96b8',
      dmgMult: 1.1,
      isSpecial: true,
      desc: '撞击炸出香甜的 3×3 草莓爱心冲击波，范围溅射伤害与超爽 Q 弹震感。'
    },
    split: {
      id: 'split',
      name: '樱花分身弹',
      icon: '🌸',
      color: '#ff69b4',
      glow: '#ffb3db',
      dmgMult: 0.95,
      isSpecial: true,
      desc: '首次命中裂变出 2 颗高速樱花子球继续连弹，升级增加单回合分裂次数！'
    },
    blackhole: {
      id: 'blackhole',
      name: '星云糖果黑洞',
      icon: '🌀',
      color: '#9152ff',
      glow: '#c79eff',
      dmgMult: 1.0,
      isSpecial: true,
      desc: '命中展开梦幻星云漩涡，持续吸扯周围萌怪并轻微牵引路过的魔导弹集火。'
    },
    frost: {
      id: 'frost',
      name: '冰晶雪花弹',
      icon: '❄️',
      color: '#1ec8e8',
      glow: '#94f2ff',
      dmgMult: 1.15,
      isSpecial: true,
      desc: '让萌怪冻得发抖挂上【脆化】（受击 +35%），且直接穿透击飞残血小怪不减速！'
    }
  };

  /* ------------------------------------------------------------------------
     4 GOLDEN DUAL-BALL FUSION SUPER-WEAPONS (联合奥义)
     ------------------------------------------------------------------------ */
  NR.SUPER_WEAPONS = {
    railgun: {
      id: 'railgun',
      name: '星穹光之剑·十字炮',
      icon: '🌟',
      color: '#ffb81c',
      glow: '#26b7ff',
      recipe: ['laser', 'lightning'],
      dmgMult: 1.55,
      isSuper: true,
      desc: '【极光 + 电光】命中瞬间放出十字全屏星穹圣光，并沿光束引爆高额连锁闪电！加入 2 颗金色奥义球。'
    },
    supernova: {
      id: 'supernova',
      name: '草莓星云超新星',
      icon: '🎀',
      color: '#ff5294',
      glow: '#ffd24c',
      recipe: ['bomb', 'blackhole'],
      dmgMult: 1.65,
      isSuper: true,
      desc: '【草莓爆弹 + 星云黑洞】生成梦幻甜蜜奇点持续旋涡攻击，随后炸出超大范围金色超新星礼花！加入 2 颗金色奥义球。'
    },
    prism: {
      id: 'prism',
      name: '樱雪幻境棱镜雨',
      icon: '💎',
      color: '#34d8ff',
      glow: '#ff7ec4',
      recipe: ['split', 'frost'],
      dmgMult: 1.45,
      isSuper: true,
      desc: '【樱花分身 + 冰晶雪花】分裂出 3 颗穿透樱雪水晶，附加 +50% 深度脆化横穿全场！加入 2 颗金色奥义球。'
    },
    thunder_swarm: {
      id: 'thunder_swarm',
      name: '喵喵雷暴花瓣阵',
      icon: '👑',
      color: '#ffbd1f',
      glow: '#ff6ba8',
      recipe: ['lightning', 'split'],
      dmgMult: 1.45,
      isSuper: true,
      desc: '【电光 + 樱花分身】分裂出的每颗小花瓣都自带高频电弧，钻进制空走廊瞬间电翻全场！加入 2 颗金色奥义球。'
    }
  };

  NR.getBallDef = function (id) {
    return NR.BALL_TYPES[id] || NR.SUPER_WEAPONS[id] || NR.BALL_TYPES.normal;
  };

  /* ------------------------------------------------------------------------
     12 ACADEMY TACTICAL RELICS (战术饰品/学园徽章)
     ------------------------------------------------------------------------ */
  NR.RELICS = {
    overload_coil: {
      id: 'overload_coil',
      name: '夏莱过载徽章',
      icon: '⚡',
      desc: '每累计 40 次连击，自动召唤 3 道学园卫星天雷轰击随机萌怪（8×基础伤害）。'
    },
    holo_sight: {
      id: 'holo_sight',
      name: '老师的全息眼镜',
      icon: '👓',
      desc: '瞄准虚线升级为【完整二次反弹预测】，且全队会心暴击率 +12%。'
    },
    kinetic_wall: {
      id: 'kinetic_wall',
      name: '弹力布丁护墙',
      icon: '🍮',
      desc: '弹珠每次撞击左右墙壁，本回合伤害提升 +22%（最高叠加至 +132%）。'
    },
    nano_vamp: {
      id: 'nano_vamp',
      name: '草莓急救便当',
      icon: '🍱',
      desc: '立即恢复 20 HP 且上限 +15；此后每次击败精英/Boss 或清屏回复 14 HP。'
    },
    crit_prism: {
      id: 'crit_prism',
      name: '幸运佩洛洛挂件',
      icon: '🐥',
      desc: '所有魔导弹与奥义会心率 +24%，会心暴击造成 2.0× 金色爆发伤害！'
    },
    exec_chip: {
      id: 'exec_chip',
      name: '满分红笔印章',
      icon: '💮',
      desc: '命中血量低于 20% 的非 Boss 萌怪时直接盖章秒杀，并额外送 2 点经验！'
    },
    turbo_core: {
      id: 'turbo_core',
      name: '能量碳酸汽水',
      icon: '🥤',
      desc: 'EX 必杀技充能速度 +60%，且每回合开局自动获得 +18% EX 能量。'
    },
    first_strike: {
      id: 'first_strike',
      name: '早安礼炮糖果',
      icon: '🎉',
      desc: '每回合第一颗命中萌怪的弹珠炸开大范围礼花震荡波（5×基础伤害）。'
    },
    ceiling_king: {
      id: 'ceiling_king',
      name: '晴空光环加冕',
      icon: '😇',
      desc: '弹珠只要弹到顶部制空天花板，本回合剩余时间伤害永久提升 +45%！'
    },
    ball_factory: {
      id: 'ball_factory',
      name: '自动扭蛋补给机',
      icon: '🎁',
      desc: '立即获得 +3 颗星光魔导弹，且此后每推进 3 波自动额外 +1 颗弹珠。'
    },
    combo_amp: {
      id: 'combo_amp',
      name: '应援荧光棒',
      icon: '✨',
      desc: '单回合内连击每满 25 次，全队伤害额外叠乘 +14%，越弹越燃！'
    },
    aegis_reflect: {
      id: 'aegis_reflect',
      name: '学生会结界盾',
      icon: '🛡️',
      desc: '萌怪触底造成的伤害降低 40%，且受伤时自动发射横扫全场的反击极光！'
    }
  };

  /* ------------------------------------------------------------------------
     3 TOTAL ASSAULT CUTE BOSSES (总力战萌王 Boss)
     ------------------------------------------------------------------------ */
  NR.BOSSES = {
    10: {
      id: 'prism_warden',
      name: '佩洛洛大鸡仔 · 盾装型',
      subtitle: '正面举着超大星星饼干盾，打墙绕顶缝敲脑袋破盾！',
      img: 'assets/boss_peroro.jpg',
      wCells: 2,
      hCells: 2,
      color: '#1ea7ff',
      accent: '#ffb81c',
      hasFrontShield: true,
      ability: 'shield_pulse'
    },
    20: {
      id: 'hive_matriarch',
      name: '草莓布丁女皇 · 波波',
      subtitle: '每回合召唤小布丁和生气河豚弹，引爆河豚弹反噬女皇！',
      img: 'assets/boss_pudding.jpg',
      wCells: 3,
      hCells: 2,
      color: '#ff5294',
      accent: '#ffbe2e',
      hasFrontShield: false,
      ability: 'summon_hive'
    },
    30: {
      id: 'neon_core_x',
      name: '星穹猫猫核心 · INSANE',
      subtitle: '总力战终极萌王！展开星月任意门并召唤天使奶妈，老师全力冲鸭！',
      img: 'assets/boss_neko.jpg',
      wCells: 3,
      hCells: 2,
      color: '#7c5cff',
      accent: '#ffbe2e',
      hasFrontShield: true,
      ability: 'core_overdrive'
    }
  };
})();
