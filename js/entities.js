/* ==========================================================================
   NEON RICOCHET: OVERDRIVE — Entities & Pooled Visual FX
   ========================================================================== */
(function () {
  const NR = (window.NR = window.NR || {});

  let nextEntityId = 1;

  NR.cellToPixel = function (col, row) {
    const B = NR.BOARD;
    return {
      x: B.WALL_PAD + col * B.CELL_W,
      y: B.TOP_PAD + row * B.CELL_H
    };
  };

  NR.cellCenter = function (col, row, wCells = 1, hCells = 1) {
    const B = NR.BOARD;
    return {
      x: B.WALL_PAD + (col + wCells * 0.5) * B.CELL_W,
      y: B.TOP_PAD + (row + hCells * 0.5) * B.CELL_H
    };
  };

  class Brick {
    constructor(opts) {
      const B = NR.BOARD;
      this.id = nextEntityId++;
      this.col = opts.col;
      this.row = opts.row;
      this.wCells = opts.wCells || 1;
      this.hCells = opts.hCells || 1;
      this.kind = opts.kind || 'normal'; // normal | triangle | shield | splitter | healer | barrel | boss
      this.orientation = opts.orientation || 'bl'; // for triangle: tl | tr | bl | br
      this.hp = Math.max(1, Math.round(opts.hp));
      this.maxHp = this.hp;
      this.bossMeta = opts.bossMeta || null;

      this.pad = this.kind === 'boss' ? 3 : 3.5;
      this.w = this.wCells * B.CELL_W - this.pad * 2;
      this.h = this.hCells * B.CELL_H - this.pad * 2;

      this.targetX = B.WALL_PAD + this.col * B.CELL_W + this.pad;
      this.targetY = B.TOP_PAD + this.row * B.CELL_H + this.pad;
      this.x = this.targetX;
      this.y = opts.spawnAbove ? this.targetY - B.CELL_H * 0.7 : this.targetY;

      this.fragileTurns = 0;
      this.fragileMult = 1.0;
      this.hitFlash = 0;
      this.hitScale = 1.0;
      this.dead = false;
      this.xpValue = opts.xpValue || (this.kind === 'boss' ? 120 : this.kind === 'normal' ? 10 : 18);
    }

    syncTargetPosition() {
      const B = NR.BOARD;
      this.targetX = B.WALL_PAD + this.col * B.CELL_W + this.pad;
      this.targetY = B.TOP_PAD + this.row * B.CELL_H + this.pad;
    }

    get cx() {
      return this.x + this.w * 0.5;
    }
    get cy() {
      return this.y + this.h * 0.5;
    }

    update(dt) {
      // Smooth slide down to targetY
      const dy = this.targetY - this.y;
      if (Math.abs(dy) > 0.35) {
        this.y += dy * Math.min(1, dt * 16);
      } else {
        this.y = this.targetY;
      }
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 5.5);
      if (this.hitScale > 1.0) {
        this.hitScale = Math.max(1.0, this.hitScale - dt * 2.8);
      }
    }
  }

  class Ball {
    constructor(opts) {
      const B = NR.BOARD;
      this.id = nextEntityId++;
      this.x = opts.x;
      this.y = opts.y;
      this.vx = opts.vx;
      this.vy = opts.vy;
      this.radius = opts.radius || (opts.isClone ? B.BALL_RADIUS * 0.84 : B.BALL_RADIUS);
      this.type = opts.type || 'normal';
      this.level = opts.level || 1;
      this.isClone = !!opts.isClone;
      this.isElectricClone = !!opts.isElectricClone;
      this.isPrismClone = !!opts.isPrismClone;
      this.dmgMult = opts.dmgMult || 1.0;

      this.wallBounces = 0;
      this.hitCeiling = false;
      this.splitsLeft = opts.splitsLeft || 0;
      this.portalCooldown = 0;
      this.flatBounceCount = 0;
      this.lastBrickHitId = -1;
      this.lastBrickHitCd = 0;

      this.returning = false;
      this.dead = false;
      this.trail = [];
    }

    pushTrail() {
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 7) this.trail.shift();
    }
  }

  class Pickup {
    constructor(col, row, kind) {
      this.id = nextEntityId++;
      this.col = col;
      this.row = row;
      this.kind = kind; // add_ball | heal | energy
      const c = NR.cellCenter(col, row);
      this.x = c.x;
      this.targetY = c.y;
      this.y = c.y - NR.BOARD.CELL_H * 0.6;
      this.radius = 12;
      this.collected = false;
      this.phase = Math.random() * Math.PI * 2;
    }

    syncTargetPosition() {
      const c = NR.cellCenter(this.col, this.row);
      this.x = c.x;
      this.targetY = c.y;
    }

    update(dt) {
      const dy = this.targetY - this.y;
      if (Math.abs(dy) > 0.35) this.y += dy * Math.min(1, dt * 16);
      else this.y = this.targetY;
      this.phase += dt * 4.2;
    }
  }

  class PortalPair {
    constructor(entryCol, entryRow, exitCol, exitRow, ttlTurns = 3) {
      this.id = nextEntityId++;
      this.entryCol = entryCol;
      this.entryRow = entryRow;
      this.exitCol = exitCol;
      this.exitRow = exitRow;
      const en = NR.cellCenter(entryCol, entryRow);
      const ex = NR.cellCenter(exitCol, exitRow);
      this.entryX = en.x;
      this.entryY = en.y;
      this.exitX = ex.x;
      this.exitY = ex.y;
      this.radius = 19;
      this.ttlTurns = ttlTurns;
      this.angle = 0;
    }

    update(dt) {
      this.angle += dt * 3.4;
    }
  }

  class FXManager {
    constructor() {
      this.particles = [];
      this.lasers = [];
      this.lightnings = [];
      this.rings = [];
      this.blackholes = [];
      this.texts = [];
    }

    clear() {
      this.particles.length = 0;
      this.lasers.length = 0;
      this.lightnings.length = 0;
      this.rings.length = 0;
      this.blackholes.length = 0;
      this.texts.length = 0;
    }

    spawnParticles(x, y, color, count = 8, speed = 170) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= 300) this.particles.shift();
        const a = Math.random() * Math.PI * 2;
        const sp = speed * (0.35 + Math.random() * 0.85);
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          size: 2 + Math.random() * 3.2,
          color,
          life: 0.25 + Math.random() * 0.3,
          maxLife: 0.55
        });
      }
    }

    spawnLaser(x1, y1, x2, y2, color, width = 8, life = 0.22) {
      if (this.lasers.length >= 45) this.lasers.shift();
      this.lasers.push({ x1, y1, x2, y2, color, width, life, maxLife: life });
    }

    spawnLightning(x1, y1, x2, y2, color = '#ffe64d', life = 0.18) {
      if (this.lightnings.length >= 50) this.lightnings.shift();
      const segs = 5;
      const pts = [{ x: x1, y: y1 }];
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        pts.push({
          x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 18,
          y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 18
        });
      }
      pts.push({ x: x2, y: y2 });
      this.lightnings.push({ pts, color, life, maxLife: life });
    }

    spawnRing(x, y, maxR, color, life = 0.32, lineWidth = 4) {
      if (this.rings.length >= 35) this.rings.shift();
      this.rings.push({ x, y, r: 8, maxR, color, life, maxLife: life, lineWidth });
    }

    spawnBlackhole(x, y, radius, damagePerTick, isSupernova = false) {
      if (this.blackholes.length >= 8) this.blackholes.shift();
      this.blackholes.push({
        x,
        y,
        radius,
        damagePerTick,
        isSupernova,
        life: isSupernova ? 0.55 : 0.85,
        maxLife: isSupernova ? 0.55 : 0.85,
        tickTimer: 0.16,
        angle: 0,
        exploded: false
      });
    }

    spawnText(x, y, text, color = '#ffffff', size = 14) {
      if (this.texts.length >= 60) this.texts.shift();
      this.texts.push({
        x: x + (Math.random() - 0.5) * 14,
        y,
        vy: -52,
        text,
        color,
        size,
        life: 0.62,
        maxLife: 0.62
      });
    }

    update(dt, onBlackholeTick, onSupernovaBoom) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.lasers.length - 1; i >= 0; i--) {
        this.lasers[i].life -= dt;
        if (this.lasers[i].life <= 0) this.lasers.splice(i, 1);
      }

      for (let i = this.lightnings.length - 1; i >= 0; i--) {
        this.lightnings[i].life -= dt;
        if (this.lightnings[i].life <= 0) this.lightnings.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        const prog = 1 - Math.max(0, r.life / r.maxLife);
        r.r = 8 + (r.maxR - 8) * (1 - Math.pow(1 - prog, 2));
        if (r.life <= 0) this.rings.splice(i, 1);
      }

      for (let i = this.blackholes.length - 1; i >= 0; i--) {
        const bh = this.blackholes[i];
        bh.life -= dt;
        bh.angle += dt * (bh.isSupernova ? 9 : 6);
        bh.tickTimer -= dt;
        if (bh.tickTimer <= 0 && bh.life > 0) {
          bh.tickTimer = 0.2;
          if (onBlackholeTick) onBlackholeTick(bh);
        }
        if (bh.life <= 0) {
          if (bh.isSupernova && !bh.exploded && onSupernovaBoom) {
            bh.exploded = true;
            onSupernovaBoom(bh);
          }
          this.blackholes.splice(i, 1);
        }
      }

      for (let i = this.texts.length - 1; i >= 0; i--) {
        const tx = this.texts[i];
        tx.y += tx.vy * dt;
        tx.vy *= 0.94;
        tx.life -= dt;
        if (tx.life <= 0) this.texts.splice(i, 1);
      }
    }
  }

  NR.Brick = Brick;
  NR.Ball = Ball;
  NR.Pickup = Pickup;
  NR.PortalPair = PortalPair;
  NR.FXManager = FXManager;
})();
