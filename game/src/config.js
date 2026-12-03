// PHAROS BREACH — shared tuning constants and deterministic randomness.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TOWER = { x: 640, y: 368, shoalR: 80, towerR: 44, keeperR: 56 };
export const BEAM = { cone: 0.66, focusCone: 0.25, range: 470, focusRange: 600, dps: 46, focusDps: 130, heatRate: 26, coolRate: 16, ventRate: 52 };
export const PALETTE = {
  ink: '#040d12', oceanDeep: '#091d28', oceanMid: '#0e2b3b', swell: '#17506e',
  rock: '#22333f', rockFacet: '#3a4e5c', foam: '#e8f4f8',
  brass: '#ff9f1c', gold: '#ffd166', beamCore: '#fff8dc',
  crimson: '#ff4d4f', crimsonSoft: '#ff8587',
  sail: '#f1e8d6', copper: '#c86d51', teal: '#2ec4b6', silhouette: '#051118',
  keeper: '#ffd23f', hudBorder: '#d4a359',
};
export const STATIONS = [
  { id: 'vent', label: 'VENT', angle: -Math.PI / 2 },
  { id: 'oil', label: 'OIL', angle: Math.PI * 0.83 },
  { id: 'bell', label: 'BELL', angle: Math.PI * 0.17 },
];
export const REEFS = [
  { x: 402, y: 238, r: 44 }, { x: 905, y: 205, r: 38 }, { x: 985, y: 470, r: 48 },
  { x: 330, y: 505, r: 40 }, { x: 640, y: 118, r: 30 },
];
export const WAVE_NAMES = ['DRIFT', 'SQUALL', 'GALE', 'TEMPEST', 'MAELSTROM'];
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export function angleDelta(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
export const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
