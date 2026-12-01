// Pip's Last Round — the game itself.
// One clear job: the state machine (title / playing / paused / over),
// the loop, input, scoring and saving. The world, the bird, the sounds
// and the screens each live in their own file.

import { COLORS, STORE, TUNE, VIEW, WAVES } from './config.js';
import { Sfx } from './audio.js';
import { Pigeon } from './pigeon.js';
import { World } from './world.js';
import { drawBanner, drawGameOver, drawHUD, drawPaused, drawTitle } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const DEMO = params.get('demo'); // title | play | deliver | over — staged scenes for screenshots

function loadNum(key, fallback) {
  try {
    const v = Number(localStorage.getItem(key));
    return Number.isFinite(v) && v >= 0 ? v : fallback;
  } catch {
    return fallback;
  }
}
function saveNum(key, v) {
  try { localStorage.setItem(key, String(v)); } catch { /* private mode: play on */ }
}

class Game {
  constructor() {
    this.sfx = new Sfx();
    this.pigeon = new Pigeon();
    this.world = new World(DEMO ? 20261201 : (Date.now() % 100000));
    this.state = 'title'; // title | playing | paused | over
    this.score = 0;
    this.best = loadNum(STORE.best, 0);
    this.unlocked = Math.max(1, Math.min(6, loadNum(STORE.unlocked, 1)));
    this.totalDelivered = loadNum(STORE.deliveries, 0);
    this.lives = TUNE.startLives;
    this.wave = 1;
    this.delivered = 0; // deliveries this wave
    this.combo = 0;
    this.wavesCleared = 0;
    this.banner = null; // {title, sub, until}
    this.keys = { left: false, right: false, up: false, down: false };
    this.mouse = { x: VIEW.w / 2, y: VIEW.h / 2, active: false };
    this.last = performance.now();
    this.selectedWave = 1;
    this.buttons = this.levelButtons();
    if (DEMO) this.stageDemo();
  }

  levelButtons() {
    const labels = WAVES.map((w, i) => ({ label: `${i + 1} · ${w.name}`, sub: `Wave ${i + 1} — ${w.quota} deliveries`, locked: i + 1 > this.unlocked }));
    // Two rows of three: six wide buttons never fit one 960px row.
    const bw = 260, bh = 52, gap = 12, cols = 3;
    const rowW = cols * bw + (cols - 1) * gap;
    const x0 = (VIEW.w - rowW) / 2;
    return labels.map((l, i) => ({
      ...l,
      x: x0 + (i % cols) * (bw + gap),
      y: 322 + Math.floor(i / cols) * (bh + gap),
      w: bw, h: bh, active: i + 1 === this.selectedWave,
    }));
  }

  get quota() {
    return WAVES[Math.min(this.wave - 1, WAVES.length - 1)].quota;
  }

  startWave(n) {
    this.wave = n;
    this.selectedWave = n;
    this.delivered = 0;
    this.combo = 0;
    this.pigeon.reset();
    this.world = new World(1000 + n * 77);
    this.world.lightWindow();
    this.showBanner(`WAVE ${n}`, `${WAVES[Math.min(n - 1, WAVES.length - 1)].name} — deliver ${this.quota} letters`);
    this.state = 'playing';
  }

  startGame() {
    this.score = 0;
    this.lives = TUNE.startLives;
    this.wavesCleared = 0;
    this.totalDelivered = loadNum(STORE.deliveries, 0);
    this.startWave(this.selectedWave);
  }

  showBanner(title, sub, sec = 2.2) {
    this.banner = { title, sub, until: performance.now() + sec * 1000 };
  }

  gameOver() {
    this.state = 'over';
    this.isBest = this.score > this.best && this.score > 0;
    if (this.isBest) { this.best = this.score; saveNum(STORE.best, this.best); }
    saveNum(STORE.deliveries, this.totalDelivered);
    this.sfx.gameOver();
  }

