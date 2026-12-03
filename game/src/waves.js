// PHAROS BREACH waves — the five named storm waves, spawn tables, Dreadnought phase.
import { VIEW_W, VIEW_H, TOWER, WAVE_NAMES } from './config.js';

export const ENEMY_STATS = {
  skiff: { hp: 30, speed: 62, r: 24, score: 100 },
  barge: { hp: 170, speed: 30, r: 36, score: 220 },
  eel: { hp: 55, speed: 74, r: 20, score: 180 },
  hulk: { hp: 130, speed: 22, r: 33, score: 260 },
  minelayer: { hp: 95, speed: 48, r: 26, score: 240 },
  shieldfrigate: { hp: 260, speed: 34, r: 33, score: 340 },
  tentacle: { hp: 120, speed: 0, r: 27, score: 300 },
  dreadnought: { hp: 950, speed: 13, r: 68, score: 1500 },
};

export function spawnWaveEnemy(w, type) {
  const side = Math.floor(w.rng() * 4);
  let x, y;
  if (type === 'tentacle') {
    const a = w.rng() * Math.PI * 2;
    x = TOWER.x + Math.cos(a) * 118; y = TOWER.y + Math.sin(a) * 118;
  } else if (side === 0) { x = -40; y = 90 + w.rng() * (VIEW_H - 160); }
  else if (side === 1) { x = VIEW_W + 40; y = 90 + w.rng() * (VIEW_H - 160); }
  else if (side === 2) { x = 80 + w.rng() * (VIEW_W - 160); y = -40; }
  else { x = 80 + w.rng() * (VIEW_W - 160); y = VIEW_H + 40; }
  const st = ENEMY_STATS[type];
  w.enemies.push({
    type, x, y, vx: 0, vy: 0, hp: st.hp * (1 + (w.wave - 1) * 0.14), maxHp: st.hp * (1 + (w.wave - 1) * 0.14),
    r: st.r, speed: st.speed * (0.9 + w.rng() * 0.25), revealed: false, hitFlash: 0, dashT: 0,
    shootT: 2 + w.rng() * 2, crushT: 8, wake: [], seed: w.rng() * 100, dead: false, anchored: false, age: 0, mineT: 1.6 + w.rng() * 1.4, shieldA: w.rng() * 6.28,
  });
}
export function waveBudgetFor(w) {
  const table = [
    ['skiff', 'skiff', 'barge', 'skiff', 'barge', 'skiff'],
    ['skiff', 'eel', 'barge', 'minelayer', 'skiff', 'eel', 'barge', 'skiff'],
    ['skiff', 'hulk', 'eel', 'barge', 'minelayer', 'shieldfrigate', 'skiff', 'hulk', 'eel', 'barge'],
    ['eel', 'tentacle', 'barge', 'hulk', 'minelayer', 'shieldfrigate', 'skiff', 'tentacle', 'eel', 'barge', 'skiff'],
    ['barge', 'hulk', 'eel', 'tentacle', 'shieldfrigate', 'minelayer', 'skiff', 'barge', 'hulk', 'eel'],
  ];
  if (w.wave <= 5) return table[w.wave - 1];
  return [...table[4], 'tentacle', 'eel', 'shieldfrigate'];
}
export function waveNameFor(w) {
  return WAVE_NAMES[Math.min(w.wave - 1, 4)];
}
