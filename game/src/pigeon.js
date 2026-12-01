// Pip's Last Round — Pip, the pigeon you fly.
// One clear job: movement (keys, mouse, flap) and drawing the bird.
// Nothing here knows about waves, hawks or the score.

import { COLORS, TUNE, VIEW } from './config.js';

export class Pigeon {
  constructor() {
    this.reset();
    this.flapPhase = 0;
    this.tilt = 0;
  }

  reset() {
    this.x = 150;
    this.y = VIEW.h * 0.45;
    this.vx = 0;
    this.vy = 0;
    this.invincible = 0; // seconds of post-hit blink
    this.shield = 0; // seconds of golden-seed shield left
    this.slowmo = 0; // seconds of feather slow-motion left
    this.carrying = 0; // letters held (max TUNE.carryMax)
    this.dead = false;
  }

  get r() { return TUNE.pigeonRadius; }

  flap(sfx) {
    this.vy = TUNE.flapBoost;
    if (sfx) sfx.flap();
  }

  /** keys: {left,right,up,down}; mouse: {x,y,active} or null. dt in seconds. */
  update(dt, keys, mouse) {
    if (keys.left) this.vx -= TUNE.accel * dt;
    if (keys.right) this.vx += TUNE.accel * dt;
    if (keys.up) this.vy -= TUNE.accel * dt;
    if (keys.down) this.vy += TUNE.accel * dt;

    if (mouse && mouse.active) {
      // The bird chases the pointer gently; keys always win a tug-of-war.
      this.vx += (mouse.x - this.x) * TUNE.mouseSteer * dt * 10;
      this.vy += (mouse.y - this.y) * TUNE.mouseSteer * dt * 10;
    }

    const sp = Math.hypot(this.vx, this.vy);
    if (sp > TUNE.maxSpeed) {
      this.vx = (this.vx / sp) * TUNE.maxSpeed;
      this.vy = (this.vy / sp) * TUNE.maxSpeed;
    }
    const drag = Math.pow(TUNE.drag, dt * 60);
    this.vx *= drag;
    this.vy *= drag;

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Pip stays on screen; the city skyline is the floor.
    this.x = Math.max(this.r, Math.min(VIEW.w - this.r, this.x));
    this.y = Math.max(this.r + 44, Math.min(VIEW.h - 96 - this.r, this.y));

    this.tilt = Math.max(-0.45, Math.min(0.45, this.vy / 700));
    this.flapPhase += dt * (6 + Math.abs(this.vy) / 60);
    if (this.invincible > 0) this.invincible -= dt;
    if (this.shield > 0) this.shield -= dt;
    if (this.slowmo > 0) this.slowmo -= dt;
  }

  draw(ctx) {
    if (this.invincible > 0 && Math.floor(this.invincible * 12) % 2 === 0) return; // post-hit blink
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);

    // Shield ring, bright gold so the protection reads at a glance.
    if (this.shield > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, this.r + 9, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,217,59,0.9)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Tail.
    ctx.fillStyle = COLORS.pigeonHead;
    ctx.beginPath();
    ctx.moveTo(-14, -2); ctx.lineTo(-30, -9); ctx.lineTo(-30, 7); ctx.lineTo(-14, 5);
    ctx.closePath(); ctx.fill();

    // Body.
    ctx.fillStyle = COLORS.pigeonBody;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(22,50,79,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Wing, flapping.
    const lift = Math.sin(this.flapPhase) * 7;
    ctx.fillStyle = COLORS.pigeonWing;
    ctx.beginPath();
    ctx.ellipse(-3, -4 - lift * 0.4, 12, 6 - lift * 0.25, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Head + beak + eye.
    ctx.fillStyle = COLORS.pigeonHead;
    ctx.beginPath(); ctx.arc(14, -8, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.pigeonBeak;
    ctx.beginPath(); ctx.moveTo(21, -10); ctx.lineTo(30, -7); ctx.lineTo(21, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#16324f';
    ctx.beginPath(); ctx.arc(16, -10, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(17, -11, 0.9, 0, Math.PI * 2); ctx.fill();

    // Carried letters ride under the wing, fanned so the count is visible.
    for (let i = 0; i < this.carrying; i++) {
      ctx.save();
      ctx.translate(-6 - i * 3, 10 + i * 2);
      ctx.rotate(0.15 * i);
      ctx.fillStyle = COLORS.letter;
      ctx.fillRect(-7, -4, 14, 9);
      ctx.strokeStyle = COLORS.letterSeal;
      ctx.lineWidth = 1;
      ctx.strokeRect(-7, -4, 14, 9);
      ctx.beginPath(); ctx.moveTo(-7, -4); ctx.lineTo(0, 1); ctx.lineTo(7, -4); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}