  loseLife(x, y) {
    if (this.pigeon.shield > 0) {
      // The golden seed eats the hit instead.
      this.pigeon.shield = 0;
      this.pigeon.invincible = TUNE.invincibleSec;
      this.world.floater(x, y - 24, 'SHIELD!', '#b8860b');
      this.sfx.hit();
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.pigeon.invincible = TUNE.invincibleSec;
    this.pigeon.carrying = 0;
    this.world.floater(x, y - 24, 'OUCH!', '#e63946');
    this.sfx.hit();
    if (this.lives <= 0) this.gameOver();
  }

  update(dt) {
    if (this.state !== 'playing') return;
    const slowmo = this.pigeon.slowmo > 0;
    this.pigeon.update(dt, this.keys, this.mouse.active ? this.mouse : null);
    this.world.update(dt, this.wave, this.pigeon.slowmo);

    // Letters.
    const got = this.world.collectLetters(this.pigeon);
    if (got > 0 && this.pigeon.carrying < TUNE.carryMax) {
      const take = Math.min(got, TUNE.carryMax - this.pigeon.carrying);
      this.pigeon.carrying += take;
      this.score += TUNE.letterScore * take;
      this.sfx.collect();
      this.world.floater(this.pigeon.x, this.pigeon.y - 30, `+${TUNE.letterScore * take}`);
    }

    // Deliveries through the lit window.
    const win = this.world.tryDeliver(this.pigeon);
    if (win) {
      this.combo += 1;
      this.delivered += 1;
      this.totalDelivered += 1;
      this.pigeon.carrying -= 1;
      const pts = TUNE.deliverBase * this.combo;
      this.score += pts;
      this.world.floater(win.x, win.y - 30, `+${pts} DELIVERED!`, '#b8860b');
      this.sfx.deliver(this.combo);
      if (this.delivered >= this.quota) {
        const bonus = TUNE.waveBonus * this.wave;
        this.score += bonus;
        this.wavesCleared += 1;
        this.sfx.waveClear();
        if (this.wave >= this.unlocked && this.unlocked < 6) {
          this.unlocked = this.wave + 1;
          saveNum(STORE.unlocked, this.unlocked);
          this.buttons = this.levelButtons();
        }
        const next = this.wave + 1;
        this.showBanner('WAVE CLEAR!', `Bonus +${bonus} — on to wave ${next}`);
        // Short breather, then the next wave starts.
        this.state = 'banner';
        this.bannerUntil = performance.now() + 1800;
        this.nextWave = next;
      } else {
        this.world.lightWindow();
      }
    }

    // Near misses pay for nerve.
    const nm = this.world.nearMisses(this.pigeon);
    if (nm > 0) {
      this.score += TUNE.nearMissScore * nm;
      this.world.floater(this.pigeon.x, this.pigeon.y - 30, `CLOSE! +${TUNE.nearMissScore * nm}`, '#4cc9f0');
      this.sfx.nearMiss();
    }

    // Threats.
    const hit = this.world.hitThreat(this.pigeon);
    if (hit) this.loseLife(hit.x, hit.y);

    // Power-ups.
    for (const kind of this.world.collectPowerups(this.pigeon)) {
      if (kind === 'seed') { this.pigeon.shield = TUNE.shieldSec; this.world.floater(this.pigeon.x, this.pigeon.y - 30, 'SHIELD!', '#b8860b'); }
      if (kind === 'feather') { this.pigeon.slowmo = TUNE.slowmoSec; this.world.floater(this.pigeon.x, this.pigeon.y - 30, 'SLOW-MO!', '#4cc9f0'); }
      if (kind === 'heart' && this.lives < TUNE.maxLives) { this.lives += 1; this.world.floater(this.pigeon.x, this.pigeon.y - 30, '+1 LIFE!', '#ef476f'); }
      this.sfx.powerup();
    }
  }

  draw() {
    this.world.drawSky(ctx);
    this.world.drawCity(ctx);
    if (this.state === 'title') {
      this.pigeon.draw(ctx);
      this.world.drawEntities(ctx);
      drawTitle(ctx, { best: this.best }, this.buttons);
      return;
    }
    this.world.drawEntities(ctx);
    this.pigeon.draw(ctx);
    drawHUD(ctx, {
      score: this.score, lives: this.lives, maxLives: TUNE.maxLives,
      wave: this.wave, delivered: this.delivered, quota: this.quota,
      carrying: this.pigeon.carrying, combo: this.combo, best: this.best,
      shield: this.pigeon.shield, slowmo: this.pigeon.slowmo,
    });
    if (this.banner && performance.now() < this.banner.until) {
      drawBanner(ctx, this.banner.title, this.banner.sub);
    }
    if (this.state === 'over') drawGameOver(ctx, {
      score: this.score, best: this.best, isBest: this.isBest,
      wavesCleared: this.wavesCleared, totalDelivered: this.totalDelivered,
    });
    if (this.state === 'paused') drawPaused(ctx);
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.state === 'banner' && now >= this.bannerUntil) {
      this.startWave(this.nextWave);
    } else {
      this.update(dt);
    }
    // The world still drifts behind the title and game-over screens.
    if (this.state === 'title' || this.state === 'over') this.world.update(dt * 0.3, 1, 0);
    this.draw();
    requestAnimationFrame((t) => this.frame(t));
  }

  // ---- staged scenes for screenshots: real renders of the same code ----

