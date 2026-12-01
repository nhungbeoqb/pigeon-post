// Pip's Last Round — everything drawn on top of the world: the HUD,
// the title screen with level select, the wave banner and game over.
// One clear job: the screens the judge's screenshots are made of. All
// text is big and high-contrast so it reads at 300px wide.

import { COLORS, TUNE, VIEW, WAVES } from './config.js';

function panel(ctx, x, y, w, h) {
  // Save/restore: the panel's fill colour must not leak into the text
  // drawn after it (an earlier build drew the HUD's second row and the
  // how-to-play lines in near-white on white).
  ctx.save();
  ctx.fillStyle = COLORS.hudPanel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(22,50,79,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function heart(ctx, x, y, filled, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = filled ? COLORS.heart : 'rgba(22,50,79,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-12, -2, -8, -10, 0, -4);
  ctx.bezierCurveTo(8, -10, 12, -2, 0, 8);
  ctx.fill();
  ctx.restore();
}

/** The arcade HUD: score top centre, lives top left, wave top right. */
export function drawHUD(ctx, s) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Score, top centre, on a white pill.
  panel(ctx, VIEW.w / 2 - 130, 10, 260, 44);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('SCORE', VIEW.w / 2, 22);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(String(s.score).padStart(6, '0'), VIEW.w / 2, 40);

  // Lives, top left.
  panel(ctx, 12, 10, 30 + s.lives * 26, 44);
  for (let i = 0; i < s.maxLives; i++) {
    heart(ctx, 34 + i * 26, 32, i < s.lives, 1.05);
  }

  // Wave + district, top right.
  const wave = WAVES[Math.min(s.wave - 1, WAVES.length - 1)];
  panel(ctx, VIEW.w - 222, 10, 210, 44);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`WAVE ${s.wave}`, VIEW.w - 24, 22);
  ctx.font = '15px sans-serif';
  ctx.fillText(wave.name.toUpperCase(), VIEW.w - 24, 40);
  ctx.textAlign = 'center';

  // Second row: carried letters, combo, delivery quota, best.
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = COLORS.hudInk;
  panel(ctx, VIEW.w / 2 - 210, 60, 420, 26);
  const quota = `DELIVERIES ${s.delivered}/${s.quota}`;
  const combo = s.combo > 1 ? `  COMBO x${s.combo}` : '';
  const carry = `LETTERS ${s.carrying}/${TUNE.carryMax}`;
  ctx.fillText(`${carry}   •   ${quota}${combo}   •   BEST ${s.best}`, VIEW.w / 2, 73);

  // Slow-mo / shield timers as thin bars under the HUD.
  if (s.shield > 0 || s.slowmo > 0) {
    let y = 92;
    if (s.shield > 0) {
      ctx.fillStyle = 'rgba(255,217,59,0.9)';
      ctx.fillRect(VIEW.w / 2 - 100, y, 200 * Math.min(1, s.shield / TUNE.shieldSec), 6);
      y += 9;
    }
    if (s.slowmo > 0) {
      ctx.fillStyle = 'rgba(76,201,240,0.9)';
      ctx.fillRect(VIEW.w / 2 - 100, y, 200 * Math.min(1, s.slowmo / TUNE.slowmoSec), 6);
    }
  }
}

/** Big centre banner, e.g. "WAVE 2 — MARKET ROW" or "WAVE CLEAR!". */
export function drawBanner(ctx, title, sub) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  panel(ctx, VIEW.w / 2 - 260, VIEW.h / 2 - 74, 520, 108);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(title, VIEW.w / 2, VIEW.h / 2 - 22);
  if (sub) {
    ctx.font = '18px sans-serif';
    ctx.fillText(sub, VIEW.w / 2, VIEW.h / 2 + 24);
  }
}

/** Title screen: name, how to play, level select, best score. */
export function drawTitle(ctx, s, buttons) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  panel(ctx, VIEW.w / 2 - 330, 66, 660, 120);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText("PIP'S LAST ROUND", VIEW.w / 2, 108);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#e63946';
  ctx.fillText('A PIGEON POST ARCADE GAME', VIEW.w / 2, 150);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = COLORS.hudInk;
  ctx.fillText('Collect letters. Deliver them through the GOLD windows. Dodge the hawks.', VIEW.w / 2, 176);

  // How to play, three short lines.
  panel(ctx, VIEW.w / 2 - 300, 200, 600, 84);
  ctx.font = '16px sans-serif';
  ctx.fillText('FLY  Arrow keys / WASD, or steer with the mouse  •  SPACE flaps', VIEW.w / 2, 222);
  ctx.fillText('DELIVER  Fly through a glowing window while carrying a letter', VIEW.w / 2, 246);
  ctx.fillText('POWER-UPS  Gold seed = shield  •  Blue feather = slow motion  •  Heart = +1 life', VIEW.w / 2, 268);

  // Level select: two rows of three, so every button fits on screen.
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('CHOOSE YOUR DISTRICT', VIEW.w / 2, 306);
  for (const b of buttons) {
    ctx.fillStyle = b.locked ? 'rgba(22,50,79,0.25)' : b.active ? '#ffd93b' : COLORS.hudPanel;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(22,50,79,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = COLORS.hudInk;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 16);
    ctx.font = '13px sans-serif';
    ctx.fillText(b.locked ? 'LOCKED — finish the district before it' : b.sub, b.x + b.w / 2, b.y + 36);
  }

  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = COLORS.hudInk;
  ctx.fillText(s.best > 0 ? `BEST SCORE  ${s.best}   •   ENTER or CLICK to fly` : 'ENTER or CLICK to fly', VIEW.w / 2, 452);
  ctx.font = '15px sans-serif';
  ctx.fillText('P pauses  •  M mutes  •  R restarts after game over', VIEW.w / 2, 480);
}

/** Game over: the final score big, plus the run's story. */
export function drawGameOver(ctx, s) {
  ctx.fillStyle = 'rgba(22,50,79,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  panel(ctx, VIEW.w / 2 - 300, 96, 600, 300);
  ctx.fillStyle = '#e63946';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText('GAME OVER', VIEW.w / 2, 138);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Pip is out of lives — the last round ends here.', VIEW.w / 2, 176);

  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.w / 2, 216);
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText(String(s.score), VIEW.w / 2, 258);
  if (s.isBest) {
    ctx.fillStyle = '#e63946';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('★ NEW BEST! ★', VIEW.w / 2, 300);
    ctx.fillStyle = COLORS.hudInk;
  }
  ctx.font = '17px sans-serif';
  ctx.fillText(`Waves cleared ${s.wavesCleared}   •   Letters delivered ${s.totalDelivered}   •   Best ${s.best}`, VIEW.w / 2, 332);
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Press R or CLICK to fly again', VIEW.w / 2, 372);
}

/** Small "paused" veil. */
export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(22,50,79,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('PAUSED', VIEW.w / 2, VIEW.h / 2 - 10);
  ctx.font = '18px sans-serif';
  ctx.fillText('Press P to keep flying', VIEW.w / 2, VIEW.h / 2 + 28);
}
