/* ==========================================================================
   NEON RICOCHET: OVERDRIVE — Cyberpunk Neon Canvas Renderer
   ========================================================================== */
(function () {
  const NR = (window.NR = window.NR || {});

  function formatHp(val) {
    if (val >= 1000000) return (val / 1000000).toFixed(1) + 'M';
    if (val >= 10000) return Math.round(val / 1000) + 'K';
    if (val >= 1000) return (val / 1000).toFixed(1) + 'K';
    return String(Math.max(1, Math.round(val)));
  }

  function hpToColor(hp, kind) {
    if (kind === 'barrel') return { fill: '#ff521b', glow: '#ff902b', bg: 'rgba(255, 70, 20, 0.24)' };
    if (kind === 'healer') return { fill: '#2eff86', glow: '#00d964', bg: 'rgba(46, 255, 134, 0.18)' };
    if (kind === 'splitter') return { fill: '#b8ff2b', glow: '#75e600', bg: 'rgba(184, 255, 43, 0.18)' };
    if (kind === 'shield') return { fill: '#3aa0ff', glow: '#00e5ff', bg: 'rgba(58, 160, 255, 0.2)' };
    if (kind === 'triangle') return { fill: '#ffd53d', glow: '#ffae00', bg: 'rgba(255, 213, 61, 0.18)' };

    // Standard HP tier neon ramp
    if (hp < 60) return { fill: '#00f0ff', glow: '#00aaff', bg: 'rgba(0, 240, 255, 0.16)' };
    if (hp < 180) return { fill: '#39ff7a', glow: '#00cc55', bg: 'rgba(57, 255, 122, 0.16)' };
    if (hp < 450) return { fill: '#ffd53d', glow: '#ff9900', bg: 'rgba(255, 213, 61, 0.17)' };
    if (hp < 1100) return { fill: '#ff7b29', glow: '#ff3c00', bg: 'rgba(255, 123, 41, 0.19)' };
    if (hp < 2600) return { fill: '#ff2a85', glow: '#ff0062', bg: 'rgba(255, 42, 133, 0.2)' };
    return { fill: '#c466ff', glow: '#9d2bff', bg: 'rgba(196, 102, 255, 0.22)' };
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.time = 0;
      this.resize();
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const B = NR.BOARD;
      this.canvas.width = B.WIDTH * dpr;
      this.canvas.height = B.HEIGHT * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    render(state, dt) {
      this.time += dt;
      const ctx = this.ctx;
      const B = NR.BOARD;

      ctx.save();

      // Screen shake
      if (state.shake > 0.2) {
        const sx = (Math.random() - 0.5) * state.shake * 2;
        const sy = (Math.random() - 0.5) * state.shake * 2;
        ctx.translate(sx, sy);
      }

      // 1. Background & Cyber Arena Walls
      this.drawArena(ctx, state);

      // 2. Active Blackhole Gravity Fields (under bricks/balls)
      this.drawBlackholes(ctx, state.fx.blackholes);

      // 3. Wormhole Portals
      this.drawPortals(ctx, state.portals);

      // 4. Pickups
      this.drawPickups(ctx, state.pickups);

      // 5. Bricks & Bosses
      for (let i = 0; i < state.bricks.length; i++) {
        const b = state.bricks[i];
        if (!b.dead) this.drawBrick(ctx, b);
      }

      // 6. Lasers, Lightning & Shockwave Rings
      this.drawLasers(ctx, state.fx.lasers);
      this.drawLightnings(ctx, state.fx.lightnings);
      this.drawRings(ctx, state.fx.rings);

      // 7. Aiming Trajectory Preview (only while aiming)
      if (state.phase === 'aiming' && state.aim.active) {
        this.drawAimGuide(ctx, state);
      }

      // 8. Launcher Turret & Next-Turn Landing Marker
      this.drawLauncher(ctx, state);

      // 9. Flying Balls + Comet Trails
      for (let i = 0; i < state.balls.length; i++) {
        const ball = state.balls[i];
        if (!ball.dead) this.drawBall(ctx, ball);
      }

      // 10. Particles & Floating Damage Numbers
      this.drawParticles(ctx, state.fx.particles);
      this.drawTexts(ctx, state.fx.texts);

      // 11. Active Boss Top HP Bar
      const activeBoss = state.bricks.find((b) => !b.dead && b.kind === 'boss');
      if (activeBoss) {
        this.drawBossHudBar(ctx, activeBoss);
      }

      // 12. Red damage flash vignette
      if (state.damageFlash > 0) {
        ctx.fillStyle = `rgba(255, 25, 70, ${state.damageFlash * 0.35})`;
        ctx.fillRect(0, 0, B.WIDTH, B.HEIGHT);
      }

      // Freeze-descent cyan frost overlay if Singularity Ultimate froze next push
      if (state.freezeNextDescent) {
        ctx.strokeStyle = 'rgba(130, 240, 255, 0.7)';
        ctx.lineWidth = 3;
        ctx.strokeRect(B.WALL_PAD + 2, B.TOP_PAD + 2, B.WIDTH - B.WALL_PAD * 2 - 4, B.DANGER_Y - B.TOP_PAD - 4);
        ctx.fillStyle = '#7cf7ff';
        ctx.font = 'bold 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('❄ 引力冻结生效：本回合方块不下压 ❄', B.WIDTH / 2, B.DANGER_Y - 8);
      }

      ctx.restore();
    }

    drawArena(ctx, state) {
      const B = NR.BOARD;

      // Deep cyber space fill
      const grad = ctx.createLinearGradient(0, 0, 0, B.HEIGHT);
      grad.addColorStop(0, '#091026');
      grad.addColorStop(0.55, '#060a18');
      grad.addColorStop(1, '#080c1d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, B.WIDTH, B.HEIGHT);

      // Faint grid cells
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let c = 0; c <= B.COLS; c++) {
        const x = B.WALL_PAD + c * B.CELL_W;
        ctx.beginPath();
        ctx.moveTo(x, B.TOP_PAD);
        ctx.lineTo(x, B.DANGER_Y);
        ctx.stroke();
      }
      for (let r = 0; r <= B.ROWS; r++) {
        const y = B.TOP_PAD + r * B.CELL_H;
        ctx.beginPath();
        ctx.moveTo(B.WALL_PAD, y);
        ctx.lineTo(B.WIDTH - B.WALL_PAD, y);
        ctx.stroke();
      }

      // Row 0 Ceiling Bounce Corridor highlight
      ctx.fillStyle = 'rgba(0, 240, 255, 0.035)';
      ctx.fillRect(B.WALL_PAD, B.TOP_PAD, B.WIDTH - B.WALL_PAD * 2, B.CELL_H);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.22)';
      ctx.font = '700 9.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▲ CEILING BOUNCE CORRIDOR · 顶缝连弹走廊 ▲', B.WIDTH / 2, B.TOP_PAD + 15);

      // Neon Playfield Side & Top Borders
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(B.WALL_PAD, B.LAUNCH_Y + 12);
      ctx.lineTo(B.WALL_PAD, B.TOP_PAD);
      ctx.lineTo(B.WIDTH - B.WALL_PAD, B.TOP_PAD);
      ctx.lineTo(B.WIDTH - B.WALL_PAD, B.LAUNCH_Y + 12);
      ctx.stroke();
      ctx.restore();

      // Danger Floor Laser Line (Row 9 bottom)
      const dangerPulse = 0.45 + 0.35 * Math.sin(this.time * 5);
      const hasDangerBrick = state.bricks.some((b) => !b.dead && b.row + b.hCells >= B.ROWS);
      ctx.save();
      ctx.strokeStyle = hasDangerBrick
        ? `rgba(255, 42, 100, ${0.7 + dangerPulse * 0.3})`
        : 'rgba(255, 42, 100, 0.35)';
      ctx.lineWidth = hasDangerBrick ? 2.5 : 1.5;
      ctx.setLineDash([8, 6]);
      if (hasDangerBrick) {
        ctx.shadowColor = '#ff2a6d';
        ctx.shadowBlur = 12;
      }
      ctx.beginPath();
      ctx.moveTo(B.WALL_PAD + 2, B.DANGER_Y);
      ctx.lineTo(B.WIDTH - B.WALL_PAD - 2, B.DANGER_Y);
      ctx.stroke();
      ctx.restore();

      // Floor launch baseline
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(B.WALL_PAD, B.LAUNCH_Y);
      ctx.lineTo(B.WIDTH - B.WALL_PAD, B.LAUNCH_Y);
      ctx.stroke();
    }

    drawBrick(ctx, b) {
      ctx.save();

      const cx = b.cx;
      const cy = b.cy;
      if (b.hitScale > 1.001) {
        ctx.translate(cx, cy);
        ctx.scale(b.hitScale, b.hitScale);
        ctx.translate(-cx, -cy);
      }

      const dangerRow = b.row + b.hCells >= NR.BOARD.ROWS;

      if (b.kind === 'boss') {
        this.drawBossBrick(ctx, b);
        ctx.restore();
        return;
      }

      const pal = hpToColor(b.hp, b.kind);
      const borderCol = b.hitFlash > 0.1 ? '#ffffff' : dangerRow ? '#ff3355' : pal.fill;

      if (b.kind === 'triangle') {
        const verts = NR.Physics.getTriangleVertices(b);
        ctx.beginPath();
        ctx.moveTo(verts[0].x, verts[0].y);
        ctx.lineTo(verts[1].x, verts[1].y);
        ctx.lineTo(verts[2].x, verts[2].y);
        ctx.closePath();

        ctx.fillStyle = b.hitFlash > 0.1 ? 'rgba(255,255,255,0.45)' : pal.bg;
        ctx.fill();

        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 2;
        ctx.shadowColor = pal.glow;
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Triangle centroid HP label
        const tx = (verts[0].x + verts[1].x + verts[2].x) / 3;
        const ty = (verts[0].y + verts[1].y + verts[2].y) / 3;
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 13px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(formatHp(b.hp), tx, ty + 1);
        ctx.restore();
        return;
      }

      // Rounded Rectangle Bricks (normal / shield / splitter / healer / barrel)
      drawRoundRect(ctx, b.x, b.y, b.w, b.h, 8);
      ctx.fillStyle = b.hitFlash > 0.1 ? 'rgba(255,255,255,0.42)' : pal.bg;
      ctx.fill();

      ctx.strokeStyle = borderCol;
      ctx.lineWidth = b.kind === 'normal' ? 1.8 : 2.3;
      ctx.shadowColor = dangerRow ? '#ff2a55' : pal.glow;
      ctx.shadowBlur = b.hitFlash > 0.1 ? 14 : 7;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Top inner bevel highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(b.x + 6, b.y + 3, b.w - 12, 3);

      // Kind-specific visual signifiers
      if (b.kind === 'barrel') {
        // Hazard glow ring
        const pulse = 0.55 + 0.45 * Math.sin(this.time * 8);
        ctx.strokeStyle = `rgba(255, 213, 61, ${pulse})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('💥', cx, b.y + 12);
      } else if (b.kind === 'healer') {
        // Emerald cross badge
        ctx.fillStyle = 'rgba(57, 255, 122, 0.25)';
        ctx.fillRect(cx - 2.5, b.y + 5, 5, 11);
        ctx.fillRect(cx - 5.5, b.y + 8, 11, 5);
      } else if (b.kind === 'splitter') {
        // Twin nuclei dots
        ctx.fillStyle = '#d4ff66';
        ctx.beginPath();
        ctx.arc(cx - 8, b.y + 10, 3.2, 0, Math.PI * 2);
        ctx.arc(cx + 8, b.y + 10, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'shield') {
        // Thick glowing neon visor on BOTTOM edge indicating frontal shield!
        ctx.save();
        ctx.strokeStyle = '#aef6ff';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(b.x + 6, b.y + b.h - 1);
        ctx.lineTo(b.x + b.w - 6, b.y + b.h - 1);
        ctx.stroke();
        ctx.restore();
      }

      // Fragile Frost Debuff Indicator
      if (b.fragileTurns > 0) {
        ctx.strokeStyle = '#7cf7ff';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        drawRoundRect(ctx, b.x - 1.5, b.y - 1.5, b.w + 3, b.h + 3, 9);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // HP Number
      ctx.fillStyle = '#ffffff';
      ctx.font = b.hp >= 1000 ? '800 13.5px "Segoe UI", sans-serif' : '800 15px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const labelY = b.kind === 'normal' ? cy + 1 : cy + 5;
      ctx.fillText(formatHp(b.hp), cx, labelY);

      ctx.restore();
    }

    drawBossBrick(ctx, b) {
      const meta = b.bossMeta || { color: '#ff2a85', accent: '#ffd53d', name: 'BOSS', hasFrontShield: false };
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 5);

      drawRoundRect(ctx, b.x, b.y, b.w, b.h, 12);
      const grad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      grad.addColorStop(0, 'rgba(30, 14, 52, 0.94)');
      grad.addColorStop(1, 'rgba(55, 12, 42, 0.94)');
      ctx.fillStyle = b.hitFlash > 0.1 ? 'rgba(255,255,255,0.45)' : grad;
      ctx.fill();

      ctx.strokeStyle = b.hitFlash > 0.1 ? '#ffffff' : meta.color;
      ctx.lineWidth = 3;
      ctx.shadowColor = meta.color;
      ctx.shadowBlur = 16 * pulse;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner tech core ring
      ctx.strokeStyle = meta.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(b.cx, b.cy, Math.min(b.w, b.h) * 0.28, this.time * 2, this.time * 2 + Math.PI * 1.45);
      ctx.stroke();

      // Front shield barrier if boss has frontal shield
      if (meta.hasFrontShield) {
        ctx.save();
        ctx.strokeStyle = '#aef6ff';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(b.x + 12, b.y + b.h - 1);
        ctx.lineTo(b.x + b.w - 12, b.y + b.h - 1);
        ctx.stroke();
        ctx.restore();
      }

      // Boss Name & HP
      ctx.fillStyle = meta.accent;
      ctx.font = '800 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`☠ ${meta.name}`, b.cx, b.y + 19);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 22px "Segoe UI", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatHp(b.hp), b.cx, b.cy + 5);

      // Mini HP bar inside boss
      const barW = b.w - 28;
      const pct = Math.max(0, b.hp / b.maxHp);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(b.x + 14, b.y + b.h - 16, barW, 5);
      ctx.fillStyle = meta.color;
      ctx.fillRect(b.x + 14, b.y + b.h - 16, barW * pct, 5);
    }

    drawBossHudBar(ctx, boss) {
      const B = NR.BOARD;
      const meta = boss.bossMeta || { name: 'BOSS', color: '#ff2a85' };
      const barW = B.WIDTH - 64;
      const bx = 32;
      const by = 22;
      const pct = Math.max(0, boss.hp / boss.maxHp);

      ctx.save();
      drawRoundRect(ctx, bx - 6, by - 4, barW + 12, 26, 8);
      ctx.fillStyle = 'rgba(10, 12, 28, 0.86)';
      ctx.fill();
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#ffd53d';
      ctx.font = '800 10.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`BOSS · ${meta.name}`, bx + 2, by + 6);

      ctx.fillStyle = '#fff';
      ctx.textAlign = 'right';
      ctx.fillText(`${formatHp(boss.hp)} / ${formatHp(boss.maxHp)}`, bx + barW - 2, by + 6);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(bx + 2, by + 12, barW - 4, 6);
      ctx.fillStyle = meta.color;
      ctx.shadowColor = meta.color;
      ctx.shadowBlur = 8;
      ctx.fillRect(bx + 2, by + 12, (barW - 4) * pct, 6);
      ctx.restore();
    }

    drawPortals(ctx, portals) {
      for (const p of portals) {
        // Subtle dashed energy tether linking entry -> ceiling exit
        ctx.save();
        ctx.strokeStyle = 'rgba(182, 102, 255, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(p.entryX, p.entryY);
        ctx.lineTo(p.exitX, p.exitY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Entry Portal (Cyan-Blue)
        this._drawPortalVortex(ctx, p.entryX, p.entryY, p.radius, p.angle, '#00f0ff', 'IN');
        // Ceiling Exit Portal (Magenta-Gold)
        this._drawPortalVortex(ctx, p.exitX, p.exitY, p.radius, -p.angle * 1.2, '#ff2a85', 'OUT');
        ctx.restore();
      }
    }

    _drawPortalVortex(ctx, x, y, r, angle, color, label) {
      ctx.save();
      ctx.translate(x, y);
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;

      ctx.fillStyle = 'rgba(8, 12, 28, 0.78)';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, angle, angle + Math.PI * 1.4);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, -angle * 1.4, -angle * 1.4 + Math.PI * 1.1);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 9px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0.5);
      ctx.restore();
    }

    drawPickups(ctx, pickups) {
      for (const p of pickups) {
        if (p.collected) continue;
        const bob = Math.sin(p.phase) * 3;
        const py = p.y + bob;

        let color = '#00f0ff';
        let label = '+1';
        if (p.kind === 'heal') {
          color = '#39ff7a';
          label = '♥';
        } else if (p.kind === 'energy') {
          color = '#ffd53d';
          label = '⚡';
        }

        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(p.x, py, p.radius + Math.sin(p.phase * 1.5) * 1.8, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(10, 18, 38, 0.85)';
        ctx.beginPath();
        ctx.arc(p.x, py, p.radius - 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = color;
        ctx.font = '900 11.5px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, p.x, py + 0.5);
        ctx.restore();
      }
    }

    drawBlackholes(ctx, blackholes) {
      for (const bh of blackholes) {
        const alpha = Math.min(1, bh.life / bh.maxLife + 0.2);
        const col = bh.isSupernova ? '#ffd53d' : '#b666ff';
        const inner = bh.isSupernova ? '#ff2a85' : '#6c1dff';
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(bh.x, bh.y);

        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, bh.radius);
        grad.addColorStop(0, 'rgba(8, 2, 20, 0.95)');
        grad.addColorStop(0.35, bh.isSupernova ? 'rgba(255, 60, 120, 0.35)' : 'rgba(140, 40, 255, 0.32)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, bh.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = col;
        ctx.lineWidth = bh.isSupernova ? 3 : 2;
        ctx.beginPath();
        ctx.arc(0, 0, bh.radius * 0.48, bh.angle, bh.angle + Math.PI * 1.35);
        ctx.stroke();

        ctx.strokeStyle = inner;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, bh.radius * 0.28, -bh.angle * 1.5, -bh.angle * 1.5 + Math.PI * 1.2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawAimGuide(ctx, state) {
      if (state.aim.canceled) {
        ctx.save();
        ctx.fillStyle = '#ff3355';
        ctx.font = '800 13px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('松手取消瞄准', state.launchX, NR.BOARD.LAUNCH_Y - 26);
        ctx.restore();
        return;
      }

      const maxBounces = state.inventory.relics.holo_sight ? 2 : 1;
      const path = NR.Physics.computeAimPath(
        state.launchX,
        NR.BOARD.LAUNCH_Y,
        state.aim.angle,
        state.bricks,
        maxBounces
      );

      if (path.points.length < 2) return;

      ctx.save();
      ctx.strokeStyle = state.inventory.relics.holo_sight
        ? 'rgba(255, 213, 61, 0.85)'
        : 'rgba(0, 240, 255, 0.78)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -this.time * 42;
      ctx.shadowColor = state.inventory.relics.holo_sight ? '#ffd53d' : '#00f0ff';
      ctx.shadowBlur = 10;

      ctx.beginPath();
      ctx.moveTo(path.points[0].x, path.points[0].y);
      for (let i = 1; i < path.points.length; i++) {
        ctx.lineTo(path.points[i].x, path.points[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Bounce reflection target rings
      for (const pt of path.bounces) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      ctx.restore();
    }

    drawLauncher(ctx, state) {
      const B = NR.BOARD;
      const lx = state.launchX;
      const ly = B.LAUNCH_Y;
      const launcherDef = NR.LAUNCHERS.find((l) => l.id === state.launcherId) || NR.LAUNCHERS[0];

      // If shooting and first ball already landed, draw glowing next-launch marker
      if (state.phase === 'shooting' && state.firstLanded) {
        ctx.save();
        ctx.strokeStyle = 'rgba(57, 255, 122, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(state.nextLaunchX, ly, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#39ff7a';
        ctx.font = '700 9px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('NEXT', state.nextLaunchX, ly + 22);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(lx, ly);

      // Rotating turret barrel
      const aimAngle = state.phase === 'aiming' ? state.aim.angle : state.lastShotAngle;
      ctx.save();
      ctx.rotate(aimAngle);
      ctx.fillStyle = launcherDef.color;
      ctx.shadowColor = launcherDef.color;
      ctx.shadowBlur = 12;
      drawRoundRect(ctx, 2, -4.5, 18, 9, 3);
      ctx.fill();
      ctx.restore();

      // Core orb base
      ctx.fillStyle = '#0c1632';
      ctx.strokeStyle = launcherDef.color;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = launcherDef.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner bright dot
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Remaining ball counter below turret
      const remain = state.phase === 'shooting' ? state.volleyQueue.length : state.getTotalBallCount();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#d8f4ff';
      ctx.font = '800 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`×${remain}`, 0, 24);

      ctx.restore();
    }

    drawBall(ctx, ball) {
      const def = NR.getBallDef(ball.type);
      const col = ball.isElectricClone ? '#fff066' : ball.isPrismClone ? '#66fff5' : def.color;
      const glow = def.glow || col;

      // Smooth tapering comet trail
      if (ball.trail.length > 1) {
        ctx.save();
        for (let i = 0; i < ball.trail.length; i++) {
          const t = (i + 1) / (ball.trail.length + 1);
          const pt = ball.trail[i];
          ctx.globalAlpha = t * 0.42;
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ball.radius * t * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.shadowColor = glow;
      ctx.shadowBlur = def.isSuper ? 18 : 10;

      // Golden pulsing diamond halo for Super-Weapon balls
      if (def.isSuper) {
        const pulseR = ball.radius + 3.5 + Math.sin(this.time * 12) * 1.2;
        ctx.strokeStyle = '#ffd53d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ball.x, ball.y - pulseR);
        ctx.lineTo(ball.x + pulseR, ball.y);
        ctx.lineTo(ball.x, ball.y + pulseR);
        ctx.lineTo(ball.x - pulseR, ball.y);
        ctx.closePath();
        ctx.stroke();
      }

      if (ball.type === 'frost' || ball.isPrismClone) {
        // Crisp ice-crystal diamond shape
        const dr = ball.radius * 1.22;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(ball.x, ball.y - dr);
        ctx.lineTo(ball.x + dr, ball.y);
        ctx.lineTo(ball.x, ball.y + dr);
        ctx.lineTo(ball.x - dr, ball.y);
        ctx.closePath();
        ctx.fill();
      } else if (ball.type === 'blackhole') {
        // Dark void center with glowing violet event horizon
        ctx.fillStyle = '#0d0420';
        ctx.strokeStyle = '#d48cff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius * 1.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, def.isSuper ? ball.radius * 1.12 : ball.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp specular white center
      if (ball.type !== 'blackhole') {
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ball.x - 1.5, ball.y - 1.5, ball.radius * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawLasers(ctx, lasers) {
      for (const l of lasers) {
        const a = Math.max(0, l.life / l.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.lineCap = 'round';

        ctx.strokeStyle = l.color;
        ctx.lineWidth = l.width * (0.6 + a * 0.6);
        ctx.shadowColor = l.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(2, l.width * 0.36 * a);
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawLightnings(ctx, arcs) {
      for (const arc of arcs) {
        const a = Math.max(0, arc.life / arc.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = 2.6;
        ctx.shadowColor = arc.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(arc.pts[0].x, arc.pts[0].y);
        for (let i = 1; i < arc.pts.length; i++) {
          ctx.lineTo(arc.pts[i].x, arc.pts[i].y);
        }
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.shadowBlur = 0;
        ctx.stroke();
        ctx.restore();
      }
    }

    drawRings(ctx, rings) {
      for (const r of rings) {
        const a = Math.max(0, r.life / r.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineWidth * a;
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawParticles(ctx, particles) {
      ctx.save();
      for (const p of particles) {
        const a = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      }
      ctx.restore();
    }

    drawTexts(ctx, texts) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const tx of texts) {
        const a = Math.max(0, tx.life / tx.maxLife);
        ctx.globalAlpha = a;
        ctx.font = `900 ${tx.size}px "Segoe UI", sans-serif`;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.fillText(tx.text, tx.x + 1, tx.y + 1);
        ctx.fillStyle = tx.color;
        ctx.fillText(tx.text, tx.x, tx.y);
      }
      ctx.restore();
    }
  }

  NR.Renderer = Renderer;
  NR.formatHp = formatHp;
})();