  stageDemo() {
    // Staged scenes freeze random spawning (world.demo) so the shot is
    // the scene that was staged, not a hawk that wandered in.
    this.world.demo = true;
    if (DEMO === 'title') {
      this.state = 'title';
      return;
    }
    if (DEMO === 'over') {
      this.state = 'over';
      this.score = 4850;
      this.best = 4850;
      this.isBest = true;
      this.wavesCleared = 2;
      this.totalDelivered = 11;
      this.lives = 0;
      return;
    }
    // play / deliver: a live mid-wave scene. The hawks start far to the
    // right so the staged pigeon is still flying, unhit, when the shot
    // is taken a few seconds in.
    this.state = 'playing';
    this.score = DEMO === 'deliver' ? 1750 : 1250;
    this.best = 4850;
    this.wave = DEMO === 'deliver' ? 2 : 1;
    this.delivered = DEMO === 'deliver' ? 3 : 1;
    this.combo = DEMO === 'deliver' ? 3 : 1;
    this.lives = 3;
    this.pigeon.x = DEMO === 'deliver' ? 520 : 300;
    this.pigeon.y = 260;
    this.pigeon.carrying = 2;
    this.world.letters = [
      { x: 620, y: 150, vy: 0, bob: 0.5, got: false },
      { x: 760, y: 320, vy: 0, bob: 2.1, got: false },
      { x: 420, y: 130, vy: 0, bob: 1.2, got: false },
    ];
    this.world.hawks = [
      { x: 980, y: 180, baseY: 180, vx: -120, phase: 0.8, scored: false },
      { x: 1080, y: 360, baseY: 360, vx: -110, phase: 2.4, scored: false },
    ];
    this.world.powerups = [
      { kind: 'seed', x: 700, y: 200, bob: 0.3 },
    ];
    if (DEMO === 'deliver') {
      const win = this.world.activeWindow() || this.world.lightWindow();
      this.pigeon.x = win.x - 44;
      this.pigeon.y = win.y;
      // Park the staged hawks far above and below the delivery window,
      // drifting slowly, so the shot shows the delivery — not a mid-air
      // collision with the pigeon parked at the window.
      const clampY = (y) => Math.max(90, Math.min(430, y));
      this.world.hawks = [
        { x: 1000, y: clampY(win.y + 170), baseY: clampY(win.y + 170), vx: -40, phase: 0.8, scored: true },
        { x: 1080, y: clampY(win.y - 170), baseY: clampY(win.y - 170), vx: -40, phase: 2.4, scored: true },
      ];
      // A floater that outlives the screenshot wait, so the delivery
      // reads in the shot instead of fading after a second.
      this.world.floaters.push({ x: win.x, y: win.y - 34, text: '+750 DELIVERED!', color: '#b8860b', life: 60 });
    } else {
      this.world.lightWindow();
    }
  }
}

const game = new Game();

// ---- input: keyboard + mouse, answering in the same frame ----

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
};

window.addEventListener('keydown', (e) => {
  game.sfx.unlock();
  if (e.code === 'Space') {
    e.preventDefault();
    if (game.state === 'playing') game.pigeon.flap(game.sfx);
    else if (game.state === 'title') game.startGame();
    else if (game.state === 'over') game.startGame();
    return;
  }
  if (e.code === 'Enter') {
    if (game.state === 'title' || game.state === 'over') game.startGame();
    return;
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (game.state === 'playing') game.state = 'paused';
    else if (game.state === 'paused') game.state = 'playing';
    return;
  }
  if (e.code === 'KeyM') { game.sfx.muted = !game.sfx.muted; return; }
  if (e.code === 'KeyR' && game.state === 'over') { game.startGame(); return; }
  const dir = KEYMAP[e.code];
  if (dir) {
    game.keys[dir] = true;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  }
});
window.addEventListener('keyup', (e) => {
  const dir = KEYMAP[e.code];
  if (dir) game.keys[dir] = false;
});

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (VIEW.w / r.width), y: (e.clientY - r.top) * (VIEW.h / r.height) };
}
canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  game.mouse.x = p.x;
  game.mouse.y = p.y;
  game.mouse.active = true;
});
canvas.addEventListener('mousedown', (e) => {
  game.sfx.unlock();
  const p = canvasPos(e);
  if (game.state === 'title') {
    // Level select first; anywhere else starts the selected wave.
    for (const b of game.buttons) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        if (!b.locked) {
          game.selectedWave = Number(b.label.split(' ')[0]);
          game.buttons = game.levelButtons();
          game.sfx.click();
        }
        return;
      }
    }
    game.startGame();
  } else if (game.state === 'over') {
    game.startGame();
  } else if (game.state === 'playing') {
    game.pigeon.flap(game.sfx);
  }
});

// Expose the game for play-testing and screenshots.
window.__game = game;
requestAnimationFrame((t) => game.frame(t));
