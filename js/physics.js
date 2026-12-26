/* ==========================================================================
   NEON RICOCHET: OVERDRIVE — Sub-Stepped 2D Ricochet Physics Engine
   Supports Rounded AABB Bricks, 45° Right-Triangle Slopes, Wormhole Portals,
   and Exact Multi-Bounce Aiming Trajectory Prediction.
   ========================================================================== */
(function () {
  const NR = (window.NR = window.NR || {});

  function getTriangleVertices(b) {
    const x0 = b.x;
    const y0 = b.y;
    const x1 = b.x + b.w;
    const y1 = b.y + b.h;
    switch (b.orientation) {
      case 'tl':
        return [
          { x: x0, y: y0 },
          { x: x1, y: y0 },
          { x: x0, y: y1 }
        ];
      case 'tr':
        return [
          { x: x0, y: y0 },
          { x: x1, y: y0 },
          { x: x1, y: y1 }
        ];
      case 'br':
        return [
          { x: x1, y: y0 },
          { x: x1, y: y1 },
          { x: x0, y: y1 }
        ];
      case 'bl':
      default:
        return [
          { x: x0, y: y0 },
          { x: x1, y: y1 },
          { x: x0, y: y1 }
        ];
    }
  }

  function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq < 1e-8) return { x: ax, y: ay };
    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
    return { x: ax + abx * t, y: ay + aby * t };
  }

  function pointInTriangle(px, py, a, b, c) {
    const d1 = (px - b.x) * (a.y - b.y) - (a.x - b.x) * (py - b.y);
    const d2 = (px - c.x) * (b.y - c.y) - (b.x - c.x) * (py - c.y);
    const d3 = (px - a.x) * (c.y - a.y) - (c.x - a.x) * (py - a.y);
    const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
    const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(hasNeg && hasPos);
  }

  function collideCircleRect(bx, by, r, brick) {
    const rx0 = brick.x;
    const ry0 = brick.y;
    const rx1 = brick.x + brick.w;
    const ry1 = brick.y + brick.h;

    const cx = Math.max(rx0, Math.min(bx, rx1));
    const cy = Math.max(ry0, Math.min(by, ry1));
    const dx = bx - cx;
    const dy = by - cy;
    const distSq = dx * dx + dy * dy;

    if (distSq >= r * r) return null;

    let nx, ny, overlap;
    if (distSq < 1e-6) {
      // Ball center penetrated inside rect — push out via shallowest side
      const dl = Math.abs(bx - rx0);
      const dr = Math.abs(rx1 - bx);
      const dt = Math.abs(by - ry0);
      const db = Math.abs(ry1 - by);
      const m = Math.min(dl, dr, dt, db);
      if (m === db) { nx = 0; ny = 1; overlap = db + r; }
      else if (m === dt) { nx = 0; ny = -1; overlap = dt + r; }
      else if (m === dl) { nx = -1; ny = 0; overlap = dl + r; }
      else { nx = 1; ny = 0; overlap = dr + r; }
    } else {
      const dist = Math.sqrt(distSq);
      nx = dx / dist;
      ny = dy / dist;
      overlap = r - dist;
    }

    let face = 'side';
    if (ny > 0.6) face = 'bottom';
    else if (ny < -0.6) face = 'top';
    else face = nx < 0 ? 'left' : 'right';

    return { nx, ny, overlap, face, hitX: cx, hitY: cy };
  }

  function collideCircleTriangle(bx, by, r, brick) {
    // Quick AABB reject
    if (
      bx + r < brick.x ||
      bx - r > brick.x + brick.w ||
      by + r < brick.y ||
      by - r > brick.y + brick.h
    ) {
      return null;
    }

    const verts = getTriangleVertices(brick);
    const edges = [
      [verts[0], verts[1]],
      [verts[1], verts[2]],
      [verts[2], verts[0]]
    ];

    const triCx = (verts[0].x + verts[1].x + verts[2].x) / 3;
    const triCy = (verts[0].y + verts[1].y + verts[2].y) / 3;

    let bestDistSq = Infinity;
    let bestPt = null;
    let bestEdge = null;

    for (let i = 0; i < 3; i++) {
      const [a, b] = edges[i];
      const pt = closestPointOnSegment(bx, by, a.x, a.y, b.x, b.y);
      const dx = bx - pt.x;
      const dy = by - pt.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestPt = pt;
        bestEdge = edges[i];
      }
    }

    const inside = pointInTriangle(bx, by, verts[0], verts[1], verts[2]);
    if (!inside && bestDistSq >= r * r) return null;

    let nx, ny, overlap;
    if (inside || bestDistSq < 1e-6) {
      // Outward normal of closest edge pointing away from triangle centroid
      const [a, b] = bestEdge;
      const ex = b.x - a.x;
      const ey = b.y - a.y;
      const len = Math.hypot(ex, ey) || 1;
      nx = -ey / len;
      ny = ex / len;
      const toCenterX = triCx - bestPt.x;
      const toCenterY = triCy - bestPt.y;
      if (nx * toCenterX + ny * toCenterY > 0) {
        nx = -nx;
        ny = -ny;
      }
      overlap = r + Math.sqrt(bestDistSq);
    } else {
      const dist = Math.sqrt(bestDistSq);
      nx = (bx - bestPt.x) / dist;
      ny = (by - bestPt.y) / dist;
      overlap = r - dist;
    }

    return { nx, ny, overlap, face: 'slope', hitX: bestPt.x, hitY: bestPt.y };
  }

  function collideCircleBrick(bx, by, r, brick) {
    if (brick.kind === 'triangle') {
      return collideCircleTriangle(bx, by, r, brick);
    }
    return collideCircleRect(bx, by, r, brick);
  }

  /* Normalize ball velocity to maintain constant speed & prevent pure-horizontal softlocks */
  function normalizeSpeed(ball, targetSpeed) {
    const sp = Math.hypot(ball.vx, ball.vy);
    if (sp < 1e-4) {
      ball.vx = 0;
      ball.vy = targetSpeed;
      return;
    }
    ball.vx = (ball.vx / sp) * targetSpeed;
    ball.vy = (ball.vy / sp) * targetSpeed;
  }

  /* ------------------------------------------------------------------------
     SUB-STEPPED BALL UPDATE
     ------------------------------------------------------------------------ */
  function stepBall(ball, dt, state, callbacks) {
    const B = NR.BOARD;
    const minX = B.WALL_PAD + ball.radius;
    const maxX = B.WIDTH - B.WALL_PAD - ball.radius;
    const minY = B.TOP_PAD + ball.radius;

    if (ball.portalCooldown > 0) ball.portalCooldown = Math.max(0, ball.portalCooldown - dt);
    if (ball.lastBrickHitCd > 0) ball.lastBrickHitCd = Math.max(0, ball.lastBrickHitCd - dt);

    // Fast recall return mode
    if (ball.returning) {
      const dx = state.nextLaunchX - ball.x;
      const dy = B.LAUNCH_Y - ball.y;
      const dist = Math.hypot(dx, dy);
      const retSpeed = 1450 * dt;
      if (dist <= retSpeed + 4) {
        ball.x = state.nextLaunchX;
        ball.y = B.LAUNCH_Y;
        ball.dead = true;
        callbacks.onLand(ball);
      } else {
        ball.x += (dx / dist) * retSpeed;
        ball.y += (dy / dist) * retSpeed;
        ball.pushTrail();
      }
      return;
    }

    // Subtle gravity steering near active Blackholes (curves trajectories toward cluster!)
    for (let i = 0; i < state.fx.blackholes.length; i++) {
      const bh = state.fx.blackholes[i];
      const dx = bh.x - ball.x;
      const dy = bh.y - ball.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 14 && dist < bh.radius * 1.45) {
        const pull = 280 * dt;
        ball.vx += (dx / dist) * pull;
        ball.vy += (dy / dist) * pull;
        normalizeSpeed(ball, B.BALL_SPEED);
      }
    }

    const speed = Math.hypot(ball.vx, ball.vy) || B.BALL_SPEED;
    const totalMove = speed * dt;
    const MAX_STEP = 3.8;
    const steps = Math.max(1, Math.ceil(totalMove / MAX_STEP));
    const subDt = dt / steps;

    for (let s = 0; s < steps; s++) {
      if (ball.dead || ball.returning) break;

      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;

      // Left / Right walls
      if (ball.x < minX) {
        ball.x = minX;
        ball.vx = Math.abs(ball.vx);
        ball.wallBounces++;
        callbacks.onWall(ball, 'left');
        handleAntiHorizontalLoop(ball, B.BALL_SPEED);
      } else if (ball.x > maxX) {
        ball.x = maxX;
        ball.vx = -Math.abs(ball.vx);
        ball.wallBounces++;
        callbacks.onWall(ball, 'right');
        handleAntiHorizontalLoop(ball, B.BALL_SPEED);
      }

      // Top ceiling corridor wall
      if (ball.y < minY) {
        ball.y = minY;
        ball.vy = Math.abs(ball.vy);
        ball.hitCeiling = true;
        ball.wallBounces++;
        callbacks.onWall(ball, 'top');
      }

      // Bottom floor landing
      if (ball.y >= B.LAUNCH_Y) {
        ball.y = B.LAUNCH_Y;
        ball.x = Math.max(B.WALL_PAD + 16, Math.min(B.WIDTH - B.WALL_PAD - 16, ball.x));
        ball.dead = true;
        callbacks.onLand(ball);
        return;
      }

      // Pickups (+1 ball, heal, energy)
      for (let i = 0; i < state.pickups.length; i++) {
        const p = state.pickups[i];
        if (p.collected) continue;
        const dSq = (ball.x - p.x) ** 2 + (ball.y - p.y) ** 2;
        const rad = ball.radius + p.radius;
        if (dSq <= rad * rad) {
          p.collected = true;
          callbacks.onPickup(p, ball);
        }
      }

      // Wormhole portals (Entry -> Exit near ceiling)
      if (ball.portalCooldown <= 0) {
        for (let i = 0; i < state.portals.length; i++) {
          const pt = state.portals[i];
          const dSq = (ball.x - pt.entryX) ** 2 + (ball.y - pt.entryY) ** 2;
          if (dSq <= (ball.radius + pt.radius) ** 2) {
            ball.x = pt.exitX;
            ball.y = pt.exitY;
            ball.portalCooldown = 0.28;
            // Give a slightly downward/sideways launch across the ceiling corridor!
            const outAngle = (Math.random() < 0.5 ? 0.22 : Math.PI - 0.22) + (Math.random() - 0.5) * 0.28;
            ball.vx = Math.cos(outAngle) * B.BALL_SPEED;
            ball.vy = Math.abs(Math.sin(outAngle)) * B.BALL_SPEED;
            ball.trail.length = 0;
            callbacks.onPortal(pt, ball);
            break;
          }
        }
      }

      // Bricks collision
      for (let i = 0; i < state.bricks.length; i++) {
        const brick = state.bricks[i];
        if (brick.dead) continue;
        if (brick.id === ball.lastBrickHitId && ball.lastBrickHitCd > 0) continue;

        const hit = collideCircleBrick(ball.x, ball.y, ball.radius, brick);
        if (!hit) continue;

        ball.flatBounceCount = 0;
        const shouldPierce = callbacks.onBrickHit(ball, brick, hit);

        if (shouldPierce) {
          // Frost / Prism ball slices right through killed bricks without bouncing!
          ball.lastBrickHitId = brick.id;
          ball.lastBrickHitCd = 0.05;
        } else {
          // Push out & reflect cleanly
          ball.x += hit.nx * (hit.overlap + 0.2);
          ball.y += hit.ny * (hit.overlap + 0.2);
          const dot = ball.vx * hit.nx + ball.vy * hit.ny;
          if (dot < 0) {
            ball.vx -= 2 * dot * hit.nx;
            ball.vy -= 2 * dot * hit.ny;
            normalizeSpeed(ball, B.BALL_SPEED);
          }
          break; // resolve 1 bounce per substep for crisp reflection
        }
      }
    }

    ball.pushTrail();
  }

  function handleAntiHorizontalLoop(ball, targetSpeed) {
    if (Math.abs(ball.vy) < targetSpeed * 0.11) {
      ball.flatBounceCount++;
      if (ball.flatBounceCount >= 2) {
        ball.vy += targetSpeed * 0.14;
        normalizeSpeed(ball, targetSpeed);
        ball.flatBounceCount = 0;
      }
    } else {
      ball.flatBounceCount = 0;
    }
  }

  /* ------------------------------------------------------------------------
     EXACT MULTI-BOUNCE AIM TRAJECTORY RAYCASTER
     ------------------------------------------------------------------------ */
  function computeAimPath(startX, startY, angle, bricks, maxBounces = 1) {
    const B = NR.BOARD;
    const r = B.BALL_RADIUS * 0.85;
    const minX = B.WALL_PAD + r;
    const maxX = B.WIDTH - B.WALL_PAD - r;
    const minY = B.TOP_PAD + r;

    let x = startX;
    let y = startY;
    let vx = Math.cos(angle);
    let vy = Math.sin(angle);

    const points = [{ x, y }];
    const bounces = [];
    const stepSize = 3.5;
    const maxDist = maxBounces >= 2 ? 1050 : 680;
    let traveled = 0;
    let bounceCount = 0;

    while (traveled < maxDist && bounceCount <= maxBounces) {
      x += vx * stepSize;
      y += vy * stepSize;
      traveled += stepSize;

      // Stop if aiming ray heads back below launch line
      if (y > B.LAUNCH_Y + 6 && vy > 0) {
        points.push({ x, y });
        break;
      }

      let hitWall = false;
      if (x <= minX) {
        x = minX;
        vx = Math.abs(vx);
        hitWall = true;
      } else if (x >= maxX) {
        x = maxX;
        vx = -Math.abs(vx);
        hitWall = true;
      }
      if (y <= minY) {
        y = minY;
        vy = Math.abs(vy);
        hitWall = true;
      }

      if (hitWall) {
        points.push({ x, y });
        bounces.push({ x, y });
        bounceCount++;
        if (bounceCount > maxBounces) break;
        continue;
      }

      let brickHit = null;
      for (let i = 0; i < bricks.length; i++) {
        const b = bricks[i];
        if (b.dead) continue;
        const h = collideCircleBrick(x, y, r, b);
        if (h) {
          brickHit = h;
          break;
        }
      }

      if (brickHit) {
        x += brickHit.nx * (brickHit.overlap + 0.15);
        y += brickHit.ny * (brickHit.overlap + 0.15);
        points.push({ x, y });
        bounces.push({ x, y });
        const dot = vx * brickHit.nx + vy * brickHit.ny;
        if (dot < 0) {
          vx -= 2 * dot * brickHit.nx;
          vy -= 2 * dot * brickHit.ny;
        }
        bounceCount++;
        if (bounceCount > maxBounces) break;
      }
    }

    const last = points[points.length - 1];
    if (Math.hypot(last.x - x, last.y - y) > 4) {
      points.push({ x, y });
    }

    return { points, bounces };
  }

  NR.Physics = {
    getTriangleVertices,
    collideCircleBrick,
    stepBall,
    computeAimPath,
    normalizeSpeed
  };
})();
