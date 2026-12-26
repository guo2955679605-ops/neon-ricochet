/* ==========================================================================
   BLUE RICOCHET: SCHALE BOUNCE! — Blue Archive Sunlit Sky Canvas Renderer
   Expressive Q-Bounce Anime Slimes (>_<), Custom Boss Portraits,
   Halo Student Avatar Turret, Drifting Sakura Petals & Rainbow Magic FX!
   ========================================================================== */
(function () {
  const NR = (window.NR = window.NR || {});

  function formatHp(val) {
    if (val >= 1000000) return (val / 1000000).toFixed(1) + 'M';
    if (val >= 10000) return Math.round(val / 1000) + 'K';
    if (val >= 1000) return (val / 1000).toFixed(1) + 'K';
    return String(Math.max(1, Math.round(val)));
  }

  // Soft pastel candy jelly palette with crisp dark-navy anime outlines
  function slimePalette(hp, kind) {
    if (kind === 'barrel') return { body: '#ff708d', hi: '#ffc2d1', stroke: '#7a1c38', blush: '#ff2b5e' };
    if (kind === 'healer') return { body: '#7ff0b3', hi: '#d6ffea', stroke: '#155e43', blush: '#ff7aa8' };
    if (kind === 'splitter') return { body: '#c4f067', hi: '#eeffbd', stroke: '#3d5e14', blush: '#ff82a9' };
    if (kind === 'shield') return { body: '#6dc4ff', hi: '#d4f0ff', stroke: '#184478', blush: '#ff8ab5' };
    if (kind === 'triangle') return { body: '#ffe169', hi: '#fff6c2', stroke: '#6e4c0c', blush: '#ff82a9' };

    if (hp < 60) return { body: '#7ee3ff', hi: '#d9f8ff', stroke: '#1c4d7a', blush: '#ff8ab5' };
    if (hp < 180) return { body: '#7eedb4', hi: '#d8ffeb', stroke: '#1b5c44', blush: '#ff82a9' };
    if (hp < 450) return { body: '#ffe06b', hi: '#fff5c2', stroke: '#6b4d0e', blush: '#ff7b9c' };
    if (hp < 1100) return { body: '#ffae73', hi: '#ffe3cc', stroke: '#733412', blush: '#ff5c8a' };
    if (hp < 2600) return { body: '#ff85b3', hi: '#ffd6e7', stroke: '#751c44', blush: '#ff427b' };
    return { body: '#c599ff', hi: '#eee0ff', stroke: '#452075', blush: '#ff7eb3' };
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

  function drawFourPointStar(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.time = 0;
      this.images = {};
      this.petals = [];
      this.initAmbientPetals();
      this.preloadAssets();
      this.resize();
    }

    initAmbientPetals() {
      const B = NR.BOARD;
      for (let i = 0; i < 16; i++) {
        this.petals.push({
          x: Math.random() * B.WIDTH,
          y: Math.random() * B.HEIGHT,
          size: 3.5 + Math.random() * 4,
          vx: -10 - Math.random() * 14,
          vy: 14 + Math.random() * 18,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 2.2,
          isStar: i % 3 === 0
        });
      }
    }

    preloadAssets() {
      const urls = new Set();
      for (const lc of NR.LAUNCHERS) if (lc.portrait) urls.add(lc.portrait);
      for (const bk of Object.keys(NR.BOSSES)) if (NR.BOSSES[bk].img) urls.add(NR.BOSSES[bk].img);
      for (const url of urls) {
        const img = new Image();
        img.src = url;
        this.images[url] = img;
      }
    }

    getLoadedImage(url) {
      if (!url) return null;
      const img = this.images[url];
      if (img && img.complete && img.naturalWidth > 0) return img;
      return null;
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

      // Drift ambient sakura petals & sky sparkles
      for (const p of this.petals) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        if (p.y > B.HEIGHT + 12) { p.y = -10; p.x = Math.random() * B.WIDTH; }
        if (p.x < -12) p.x = B.WIDTH + 10;
      }

      ctx.save();

      if (state.shake > 0.2) {
        const sx = (Math.random() - 0.5) * state.shake * 1.8;
        const sy = (Math.random() - 0.5) * state.shake * 1.8;
        ctx.translate(sx, sy);
      }

      // 1. Bright Sunlit Blue Archive Sky Arena + Sakura Petals
      this.drawArena(ctx, state);

      // 2. Active Pastel Galaxy Blackholes
      this.drawBlackholes(ctx, state.fx.blackholes);

      // 3. Starry Halo Portals
      this.drawPortals(ctx, state.portals);

      // 4. Cute Star/Heart Pickups
      this.drawPickups(ctx, state.pickups);

      // 5. Adorable Q-Bounce Slime Enemies & Bosses
      for (let i = 0; i < state.bricks.length; i++) {
        const b = state.bricks[i];
        if (!b.dead) this.drawBrick(ctx, b);
      }

      // 6. Rainbow Lasers, Sparkly Lightning & Shockwaves
      this.drawLasers(ctx, state.fx.lasers);
      this.drawLightnings(ctx, state.fx.lightnings);
      this.drawRings(ctx, state.fx.rings);

      // 7. Sparkling Aiming Trajectory Preview
      if (state.phase === 'aiming' && state.aim.active) {
        this.drawAimGuide(ctx, state);
      }

      // 8. Student Portrait Avatar Launcher + Floating Halo
      this.drawLauncher(ctx, state);

      // 9. Magic Balls + Twinkle Comet Trails
      for (let i = 0; i < state.balls.length; i++) {
        const ball = state.balls[i];
        if (!ball.dead) this.drawBall(ctx, ball);
      }

      // 10. Candy Particles & Outlined Floating Numbers
      this.drawParticles(ctx, state.fx.particles);
      this.drawTexts(ctx, state.fx.texts);

      // 11. Total Assault Top Boss Bar
      const activeBoss = state.bricks.find((b) => !b.dead && b.kind === 'boss');
      if (activeBoss) {
        this.drawBossHudBar(ctx, activeBoss);
      }

      // 12. Soft rose flash on barrier hit
      if (state.damageFlash > 0) {
        ctx.fillStyle = `rgba(255, 76, 136, ${state.damageFlash * 0.28})`;
        ctx.fillRect(0, 0, B.WIDTH, B.HEIGHT);
      }

      // Freeze-descent frost border
      if (state.freezeNextDescent) {
        ctx.strokeStyle = 'rgba(28, 198, 238, 0.85)';
        ctx.lineWidth = 4;
        ctx.strokeRect(B.WALL_PAD + 2, B.TOP_PAD + 2, B.WIDTH - B.WALL_PAD * 2 - 4, B.DANGER_Y - B.TOP_PAD - 4);
        ctx.fillStyle = '#0e78b8';
        ctx.font = '900 11.5px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('❄ 甜蜜引力冻结中：本回合萌怪不下压 ❄', B.WIDTH / 2, B.DANGER_Y - 8);
      }

      ctx.restore();
    }

    drawArena(ctx, state) {
      const B = NR.BOARD;

      // Sunlit Pastel Sky-Blue Academy Gradient
      const grad = ctx.createLinearGradient(0, 0, 0, B.HEIGHT);
      grad.addColorStop(0, '#cdecff');
      grad.addColorStop(0.42, '#eaf7ff');
      grad.addColorStop(0.82, '#f8fcff');
      grad.addColorStop(1, '#fff3f9');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, B.WIDTH, B.HEIGHT);

      // Decorative faint giant Halo watermark in sky center (pure Blue Archive aesthetic!)
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(B.WIDTH / 2, 240, 128, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(B.WIDTH / 2, 240, 108, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Crisp light tactical grid
      ctx.strokeStyle = 'rgba(26, 148, 240, 0.09)';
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

      // Drifting sakura petals & sky sparkles
      for (const p of this.petals) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.isStar) {
          drawFourPointStar(ctx, 0, 0, p.size * 1.15, 'rgba(255, 255, 255, 0.92)');
        } else {
          ctx.fillStyle = 'rgba(255, 160, 200, 0.45)';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Row 0 Sky Bounce Corridor cloud-tint strip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.fillRect(B.WALL_PAD, B.TOP_PAD, B.WIDTH - B.WALL_PAD * 2, B.CELL_H);
      ctx.fillStyle = 'rgba(18, 130, 224, 0.55)';
      ctx.font = '800 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▲ 制空连弹走廊 · SKY BOUNCE CORRIDOR ▲', B.WIDTH / 2, B.TOP_PAD + 15);

      // Clean white & sky-blue academy playfield frame
      ctx.strokeStyle = '#6ec2ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(B.WALL_PAD, B.LAUNCH_Y + 12);
      ctx.lineTo(B.WALL_PAD, B.TOP_PAD);
      ctx.lineTo(B.WIDTH - B.WALL_PAD, B.TOP_PAD);
      ctx.lineTo(B.WIDTH - B.WALL_PAD, B.LAUNCH_Y + 12);
      ctx.stroke();

      // Danger Floor Caution Ribbon (Row 9 bottom)
      const hasDangerBrick = state.bricks.some((b) => !b.dead && b.row + b.hCells >= B.ROWS);
      ctx.save();
      ctx.strokeStyle = hasDangerBrick ? '#ff3377' : 'rgba(255, 92, 147, 0.55)';
      ctx.lineWidth = hasDangerBrick ? 3 : 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(B.WALL_PAD + 2, B.DANGER_Y);
      ctx.lineTo(B.WIDTH - B.WALL_PAD - 2, B.DANGER_Y);
      ctx.stroke();
      ctx.restore();

      // Launch floor line
      ctx.strokeStyle = 'rgba(26, 148, 240, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(B.WALL_PAD, B.LAUNCH_Y);
      ctx.lineTo(B.WIDTH - B.WALL_PAD, B.LAUNCH_Y);
      ctx.stroke();
    }

    /* Draw expressive anime kawaii face on slimes! */
    drawCuteFace(ctx, cx, cy, b, pal, scale = 1.0) {
      const isHit = b.hitFlash > 0.08;
      const isDanger = b.row + b.hCells >= NR.BOARD.ROWS;
      const isBarrel = b.kind === 'barrel';
      const blinkCycle = (this.time + b.id * 0.73) % 3.8;
      const isBlinking = !isHit && !isDanger && !isBarrel && blinkCycle > 3.65;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // Rosy oval blush cheeks
      ctx.fillStyle = pal.blush;
      ctx.globalAlpha = isHit ? 0.8 : 0.55;
      ctx.beginPath();
      ctx.ellipse(-11, 3, 4.2, 2.5, 0, 0, Math.PI * 2);
      ctx.ellipse(11, 3, 4.2, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.strokeStyle = pal.stroke;
      ctx.fillStyle = pal.stroke;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (isHit) {
        // Hilarious dizzy "> <" anime hit reaction face!
        ctx.lineWidth = 2.1;
        // Left >
        ctx.beginPath();
        ctx.moveTo(-11, -5);
        ctx.lineTo(-6, -2);
        ctx.lineTo(-11, 1);
        // Right <
        ctx.moveTo(11, -5);
        ctx.lineTo(6, -2);
        ctx.lineTo(11, 1);
        ctx.stroke();

        // Cute wavy ouch mouth
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(0, 4.5, 2.6, Math.PI, 0);
        ctx.stroke();
      } else if (isBarrel) {
        // Puffed angry cute puffer-bomb face >皿<
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-11, -6);
        ctx.lineTo(-5, -3);
        ctx.moveTo(11, -6);
        ctx.lineTo(5, -3);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(-7.5, -1, 2.5, 0, Math.PI * 2);
        ctx.arc(7.5, -1, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Cute tiny puffed mouth
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 4, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (isDanger) {
        // Panicked O_O eyes + blue anime sweat drop!
        ctx.fillStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(-7.5, -2.5, 4.2, 0, Math.PI * 2);
        ctx.arc(7.5, -2.5, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = pal.stroke;
        ctx.beginPath();
        ctx.arc(-7.5, -2.5, 1.8, 0, Math.PI * 2);
        ctx.arc(7.5, -2.5, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Blue anime sweat drop
        ctx.fillStyle = '#3bc4ff';
        ctx.beginPath();
        ctx.moveTo(15, -12);
        ctx.quadraticCurveTo(18.5, -6, 15, -5);
        ctx.quadraticCurveTo(11.5, -6, 15, -12);
        ctx.fill();

        // Worried little O mouth
        ctx.beginPath();
        ctx.ellipse(0, 4, 2.3, 2.8, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isBlinking) {
        // Happy curved "^ ^" blink
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-7.5, -1.5, 3.2, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(7.5, -1.5, 3.2, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();

        // Cute cat "w" mouth
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-2.2, 2.8, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.arc(2.2, 2.8, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      } else {
        // Sparkling anime round eyes with white star shine!
        ctx.fillStyle = pal.stroke;
        ctx.beginPath();
        ctx.arc(-7.5, -2.5, 3.5, 0, Math.PI * 2);
        ctx.arc(7.5, -2.5, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // White sparkling eye highlights
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-8.6, -3.7, 1.4, 0, Math.PI * 2);
        ctx.arc(6.4, -3.7, 1.4, 0, Math.PI * 2);
        ctx.arc(-6.3, -1.2, 0.7, 0, Math.PI * 2);
        ctx.arc(8.7, -1.2, 0.7, 0, Math.PI * 2);
        ctx.fill();

        // Cute little cat smile (・ω・)
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(-2.1, 2.6, 2.1, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.arc(2.1, 2.6, 2.1, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawBrick(ctx, b) {
      ctx.save();

      const cx = b.cx;
      const cy = b.cy;
      const dangerRow = b.row + b.hCells >= NR.BOARD.ROWS;

      // Continuous jelly breathing + hit squash-and-stretch!
      const breath = Math.sin(this.time * 4.2 + b.id) * 0.025;
      let sx = 1 + breath;
      let sy = 1 - breath;
      if (b.hitFlash > 0.05) {
        sx += b.hitFlash * 0.13;
        sy -= b.hitFlash * 0.11;
      }
      if (dangerRow && b.kind !== 'boss') {
        ctx.translate(Math.sin(this.time * 28 + b.id) * 1.3, 0);
      }
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      ctx.translate(-cx, -cy);

      if (b.kind === 'boss') {
        this.drawBossBrick(ctx, b);
        ctx.restore();
        return;
      }

      const pal = slimePalette(b.hp, b.kind);

      // 45° Triangle Onigiri / Prism Cat-Ear Monster
      if (b.kind === 'triangle') {
        const verts = NR.Physics.getTriangleVertices(b);
        ctx.beginPath();
        ctx.moveTo(verts[0].x, verts[0].y);
        ctx.lineTo(verts[1].x, verts[1].y);
        ctx.lineTo(verts[2].x, verts[2].y);
        ctx.closePath();

        ctx.fillStyle = b.hitFlash > 0.15 ? '#ffffff' : pal.body;
        ctx.fill();

        ctx.strokeStyle = dangerRow ? '#ff2a6d' : pal.stroke;
        ctx.lineWidth = 2.4;
        ctx.lineJoin = 'round';
        ctx.stroke();

        const tx = (verts[0].x + verts[1].x + verts[2].x) / 3;
        const ty = (verts[0].y + verts[1].y + verts[2].y) / 3;
        this.drawCuteFace(ctx, tx, ty - 5, b, pal, 0.56);

        // Crisp HP number
        ctx.font = '900 12px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(formatHp(b.hp), tx, ty + 8);
        ctx.fillStyle = pal.stroke;
        ctx.fillText(formatHp(b.hp), tx, ty + 8);

        ctx.restore();
        return;
      }

      // Soft drop shadow beneath jelly slime
      drawRoundRect(ctx, b.x + 1, b.y + 3, b.w, b.h, 13);
      ctx.fillStyle = 'rgba(26, 65, 118, 0.13)';
      ctx.fill();

      // Main Q-Bounce Rounded Slime Body
      drawRoundRect(ctx, b.x, b.y, b.w, b.h, 13);
      ctx.fillStyle = b.hitFlash > 0.18 ? '#ffffff' : pal.body;
      ctx.fill();

      // Glossy top candy highlight
      drawRoundRect(ctx, b.x + 5, b.y + 3.5, b.w - 10, 9, 5);
      ctx.fillStyle = pal.hi;
      ctx.globalAlpha = 0.72;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Crisp Dark-Navy Anime Cel Outline
      drawRoundRect(ctx, b.x, b.y, b.w, b.h, 13);
      ctx.strokeStyle = dangerRow ? '#ff2667' : pal.stroke;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Special Cute Accessories
      if (b.kind === 'healer') {
        // Cute nurse cap + floating golden halo!
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = pal.stroke;
        ctx.lineWidth = 1.6;
        drawRoundRect(ctx, cx - 10, b.y - 4, 20, 9, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ff5692';
        ctx.fillRect(cx - 1.5, b.y - 2.5, 3, 6);
        ctx.fillRect(cx - 3, b.y - 1, 6, 3);
      } else if (b.kind === 'barrel') {
        // Lit cartoon bomb star spark on top!
        drawFourPointStar(ctx, cx, b.y - 2, 6 + Math.sin(this.time * 16) * 1.6, '#ffdb3b');
      } else if (b.kind === 'splitter') {
        // Cute cat ears on twin mochi!
        ctx.fillStyle = pal.body;
        ctx.strokeStyle = pal.stroke;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x + 7, b.y + 3);
        ctx.lineTo(b.x + 12, b.y - 5);
        ctx.lineTo(b.x + 18, b.y + 2);
        ctx.moveTo(b.x + b.w - 7, b.y + 3);
        ctx.lineTo(b.x + b.w - 12, b.y - 5);
        ctx.lineTo(b.x + b.w - 18, b.y + 2);
        ctx.fill();
        ctx.stroke();
      } else if (b.kind === 'shield') {
        // Gleaming Sky-Blue Star-Biscuit Front Shield Bar!
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 7.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x + 6, b.y + b.h);
        ctx.lineTo(b.x + b.w - 6, b.y + b.h);
        ctx.stroke();

        ctx.strokeStyle = '#189eff';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(b.x + 6, b.y + b.h);
        ctx.lineTo(b.x + b.w - 6, b.y + b.h);
        ctx.stroke();
        drawFourPointStar(ctx, cx, b.y + b.h, 5.5, '#ffdb3b');
        ctx.restore();
      }

      // Draw Live Expressive Kawaii Face!
      this.drawCuteFace(ctx, cx, cy - 5, b, pal, 0.92);

      // Frost Fragile Snowflake Rim
      if (b.fragileTurns > 0) {
        ctx.strokeStyle = '#14c8f0';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        drawRoundRect(ctx, b.x - 2, b.y - 2, b.w + 4, b.h + 4, 14);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Crisp HP Pill at Bottom of Slime
      const hpTxt = formatHp(b.hp);
      ctx.font = b.hp >= 1000 ? '900 12px "Segoe UI", sans-serif' : '900 13.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(hpTxt, cx, b.y + b.h - 10);
      ctx.fillStyle = '#182b4d';
      ctx.fillText(hpTxt, cx, b.y + b.h - 10);

      ctx.restore();
    }

    drawBossBrick(ctx, b) {
      const meta = b.bossMeta || { color: '#1ea7ff', accent: '#ffbe2e', name: 'BOSS', img: '' };

      // Outer shadow + crisp anime boss card frame
      drawRoundRect(ctx, b.x + 2, b.y + 4, b.w, b.h, 16);
      ctx.fillStyle = 'rgba(20, 60, 120, 0.18)';
      ctx.fill();

      drawRoundRect(ctx, b.x, b.y, b.w, b.h, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // Render custom generated cute Boss illustration cleanly clipped inside!
      const bossImg = this.getLoadedImage(meta.img);
      if (bossImg) {
        ctx.save();
        drawRoundRect(ctx, b.x + 3, b.y + 3, b.w - 6, b.h - 6, 13);
        ctx.clip();
        // Cover-fit square illustration smoothly inside boss box
        const boxW = b.w - 6;
        const boxH = b.h - 6;
        const scale = Math.max(boxW / bossImg.naturalWidth, boxH / bossImg.naturalHeight);
        const dw = bossImg.naturalWidth * scale;
        const dh = bossImg.naturalHeight * scale;
        ctx.drawImage(bossImg, b.cx - dw * 0.5, b.cy - dh * 0.5, dw, dh);

        if (b.hitFlash > 0.12) {
          ctx.fillStyle = `rgba(255, 255, 255, ${b.hitFlash * 0.55})`;
          ctx.fillRect(b.x, b.y, b.w, b.h);
        }
        ctx.restore();
      }

      // Glossy border frame
      drawRoundRect(ctx, b.x, b.y, b.w, b.h, 16);
      ctx.strokeStyle = b.hitFlash > 0.15 ? '#ffdb3b' : meta.color;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Front shield barrier on Boss if applicable
      if (meta.hasFrontShield) {
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x + 14, b.y + b.h);
        ctx.lineTo(b.x + b.w - 14, b.y + b.h);
        ctx.stroke();
        ctx.strokeStyle = '#189eff';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(b.x + 14, b.y + b.h);
        ctx.lineTo(b.x + b.w - 14, b.y + b.h);
        ctx.stroke();
        drawFourPointStar(ctx, b.cx, b.y + b.h, 7, '#ffdb3b');
        ctx.restore();
      }

      // Boss HP Pill Tag cleanly docked at bottom of boss portrait
      const pillW = Math.min(b.w - 18, 86);
      drawRoundRect(ctx, b.cx - pillW / 2, b.y + b.h - 24, pillW, 18, 9);
      ctx.fillStyle = 'rgba(22, 40, 74, 0.88)';
      ctx.fill();
      ctx.strokeStyle = '#ffdb3b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 12.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatHp(b.hp), b.cx, b.y + b.h - 15);
    }

    // Blue Archive "TOTAL ASSAULT" Boss Top Bar!
    drawBossHudBar(ctx, boss) {
      const B = NR.BOARD;
      const meta = boss.bossMeta || { name: 'BOSS', color: '#ff5294' };
      const barW = B.WIDTH - 52;
      const bx = 26;
      const by = 20;
      const pct = Math.max(0, boss.hp / boss.maxHp);

      ctx.save();
      drawRoundRect(ctx, bx - 6, by - 4, barW + 12, 30, 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.fill();
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = meta.color;
      ctx.font = '900 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`★ 总力战 · ${meta.name}`, bx + 2, by + 7);

      ctx.fillStyle = '#1d3152';
      ctx.textAlign = 'right';
      ctx.fillText(`${formatHp(boss.hp)} / ${formatHp(boss.maxHp)}`, bx + barW - 2, by + 7);

      drawRoundRect(ctx, bx + 2, by + 14, barW - 4, 8, 4);
      ctx.fillStyle = '#e5f0fb';
      ctx.fill();

      if (pct > 0) {
        drawRoundRect(ctx, bx + 2, by + 14, Math.max(8, (barW - 4) * pct), 8, 4);
        ctx.fillStyle = meta.color;
        ctx.fill();
      }
      ctx.restore();
    }

    drawPortals(ctx, portals) {
      for (const p of portals) {
        ctx.save();
        ctx.strokeStyle = 'rgba(139, 92, 246, 0.35)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(p.entryX, p.entryY);
        ctx.lineTo(p.exitX, p.exitY);
        ctx.stroke();
        ctx.setLineDash([]);

        this._drawPortalVortex(ctx, p.entryX, p.entryY, p.radius, p.angle, '#189eff', 'IN');
        this._drawPortalVortex(ctx, p.exitX, p.exitY, p.radius, -p.angle * 1.2, '#ff5692', 'OUT');
        ctx.restore();
      }
    }

    _drawPortalVortex(ctx, x, y, r, angle, color, label) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r, angle, angle + Math.PI * 1.45);
      ctx.stroke();

      ctx.strokeStyle = '#ffdb3b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.65, -angle * 1.4, -angle * 1.4 + Math.PI * 1.2);
      ctx.stroke();

      ctx.fillStyle = '#1d3152';
      ctx.font = '900 9.5px "Segoe UI", sans-serif';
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

        let color = '#1296f5';
        let bg = '#e3f5ff';
        let label = '+1';
        if (p.kind === 'heal') {
          color = '#12b886';
          bg = '#e6fcf5';
          label = '♥';
        } else if (p.kind === 'energy') {
          color = '#f59e0b';
          bg = '#fff9db';
          label = 'EX';
        }

        ctx.save();
        ctx.fillStyle = bg;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(p.x, py, p.radius + Math.sin(p.phase * 1.6) * 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.font = '900 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, p.x, py + 0.5);
        ctx.restore();
      }
    }

    drawBlackholes(ctx, blackholes) {
      for (const bh of blackholes) {
        const alpha = Math.min(1, bh.life / bh.maxLife + 0.25);
        const col = bh.isSupernova ? '#ff5294' : '#8b5cf6';
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(bh.x, bh.y);

        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, bh.radius);
        grad.addColorStop(0, bh.isSupernova ? 'rgba(255, 82, 148, 0.72)' : 'rgba(124, 58, 237, 0.65)');
        grad.addColorStop(0.5, bh.isSupernova ? 'rgba(255, 219, 59, 0.25)' : 'rgba(167, 139, 250, 0.22)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, bh.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = col;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, bh.radius * 0.45, bh.angle, bh.angle + Math.PI * 1.35);
        ctx.stroke();

        drawFourPointStar(ctx, 0, 0, 8, '#ffffff');
        ctx.restore();
      }
    }

    drawAimGuide(ctx, state) {
      if (state.aim.canceled) {
        ctx.save();
        ctx.fillStyle = '#ff3377';
        ctx.font = '900 13px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('松手取消瞄准', state.launchX, NR.BOARD.LAUNCH_Y - 34);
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
      ctx.strokeStyle = state.inventory.relics.holo_sight ? '#f59e0b' : '#1296f5';
      ctx.lineWidth = 2.8;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -this.time * 44;

      ctx.beginPath();
      ctx.moveTo(path.points[0].x, path.points[0].y);
      for (let i = 1; i < path.points.length; i++) {
        ctx.lineTo(path.points[i].x, path.points[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      for (const pt of path.bounces) {
        drawFourPointStar(ctx, pt.x, pt.y, 7.5, state.inventory.relics.holo_sight ? '#ffbe2e' : '#ff5692');
      }
      ctx.restore();
    }

    /* Student Anime Avatar + Floating Geometric Halo Launcher! */
    drawLauncher(ctx, state) {
      const B = NR.BOARD;
      const lx = state.launchX;
      const ly = B.LAUNCH_Y;
      const lc = NR.LAUNCHERS.find((l) => l.id === state.launcherId) || NR.LAUNCHERS[0];

      // Next-turn landing marker
      if (state.phase === 'shooting' && state.firstLanded) {
        ctx.save();
        ctx.strokeStyle = '#12b886';
        ctx.fillStyle = 'rgba(18, 184, 134, 0.14)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(state.nextLaunchX, ly, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0e8f68';
        ctx.font = '800 9.5px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('NEXT', state.nextLaunchX, ly + 25);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(lx, ly);

      // Cute rotating star-pointer turret nozzle
      const aimAngle = state.phase === 'aiming' ? state.aim.angle : state.lastShotAngle;
      ctx.save();
      ctx.rotate(aimAngle);
      ctx.fillStyle = lc.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      drawRoundRect(ctx, 10, -5, 16, 10, 5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Floating Blue Archive Geometric HALO hovering above student avatar!
      const haloBob = Math.sin(this.time * 4.5) * 2;
      ctx.save();
      ctx.translate(0, -23 + haloBob);
      ctx.strokeStyle = lc.haloColor || lc.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Circular Framed Anime Student Portrait Avatar!
      const avatarR = 17;
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, avatarR, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.clip();
      const img = this.getLoadedImage(lc.portrait);
      if (img) {
        ctx.drawImage(img, -avatarR, -avatarR, avatarR * 2, avatarR * 2);
      } else {
        ctx.fillStyle = lc.color;
        ctx.fillRect(-avatarR, -avatarR, avatarR * 2, avatarR * 2);
      }
      ctx.restore();

      // Crisp white & signature color rim
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, avatarR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = lc.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, avatarR + 1, 0, Math.PI * 2);
      ctx.stroke();

      // Remaining volley count pill below student avatar
      const remain = state.phase === 'shooting' ? state.volleyQueue.length : state.getTotalBallCount();
      drawRoundRect(ctx, -18, 17, 36, 16, 8);
      ctx.fillStyle = '#1d3152';
      ctx.fill();
      ctx.fillStyle = '#ffdb3b';
      ctx.font = '900 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`×${remain}`, 0, 25);

      ctx.restore();
    }

    drawBall(ctx, ball) {
      const def = NR.getBallDef(ball.type);
      const col = ball.isElectricClone ? '#ffb81c' : ball.isPrismClone ? '#26d0ff' : def.color;
      const glow = def.glow || col;

      // Pastel starlight comet trail
      if (ball.trail.length > 1) {
        ctx.save();
        for (let i = 0; i < ball.trail.length; i++) {
          const t = (i + 1) / (ball.trail.length + 1);
          const pt = ball.trail[i];
          ctx.globalAlpha = t * 0.45;
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ball.radius * t * 0.92, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.save();
      if (def.isSuper) {
        const pulseR = ball.radius + 3.8 + Math.sin(this.time * 12) * 1.2;
        ctx.strokeStyle = '#ffb81c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ball.x, ball.y - pulseR);
        ctx.lineTo(ball.x + pulseR, ball.y);
        ctx.lineTo(ball.x, ball.y + pulseR);
        ctx.lineTo(ball.x - pulseR, ball.y);
        ctx.closePath();
        ctx.stroke();
      }

      if (ball.type === 'frost' || ball.isPrismClone) {
        const dr = ball.radius * 1.25;
        ctx.fillStyle = col;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ball.x, ball.y - dr);
        ctx.lineTo(ball.x + dr, ball.y);
        ctx.lineTo(ball.x, ball.y + dr);
        ctx.lineTo(ball.x - dr, ball.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = col;
        ctx.strokeStyle = '#1d3152';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, def.isSuper ? ball.radius * 1.15 : ball.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Crisp specular highlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ball.x - 1.8, ball.y - 1.8, ball.radius * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawLasers(ctx, lasers) {
      for (const l of lasers) {
        const a = Math.max(0, l.life / l.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.lineCap = 'round';

        ctx.strokeStyle = l.color;
        ctx.lineWidth = l.width * (0.7 + a * 0.65);
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(2.5, l.width * 0.42 * a);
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
        ctx.strokeStyle = '#ffae00';
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(arc.pts[0].x, arc.pts[0].y);
        for (let i = 1; i < arc.pts.length; i++) ctx.lineTo(arc.pts[i].x, arc.pts[i].y);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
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
        ctx.lineWidth = r.lineWidth * (0.4 + a * 0.8);
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawParticles(ctx, particles) {
      ctx.save();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const a = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = a;
        if (i % 3 === 0) {
          drawFourPointStar(ctx, p.x, p.y, p.size * 1.45, p.color);
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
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
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(tx.text, tx.x, tx.y);
        ctx.fillStyle = tx.color === '#ffffff' ? '#1d3152' : tx.color;
        ctx.fillText(tx.text, tx.x, tx.y);
      }
      ctx.restore();
    }
  }

  NR.Renderer = Renderer;
  NR.formatHp = formatHp;
})();
