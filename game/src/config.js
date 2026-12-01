// Pip's Last Round — tuning, waves and palette.
// One clear job: every number the game balances on lives here, so a
// difficulty tweak never touches the physics or the drawing code.

export const VIEW = { w: 960, h: 540 };

// Bright, high-contrast palette: the whole game reads at thumbnail size,
// so the sky is light, the threats are dark, and the goals glow gold.
export const COLORS = {
  skyTop: '#5fb7f2',
  skyMid: '#a5dcf7',
  skyLow: '#ffe9a8',
  sun: '#ffd93b',
  sunCore: '#fff3b0',
  cloud: '#ffffff',
  // Buildings are pastel blocks; their windows are the delivery targets.
  buildings: ['#ff9db1', '#7fd8c9', '#ffc46b', '#b39ddb', '#8ec9f0', '#ffb08a'],
  buildingShade: 'rgba(0,0,0,0.12)',
  windowDark: '#3d5a80',
  windowLit: '#ffd93b',
  windowGlow: 'rgba(255,217,59,0.55)',
  pigeonBody: '#f4f6f8',
  pigeonWing: '#c9d4dd',
  pigeonHead: '#8d99ae',
  pigeonBeak: '#ff9f1c',
  hawk: '#3a2e39',
  hawkWing: '#241d24',
  smoke: '#9aa5b1',
  letter: '#ffffff',
  letterSeal: '#e63946',
  seed: '#ffd93b',
  feather: '#4cc9f0',
  heart: '#ef476f',
  hudInk: '#16324f',
  hudPanel: 'rgba(255,255,255,0.82)',
  banner: '#16324f',
};

// Six districts, one wave each. After the sixth the city loops with the
// difficulty still climbing, so a great run never hits a dead end.
export const WAVES = [
  { name: 'Pigeon Square', speed: 1.0, hawks: 1, smoke: 2, quota: 4, letters: 5 },
  { name: 'Market Row', speed: 1.12, hawks: 2, smoke: 3, quota: 5, letters: 6 },
  { name: 'Canal Side', speed: 1.24, hawks: 2, smoke: 4, quota: 5, letters: 6 },
  { name: 'Old Town', speed: 1.38, hawks: 3, smoke: 4, quota: 6, letters: 7 },
  { name: 'Rooftop Run', speed: 1.52, hawks: 4, smoke: 5, quota: 6, letters: 7 },
  { name: 'The High Roost', speed: 1.68, hawks: 5, smoke: 6, quota: 7, letters: 8 },
];

// Tuning for the player, the scoring and the threats.
export const TUNE = {
  pigeonRadius: 16,
  accel: 1500, // px/s^2 while a direction key is held
  maxSpeed: 330, // px/s
  drag: 0.9, // velocity retained per frame at 60fps
  flapBoost: -260, // px/s vertical kick from Space
  mouseSteer: 6.5, // how hard the pigeon chases the pointer
  carryMax: 3, // letters Pip can hold at once
  letterScore: 100,
  deliverBase: 250, // x combo multiplier
  waveBonus: 500, // x wave number on clearing a wave
  nearMissScore: 50,
  nearMissDist: 54,
  startLives: 3,
  maxLives: 5,
  invincibleSec: 1.6, // after a hit
  shieldSec: 8,
  slowmoSec: 5,
  slowmoFactor: 0.45,
  hawkSpeed: 150,
  smokeRise: 34,
  letterDrift: 46,
  powerupEverySec: 14, // a power-up drifts in about this often
};

// localStorage keys for the persistent record.
export const STORE = {
  best: 'pips-last-round.best',
  unlocked: 'pips-last-round.unlocked',
  deliveries: 'pips-last-round.deliveries',
};
