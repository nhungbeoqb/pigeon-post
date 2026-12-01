// Pip's Last Round — the city Pip flies through.
// One clear job: buildings and delivery windows, letters, hawks, chimney
// smoke and power-ups — spawning, movement and collisions. Scoring lives
// in main.js; this file only reports what touched what.

import { COLORS, TUNE, VIEW, WAVES } from './config.js';

// Deterministic little RNG so the demo screenshots stage the same scene.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

export class World {
  constructor(seed = 1234) {
    this.rng = mulberry32(seed);
    this.buildings = [];
    this.letters = [];
    this.hawks = [];
    this.smokes = [];
    this.powerups = [];
    this.floaters = []; // "+100" popups that rise and fade
    this.time = 0;
    this.powerupTimer = TUNE.powerupEverySec;
    this.buildCity();
  }

  buildCity() {
    // A row of bright pastel blocks with lit windows; the skyline is the
    // floor Pip bounces over, and its windows are the delivery targets.
    let x = -20;
    while (x < VIEW.w + 40) {
      const w = 70 + this.rng() * 70;
      const h = 90 + this.rng() * 130;
      const b = { x, w, h, color: COLORS.buildings[Math.floor(this.rng() * COLORS.buildings.length)], windows: [] };
      const cols = Math.max(2, Math.floor(w / 34));
      const rows = Math.max(2, Math.floor(h / 44));
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          b.windows.push({ dx: 10 + c * 34, dy: 12 + r * 44, lit: false, cool: 0 });
        }
      }
      this.buildings.push(b);
      x += w + 8 + this.rng() * 20;
    }
  }

  skylineTop() { return VIEW.h - 96; }

  /** Light one window gold: the next delivery target. Only windows Pip
   * can actually reach: the skyline floor stops him at y 428 and the
   * screen edge at x 16, so a low window on a short building would be
   * an undeliverable target (caught by play-test: a window at y 474). */
  lightWindow() {
    const all = [];
    for (const b of this.buildings) for (const w of b.windows) {
      const x = b.x + w.dx + 11;
      const y = VIEW.h - b.h + w.dy + 9;
      if (x >= 40 && x <= VIEW.w - 40 && y >= 70 && y <= 400) all.push({ b, w });
    }
    const pool = all.length > 0 ? all : this.buildings.flatMap((b) => b.windows.map((w) => ({ b, w })));
    const pick = pool[Math.floor(this.rng() * pool.length)];
    pick.w.lit = true;
    return { x: pick.b.x + pick.w.dx + 11, y: VIEW.h - pick.b.h + pick.w.dy + 9, b: pick.b, w: pick.w };
  }

  activeWindow() {
    for (const b of this.buildings) for (const w of b.windows) {
      if (w.lit) return { x: b.x + w.dx + 11, y: VIEW.h - b.h + w.dy + 9, b, w };
    }
    return null;
  }

  spawnLetter() {
    this.letters.push({
      x: VIEW.w + 30,
      y: 80 + this.rng() * (VIEW.h - 260),
      vy: (this.rng() - 0.5) * 30,
      bob: this.rng() * Math.PI * 2,
      got: false,
    });
  }

  spawnHawk(speedMul) {
    const y = 70 + this.rng() * (VIEW.h - 260);
    this.hawks.push({
      x: VIEW.w + 40, y, baseY: y,
      vx: -(TUNE.hawkSpeed + this.rng() * 60) * speedMul,
      phase: this.rng() * Math.PI * 2,
      scored: false, // near-miss already paid for this hawk
    });
  }

  spawnSmoke() {
    const b = this.buildings[Math.floor(this.rng() * this.buildings.length)];
    this.smokes.push({
      x: b.x + b.w * (0.3 + this.rng() * 0.4),
      y: VIEW.h - b.h - 6,
      r: 8 + this.rng() * 8,
      drift: (this.rng() - 0.5) * 12,
    });
  }

  spawnPowerup() {
    const kinds = ['seed', 'feather', 'heart'];
    const kind = kinds[Math.floor(this.rng() * kinds.length)];
    this.powerups.push({
      kind,
      x: VIEW.w + 30,
      y: 90 + this.rng() * (VIEW.h - 280),
      bob: this.rng() * Math.PI * 2,
    });
  }

  floater(x, y, text, color = '#16324f') {
    this.floaters.push({ x, y, text, color, life: 1.1 });
  }

  /** Advance everything. Returns nothing; main.js reads the lists. */
  update(dt, wave, slowmo) {
    this.time += dt;
    const spec = WAVES[Math.min(wave - 1, WAVES.length - 1)];
    const f = slowmo > 0 ? TUNE.slowmoFactor : 1;

    // Keep the sky stocked with letters. Demo scenes (screenshots) stage
    // their own entities and suppress random spawns, so a staged pigeon
    // is never ambushed by a hawk that wandered in mid-shot.
    if (!this.demo) {
      if (this.letters.length < spec.letters && this.rng() < dt * 1.4) this.spawnLetter();
      if (this.hawks.length < spec.hawks && this.rng() < dt * 0.9) this.spawnHawk(spec.speed);
      if (this.smokes.length < spec.smoke && this.rng() < dt * 0.8) this.spawnSmoke();
    }
    this.powerupTimer -= dt;
    if (this.powerupTimer <= 0 && !this.demo) {
      this.spawnPowerup();
      this.powerupTimer = TUNE.powerupEverySec * (0.8 + this.rng() * 0.5);
    }

    for (const l of this.letters) {
      l.x -= TUNE.letterDrift * spec.speed * f * dt;
      l.bob += dt * 3;
      l.y += l.vy * dt + Math.sin(l.bob) * 12 * dt;
    }
    this.letters = this.letters.filter((l) => l.x > -40 && !l.got);

    for (const h of this.hawks) {
      h.x += h.vx * f * dt;
      h.phase += dt * 4;
      h.y = h.baseY + Math.sin(h.phase) * 36;
    }
    this.hawks = this.hawks.filter((h) => h.x > -60);

    for (const s of this.smokes) {
      s.y -= TUNE.smokeRise * dt;
      s.x += s.drift * dt;
      s.r += 6 * dt;
    }
    this.smokes = this.smokes.filter((s) => s.y > 40 && s.r < 46);

    for (const p of this.powerups) {
      p.x -= 60 * f * dt;
      p.bob += dt * 3;
    }
    this.powerups = this.powerups.filter((p) => p.x > -40);

    for (const fl of this.floaters) { fl.y -= 42 * dt; fl.life -= dt; }
    this.floaters = this.floaters.filter((fl) => fl.life > 0);

    for (const b of this.buildings) for (const w of b.windows) {
      if (w.cool > 0) w.cool -= dt;
    }
  }

  // ---- collisions: each returns what main.js needs to score ----

  /** Letters Pip touches. Returns how many were collected. */
  collectLetters(pigeon) {
    let n = 0;
    for (const l of this.letters) {
      if (!l.got && dist(pigeon.x, pigeon.y, l.x, l.y) < pigeon.r + 16) {
        l.got = true;
        n++;
      }
    }
    return n;
  }

  /** True when Pip flies through the lit window while carrying a letter. */
  tryDeliver(pigeon) {
    const win = this.activeWindow();
    if (!win || pigeon.carrying < 1) return null;
    if (dist(pigeon.x, pigeon.y, win.x, win.y) < pigeon.r + 26) {
      win.w.lit = false;
      win.w.cool = 1;
      return win;
    }
    return null;
  }

  /** A hawk or smoke puff that hits Pip (null when invincible/shielded). */
  hitThreat(pigeon) {
    if (pigeon.invincible > 0) return null;
    for (const h of this.hawks) {
      if (dist(pigeon.x, pigeon.y, h.x, h.y) < pigeon.r + 14) return { kind: 'hawk', x: h.x, y: h.y };
    }
    for (const s of this.smokes) {
      if (dist(pigeon.x, pigeon.y, s.x, s.y) < pigeon.r + s.r * 0.55) return { kind: 'smoke', x: s.x, y: s.y };
    }
    return null;
  }

  /** Hawks that just flashed past Pip: pay the near-miss bonus once each. */
  nearMisses(pigeon) {
    let n = 0;
    for (const h of this.hawks) {
      if (!h.scored && h.x < pigeon.x - 10 && Math.abs(h.y - pigeon.y) < TUNE.nearMissDist) {
        h.scored = true;
        n++;
      }
    }
    return n;
  }

  collectPowerups(pigeon) {
    const got = [];
    this.powerups = this.powerups.filter((p) => {
      if (dist(pigeon.x, pigeon.y, p.x, p.y + Math.sin(p.bob) * 6) < pigeon.r + 16) {
        got.push(p.kind);
        return false;
      }
      return true;
    });
    return got;
  }

  // ---- drawing ----

  drawSky(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
    g.addColorStop(0, COLORS.skyTop);
    g.addColorStop(0.55, COLORS.skyMid);
    g.addColorStop(1, COLORS.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);

    // Sun, top right, with a soft halo.
    ctx.fillStyle = COLORS.sunCore;
    ctx.beginPath(); ctx.arc(856, 74, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.sun;
    ctx.beginPath(); ctx.arc(856, 74, 38, 0, Math.PI * 2); ctx.fill();

    // Drifting clouds.
    ctx.fillStyle = COLORS.cloud;
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 230 + this.time * (8 + i * 3)) % (VIEW.w + 260)) - 130;
      const cy = 46 + i * 34;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34, cy + 6, 38, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCity(ctx) {
    for (const b of this.buildings) {
      const top = VIEW.h - b.h;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, top, b.w, b.h);
      ctx.fillStyle = COLORS.buildingShade;
      ctx.fillRect(b.x, top, b.w, 6);
      // Chimney on some roofs.
      if (b.w > 90) {
        ctx.fillStyle = 'rgba(22,50,79,0.55)';
        ctx.fillRect(b.x + b.w - 26, top - 18, 16, 18);
      }
      for (const w of b.windows) {
        const wx = b.x + w.dx;
        const wy = top + w.dy;
        if (w.lit) {
          // The delivery target pulses gold — impossible to miss.
          const pulse = 0.65 + 0.35 * Math.sin(this.time * 6);
          ctx.fillStyle = `rgba(255,217,59,${0.35 * pulse})`;
          ctx.fillRect(wx - 7, wy - 7, 36, 34);
          ctx.fillStyle = COLORS.windowLit;
          ctx.fillRect(wx, wy, 22, 20);
          ctx.fillStyle = '#fff3b0';
          ctx.fillRect(wx + 4, wy + 4, 14, 12);
        } else {
          ctx.fillStyle = COLORS.windowDark;
          ctx.fillRect(wx, wy, 22, 20);
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          ctx.fillRect(wx, wy, 22, 4);
        }
      }
    }
    // Street line.
    ctx.fillStyle = 'rgba(22,50,79,0.25)';
    ctx.fillRect(0, VIEW.h - 8, VIEW.w, 8);
  }

  drawEntities(ctx) {
    // Letters: white envelopes, red seal, gently bobbing.
    for (const l of this.letters) {
      const y = l.y + Math.sin(l.bob) * 5;
      ctx.save();
      ctx.translate(l.x, y);
      ctx.rotate(Math.sin(l.bob * 0.7) * 0.12);
      ctx.fillStyle = COLORS.letter;
      ctx.fillRect(-13, -8, 26, 16);
      ctx.strokeStyle = COLORS.letterSeal;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-13, -8, 26, 16);
      ctx.beginPath(); ctx.moveTo(-13, -8); ctx.lineTo(0, 2); ctx.lineTo(13, -8); ctx.stroke();
      ctx.fillStyle = COLORS.letterSeal;
      ctx.beginPath(); ctx.arc(0, 1, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Smoke puffs.
    for (const s of this.smokes) {
      ctx.fillStyle = 'rgba(154,165,177,0.75)';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(s.x - s.r * 0.3, s.y - s.r * 0.3, s.r * 0.55, 0, Math.PI * 2); ctx.fill();
    }

    // Hawks: dark, angular, unmistakable against the light sky.
    for (const h of this.hawks) {
      ctx.save();
      ctx.translate(h.x, h.y);
      const flap = Math.sin(h.phase * 2) * 0.5;
      ctx.fillStyle = COLORS.hawk;
      ctx.beginPath(); ctx.ellipse(0, 0, 20, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.hawkWing;
      ctx.beginPath();
      ctx.moveTo(-4, -2); ctx.lineTo(-16, -16 - flap * 10); ctx.lineTo(4, -6); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-2, 3); ctx.lineTo(-14, 14 + flap * 8); ctx.lineTo(6, 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = COLORS.hawk;
      ctx.beginPath(); ctx.moveTo(-18, -1); ctx.lineTo(-30, -6); ctx.lineTo(-30, 5); ctx.lineTo(-18, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd93b';
      ctx.beginPath(); ctx.arc(-20, -2, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Power-ups, each with its own bright shape.
    for (const p of this.powerups) {
      const y = p.y + Math.sin(p.bob) * 6;
      ctx.save();
      ctx.translate(p.x, y);
      if (p.kind === 'seed') {
        ctx.fillStyle = COLORS.seed;
        ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#7a5c00';
        ctx.beginPath(); ctx.ellipse(0, 0, 4, 7, 0.5, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'feather') {
        ctx.fillStyle = COLORS.feather;
        ctx.beginPath(); ctx.ellipse(0, 0, 7, 14, 0.6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-4, -10); ctx.lineTo(6, 12); ctx.stroke();
      } else {
        ctx.fillStyle = COLORS.heart;
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.bezierCurveTo(-14, -2, -9, -12, 0, -5);
        ctx.bezierCurveTo(9, -12, 14, -2, 0, 10);
        ctx.fill();
      }
      ctx.restore();
    }

    // Score popups.
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    for (const fl of this.floaters) {
      ctx.globalAlpha = Math.max(0, fl.life);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
  }
}
