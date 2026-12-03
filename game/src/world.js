// PHAROS BREACH — game state, spawning, combat rules, waves, scoring.
import { VIEW_W, VIEW_H, TOWER, BEAM, REEFS, STATIONS, WAVE_NAMES, clamp, angleDelta, dist, mulberry32 } from './config.js';
import { sfx } from './audio.js';
import { spawnWaveEnemy, waveBudgetFor, waveNameFor, ENEMY_STATS } from './waves.js';
import { beamHitsEnemy, updateEnemies, updateShells, updateMines } from './entities.js';
import { pickUpgradeOptions, applyUpgrade } from './upgrades.js';

export function waveName(w) { return waveNameFor(w); }

export function createWorld(seed = 7) {
  return {
    rng: mulberry32(seed), t: 0, mode: 'title',
    score: 0, best: loadBest(), combo: 1, comboT: 0, maxCombo: 1,
    lives: 3, wave: 1, waveT: 0, waveDur: 24, bannerT: 0, spawnT: 0,
    kills: 0, wrecks: 0, beamAngle: -0.6, focusing: false, heat: 0, dimT: 0,
    steam: 40, keeperAngle: -Math.PI / 2, station: null, bellCd: 0, overdriveT: 0, oilT: 0,
    flareCd: 0, invulnT: 0, hitstopT: 0, shakeT: 0, slowmo: 1,
    enemies: [], shells: [], flares: [], particles: [], floaters: [], rings: [], wreckage: [], mines: [], salvage: [],
    bossSpawned: false, finalStats: null, burnSfxT: 0,
    chain: 0, bestChain: 0, feverT: 0, draft: null, upgradesTaken: [],
    mods: { dpsMul: 1, coneMul: 1, flareCdMul: 1, steamMax: 100, magnetR: 170, chainDecay: 2.6, reefMul: 1 },
  };
}
function loadBest() {
  try { return Number(localStorage.getItem('pharos-breach-best') || 0) || 0; } catch { return 0; }
}
function saveBest(v) {
  try { localStorage.setItem('pharos-breach-best', String(v)); } catch { /* offline-safe */ }
}
export function startGame(w) {
  const seed = Math.floor(w.rng() * 1e9) + 11;
  Object.assign(w, createWorld(seed));
  w.mode = 'play';
  w.bannerT = 2.4;
  sfx.wave();
}
function addFloater(w, x, y, text, color = '#ffd166', size = 22) {
  w.floaters.push({ x, y, text, color, size, t: 0, life: 1.25 });
}
function burst(w, x, y, color, n = 16, speed = 160) {
  for (let i = 0; i < n; i++) {
    const a = w.rng() * Math.PI * 2;
    const s = speed * (0.35 + w.rng() * 0.9);
    w.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, t: 0, life: 0.5 + w.rng() * 0.6, color, r: 2 + w.rng() * 3 });
  }
}
function addScore(w, base, x, y, label) {
  const mult = w.combo * (w.overdriveT > 0 ? 2 : 1) * (w.feverT > 0 ? 2 : 1);
  const pts = Math.round(base * mult);
  w.score += pts;
  w.comboT = w.mods.chainDecay + 0.9;
  w.combo = clamp(w.combo + 0.5, 1, 8);
  w.maxCombo = Math.max(w.maxCombo, w.combo);
  w.chain += 1;
  w.bestChain = Math.max(w.bestChain, w.chain);
  if (w.chain === 20 || w.chain === 30) addFloater(w, VIEW_W / 2, 200, `CHAIN ${w.chain}!`, '#7be3ff', 30);
  if (w.chain >= 12 && w.feverT <= 0 && w.mode === 'play') {
    w.feverT = 6;
    addFloater(w, VIEW_W / 2, 240, 'FEVER x2!', '#ff7ab6', 34);
    w.rings.push({ r: 30, t: 0, maxR: 220, bell: true });
    sfx.bell();
  }
  if (label) addFloater(w, x, y - 18, `+${pts.toLocaleString('en-US')} ${label}${w.combo >= 2 ? ` x${w.combo % 1 ? w.combo.toFixed(1) : w.combo}` : ''}`, w.overdriveT > 0 ? '#ffe9a8' : '#ffd166', label.length > 8 ? 24 : 28);
  return pts;
}
export function chooseUpgrade(w, index) {
  if (!w.draft) return;
  const pick = w.draft.options[clamp(index, 0, w.draft.options.length - 1)];
  applyUpgrade(w, pick);
  addFloater(w, VIEW_W / 2, 210, pick.name, '#7be382', 26);
  w.draft = null;
  advanceWave(w);
}
function advanceWave(w) {
  w.wave += 1; w.waveT = 0; w.waveDur = Math.min(42, 24 + w.wave * 3); w.bannerT = 2.4; w.bossSpawned = false;
  w.score += 250 * w.wave;
  addFloater(w, VIEW_W / 2, 170, `WAVE BONUS +${250 * w.wave}`, '#ffe9a8', 24);
  sfx.wave();
}
function updateSalvage(w, dt) {
  for (const c of w.salvage) {
    c.t += dt;
    const d = dist(c.x, c.y, TOWER.x, TOWER.y);
    if (d < w.mods.magnetR) {
      const a = Math.atan2(TOWER.y - c.y, TOWER.x - c.x);
      c.vx += Math.cos(a) * 620 * dt; c.vy += Math.sin(a) * 620 * dt;
    }
    c.vx *= 0.96; c.vy *= 0.96;
    c.x += c.vx * dt; c.y += c.vy * dt;
    if (d < 62) {
      c.t = 99;
      w.steam = clamp(w.steam + 25, 0, w.mods.steamMax);
      addScore(w, 50, c.x, c.y, 'SALVAGE');
      burst(w, c.x, c.y, '#7be382', 8, 110);
    }
  }
  w.salvage = w.salvage.filter((c) => c.t < 12);
}

export function fireSignalFlare(w, x, y) {
  if (w.flareCd > 0 || w.mode !== 'play') return;
  if (dist(x, y, TOWER.x, TOWER.y) < 96) return;
  w.flares.push({ x, y, t: 0, life: 5.5 });
  if (w.flares.length > 2) w.flares.shift();
  w.flareCd = 4 * w.mods.flareCdMul;
  burst(w, x, y, '#ff4d4f', 10, 90);
  sfx.flare();
}
export function triggerFoghornShockwave(w) {
  if (w.steam < 50 || w.mode !== 'play') return;
  w.steam -= 50;
  w.rings.push({ r: 30, t: 0, maxR: 270 });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    w.particles.push({ x: TOWER.x + Math.cos(a) * 90, y: TOWER.y + Math.sin(a) * 90, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, t: 0, life: 0.55, color: '#dff2fb', r: 2.4 });
  }
  sfx.foghorn();
  for (const e of w.enemies) {
    const d = dist(e.x, e.y, TOWER.x, TOWER.y);
    if (d < 280 && e.type !== 'dreadnought') {
      const a = Math.atan2(e.y - TOWER.y, e.x - TOWER.x);
      e.vx += Math.cos(a) * 240; e.vy += Math.sin(a) * 240;
      if (e.type === 'tentacle') e.crushT = Math.min(7, e.crushT + 3);
    }
  }
  for (const s of w.shells) {
    if (dist(s.x, s.y, TOWER.x, TOWER.y) < 280 && !s.reflected) {
      s.vx = -s.vx * 1.4; s.vy = -s.vy * 1.4; s.reflected = true;
      addScore(w, 150, s.x, s.y, 'DEFLECTED!');
      sfx.deflect();
    }
  }
}
function loseLife(w, x, y) {
  if (w.invulnT > 0 || w.mode !== 'play') return;
  w.lives -= 1;
  w.chain = 0; w.combo = 1;
  w.invulnT = 1.5; w.hitstopT = 0.14; w.shakeT = 0.35;
  w.rings.push({ r: 40, t: 0, maxR: 200, emergency: true });
  burst(w, x, y, '#ff9f1c', 26, 220);
  sfx.hurt();
  for (const e of w.enemies) {
    const d = dist(e.x, e.y, TOWER.x, TOWER.y);
    if (d < 240 && e.type !== 'tentacle') {
      const a = Math.atan2(e.y - TOWER.y, e.x - TOWER.x);
      e.vx += Math.cos(a) * 200; e.vy += Math.sin(a) * 200;
    }
  }
  if (w.lives <= 0) {
    w.mode = 'over';
    w.slowmo = 0.15;
    w.best = Math.max(w.best, w.score);
    saveBest(w.best);
    w.finalStats = { score: w.score, wave: w.wave, wrecks: w.wrecks, maxCombo: w.maxCombo, kills: w.kills, best: w.best, bestChain: w.bestChain, upgrades: w.upgradesTaken.length };
    burst(w, TOWER.x, TOWER.y - 30, '#ffd166', 60, 300);
    sfx.gameover();
  }
}
function evaluateReefWreck(w, e, wrecked) {
  e.dead = true;
  w.kills += 1;
  w.steam = clamp(w.steam + (wrecked ? 16 : 8), 0, w.mods.steamMax);
  if (w.rng() < 0.42) w.salvage.push({ x: e.x, y: e.y, vx: (w.rng() - 0.5) * 60, vy: (w.rng() - 0.5) * 60, t: 0 });
  if (wrecked) {
    w.wrecks += 1;
    addScore(w, Math.round(350 * w.mods.reefMul), e.x, e.y, 'REEF WRECK!');
    burst(w, e.x, e.y, '#fff3c4', 20, 260);
    burst(w, e.x, e.y, '#ff9f1c', 24, 210);
    burst(w, e.x, e.y, '#e8f4f8', 34, 230);
    burst(w, e.x, e.y, '#5a4a3a', 14, 130);
    for (let i = 0; i < 12; i++) {
      const a = w.rng() * Math.PI * 2;
      w.particles.push({ x: e.x, y: e.y, vx: Math.cos(a) * (90 + w.rng() * 170), vy: Math.sin(a) * (90 + w.rng() * 170) - 60, t: 0, life: 0.9 + w.rng() * 0.5, color: '#8a6a4a', r: 3 + w.rng() * 3, plank: true, rot: w.rng() * 6 });
    }
    w.rings.push({ r: 16, t: 0, maxR: 130, x: e.x, y: e.y, surf: true });
    w.wreckage.push({ x: e.x, y: e.y, t: 0, life: 8, seed: w.rng() * 10 });
    sfx.wreck();
    for (const o of w.enemies) {
      if (o !== e && !o.dead && dist(o.x, o.y, e.x, e.y) < 90) { o.hp -= 45; o.hitFlash = 0.12; }
    }
  } else {
    addScore(w, ENEMY_STATS[e.type].score, e.x, e.y, e.type === 'dreadnought' ? 'DREADNOUGHT DOWN!' : '');
    burst(w, e.x, e.y, '#ffd166', 20, 190);
    sfx.burn();
  }
}
function updateKeeperStations(w, input, dt) {
  let move = 0;
  if (input.left) move -= 1;
  if (input.right) move += 1;
  if (input.up) move -= 0.7;
  if (input.down) move += 0.7;
  w.keeperAngle += move * 2.6 * dt;
  w.station = null;
  for (const st of STATIONS) {
    if (Math.abs(angleDelta(w.keeperAngle, st.angle)) < 0.42) w.station = st.id;
  }
  if (w.station === 'vent') {
    w.heat = clamp(w.heat - BEAM.ventRate * dt, 0, 100);
    if (w.rng() < dt * 8) w.particles.push({ x: TOWER.x + Math.cos(w.keeperAngle) * TOWER.keeperR, y: TOWER.y + Math.sin(w.keeperAngle) * TOWER.keeperR - 10, vx: 0, vy: -46, t: 0, life: 0.8, color: '#e8f4f8', r: 4 });
  }
  if (w.station === 'oil') {
    w.steam = clamp(w.steam + 7 * dt, 0, w.mods.steamMax);
    w.oilT += dt;
    if (w.oilT >= 5) { w.oilT = 0; w.flareCd = Math.max(0, w.flareCd - 2); }
  }
  if (w.station === 'bell' && w.bellCd <= 0) {
    w.bellCd = 12; w.overdriveT = 4;
    w.rings.push({ r: 24, t: 0, maxR: 150, bell: true });
    addFloater(w, TOWER.x, TOWER.y - 120, '2x OVERDRIVE', '#ffe9a8', 24);
    sfx.bell();
  }
}
function updateBeam(w, dt) {
  if (w.dimT > 0) { w.dimT -= dt; w.heat = clamp(w.heat - 30 * dt, 0, 100); return; }
  if (w.focusing) {
    w.heat = clamp(w.heat + BEAM.heatRate * dt, 0, 100);
    if (w.heat >= 100) { w.dimT = 2.2; w.focusing = false; sfx.overheat(); addFloater(w, TOWER.x, TOWER.y - 110, 'LAMP OVERHEATED', '#ff8587', 22); }
  } else if (w.station !== 'vent') {
    w.heat = clamp(w.heat - BEAM.coolRate * dt, 0, 100);
  }
}
export function updateWorld(w, input, rawDt) {
  if (w.hitstopT > 0) { w.hitstopT -= rawDt; return; }
  const dt = rawDt * (w.mode === 'over' ? w.slowmo : 1);
  w.t += dt;
  w.shakeT = Math.max(0, w.shakeT - rawDt);
  w.invulnT = Math.max(0, w.invulnT - dt);
  w.bellCd = Math.max(0, w.bellCd - dt);
  w.overdriveT = Math.max(0, w.overdriveT - dt);
  w.feverT = Math.max(0, w.feverT - dt);
  w.flareCd = Math.max(0, w.flareCd - dt);
  w.comboT -= dt;
  if (w.comboT <= 0) { w.combo = 1; w.chain = 0; w.feverT = 0; }
  for (const f of w.flares) f.t += dt;
  w.flares = w.flares.filter((f) => f.t < f.life);
  for (const p of w.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; }
  w.particles = w.particles.filter((p) => p.t < p.life);
  for (const f of w.floaters) { f.t += dt; f.y -= 34 * dt; }
  w.floaters = w.floaters.filter((f) => f.t < f.life);
  for (const r of w.rings) { r.t += dt; r.r += 340 * dt; }
  w.rings = w.rings.filter((r) => r.r < r.maxR);
  for (const d of w.wreckage) d.t += dt;
  w.wreckage = w.wreckage.filter((d) => d.t < d.life);
  if (w.mode !== 'play') {
    if (w.mode === 'over') updateEnemiesPassive(w, dt);
    return;
  }
  updateKeeperStations(w, input, dt);
  updateBeam(w, dt);
  w.bannerT = Math.max(0, w.bannerT - dt);
  w.waveT += dt;
  w.spawnT -= dt;
  const budget = waveBudgetFor(w);
  if (w.spawnT <= 0 && w.waveT < w.waveDur - 3) {
    w.spawnT = Math.max(1.5, 4.6 - w.wave * 0.5);
    spawnWaveEnemy(w, budget[Math.floor(w.rng() * budget.length)]);
    if (w.wave >= 3 && w.rng() < 0.4) spawnWaveEnemy(w, 'skiff');
  }
  if (w.wave === 5 && !w.bossSpawned && w.waveT > 6) { w.bossSpawned = true; spawnWaveEnemy(w, 'dreadnought'); addFloater(w, VIEW_W / 2, 150, 'IRONCLAD DREADNOUGHT', '#ff8587', 30); }
  if (w.draft) {
    w.draft.t += dt;
    if (w.draft.t >= 4) chooseUpgrade(w, 0);
    updateSalvage(w, dt);
    return;
  }
  if (w.waveT >= w.waveDur && w.enemies.length <= 2) {
    w.floaters.length = 0;
    w.draft = { options: pickUpgradeOptions(w), t: 0 };
    w.enemies = [];
    sfx.bell();
    return;
  }
  updateEnemies(w, dt, { evaluateReefWreck, loseLife, burst, addScore });
  updateShells(w, dt, { evaluateReefWreck, loseLife, burst, addScore });
  updateMines(w, dt, { evaluateReefWreck, loseLife, burst, addScore });
  updateSalvage(w, dt);
}
function updateEnemiesPassive(w, dt) {
  for (const e of w.enemies) { e.x += e.vx * dt * 0.2; e.y += e.vy * dt * 0.2; }
}
export function stageShot(w, kind) {
  startGame(w);
  w.mode = 'play';
  w.bannerT = 0;
  w.t = 12.5;
  w.mouseX = 880; w.mouseY = 470; w.flareCd = 1.6;
  if (kind === 'cover') {
    w.wave = 3; w.score = 24850; w.combo = 8; w.chain = 14; w.bestChain = 14; w.feverT = 4.2; w.lives = 3; w.heat = 38; w.steam = 62; w.upgradesTaken = ['lens', 'spikes'];
    w.beamAngle = 0.72;
    spawnWaveEnemy(w, 'barge'); Object.assign(w.enemies[0], { x: 905, y: 505, vx: -30, vy: -18, revealed: true, hitFlash: 0.1 });
    spawnWaveEnemy(w, 'barge'); Object.assign(w.enemies[1], { x: 1015, y: 455, vx: -34, vy: 8, revealed: false });
    spawnWaveEnemy(w, 'skiff'); Object.assign(w.enemies[2], { x: 250, y: 180, vx: 42, vy: 26, revealed: false });
    spawnWaveEnemy(w, 'eel'); Object.assign(w.enemies[3], { x: 820, y: 585, vx: -55, vy: -30, revealed: true });
    spawnWaveEnemy(w, 'skiff'); Object.assign(w.enemies[4], { x: 1080, y: 250, vx: -48, vy: 20, revealed: false });
    spawnWaveEnemy(w, 'skiff'); Object.assign(w.enemies[5], { x: 185, y: 345, vx: 44, vy: 14, revealed: false });
    spawnWaveEnemy(w, 'barge'); Object.assign(w.enemies[6], { x: 765, y: 138, vx: -26, vy: 22, revealed: false });
    spawnWaveEnemy(w, 'hulk'); Object.assign(w.enemies[7], { x: 1055, y: 615, anchored: true, revealed: true });
    spawnWaveEnemy(w, 'shieldfrigate'); Object.assign(w.enemies[8], { x: 300, y: 545, vx: 30, vy: -14, revealed: true, shieldA: -0.5 });
    spawnWaveEnemy(w, 'minelayer'); Object.assign(w.enemies[9], { x: 1120, y: 120, vx: -40, vy: 22, revealed: true });
    spawnWaveEnemy(w, 'skiff'); Object.assign(w.enemies[10], { x: 560, y: 95, vx: 20, vy: 40, revealed: false });
    spawnWaveEnemy(w, 'tentacle'); Object.assign(w.enemies[11], { x: 530, y: 475, revealed: true, crushT: 4.5 });
    w.mines.push({ x: 1030, y: 190, vx: -6, vy: 4, t: 1, life: 7 });
    w.mines.push({ x: 975, y: 245, vx: -6, vy: 4, t: 2, life: 7 });
    w.salvage.push({ x: 760, y: 470, vx: -30, vy: -10, t: 0.4 });
    w.salvage.push({ x: 470, y: 300, vx: 10, vy: 20, t: 0.9 });
    addFloater(w, 440, 272, '+2,800 REEF WRECK! x8', '#ffd166', 25);
    addFloater(w, 930, 300, 'CLOSE CALL +50', '#7be3ff', 20);
    addFloater(w, 740, 422, '+400 SALVAGE x8', '#7be382', 20);
    w.shells.push({ x: 960, y: 560, vx: -150, vy: -70, reflected: false, t: 0.3 });
    burst(w, 905, 490, '#ff9f1c', 18, 150);
    w.flares.push({ x: 1035, y: 470, t: 1.2, life: 5.5 });
    w.keeperAngle = Math.PI * 0.17;
    w.station = 'bell';
    w.overdriveT = 2.2;
    burst(w, 985, 470, '#fff3c4', 20, 260);
    burst(w, 985, 470, '#ff9f1c', 24, 210);
    burst(w, 985, 470, '#e8f4f8', 30, 230);
    for (let i = 0; i < 18; i++) { const sa = w.rng() * Math.PI * 2; w.particles.push({ x: 985, y: 470, vx: Math.cos(sa) * (140 + w.rng() * 220), vy: Math.sin(sa) * (140 + w.rng() * 220) - 40, t: 0.04, life: 0.5, color: i % 2 ? '#ffffff' : '#ffd166', r: 2.6 }); }
    for (let i = 0; i < 12; i++) {
      const a = w.rng() * Math.PI * 2;
      w.particles.push({ x: 985, y: 470, vx: Math.cos(a) * (90 + w.rng() * 170), vy: Math.sin(a) * (90 + w.rng() * 170) - 60, t: 0.12, life: 1.1, color: '#8a6a4a', r: 3 + w.rng() * 3, plank: true, rot: w.rng() * 6 });
    }
    w.rings.push({ r: 64, t: 0.15, maxR: 130, x: 985, y: 470, surf: true });
    w.wreckage.push({ x: 985, y: 478, t: 0.4, life: 8, seed: 2.4 });
    addFloater(w, 985, 430, '+700 REEF WRECK!', '#ffd166', 24);
  } else if (kind === 'focus') {
    w.wave = 4; w.score = 27400; w.combo = 6; w.chain = 9; w.lives = 2; w.heat = 75; w.steam = 18; w.focusing = true; w.upgradesTaken = ['lens'];
    w.draft = { options: pickUpgradeOptions(w), t: 1.2 };
    w.beamAngle = 2.45;
    spawnWaveEnemy(w, 'tentacle'); Object.assign(w.enemies[0], { x: 512, y: 478, revealed: true, hitFlash: 0, crushT: 3.4 });
    spawnWaveEnemy(w, 'eel'); Object.assign(w.enemies[1], { x: 455, y: 520, vx: 50, vy: -22, revealed: true });
    spawnWaveEnemy(w, 'hulk'); Object.assign(w.enemies[2], { x: 250, y: 250, anchored: true, revealed: true });
    spawnWaveEnemy(w, 'skiff'); Object.assign(w.enemies[3], { x: 1020, y: 560, vx: -44, vy: -20, revealed: false });
    spawnWaveEnemy(w, 'shieldfrigate'); Object.assign(w.enemies[4], { x: 1090, y: 300, vx: -28, vy: 12, revealed: true, shieldA: 2.6 });
    spawnWaveEnemy(w, 'minelayer'); Object.assign(w.enemies[5], { x: 180, y: 560, vx: 36, vy: -16, revealed: true });
    w.mines.push({ x: 240, y: 600, vx: 4, vy: -3, t: 1.4, life: 7 });
    w.salvage.push({ x: 700, y: 540, vx: -20, vy: -14, t: 0.3 });
    w.shells.push({ x: 430, y: 300, vx: 180, vy: 60, reflected: true, t: 0.4 });
    w.rings.push({ r: 212, t: 0.5, maxR: 270 });
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      w.particles.push({ x: TOWER.x + Math.cos(a) * 200, y: TOWER.y + Math.sin(a) * 200, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, t: 0.1, life: 0.6, color: '#dff2fb', r: 2.4 });
    }
    w.keeperAngle = -Math.PI / 2; w.station = 'vent';
    addFloater(w, 215, 208, '+150 DEFLECTED!', '#ffe9a8', 22);
  } else if (kind === 'boss') {
    w.wave = 5; w.score = 41200; w.combo = 5; w.chain = 11; w.upgradesTaken = ['lens', 'wide', 'spikes']; w.lives = 2; w.heat = 44; w.steam = 70;
    w.beamAngle = -0.42; w.bossSpawned = true;
    spawnWaveEnemy(w, 'dreadnought'); Object.assign(w.enemies[0], { x: 920, y: 228, vx: -13, vy: 6, revealed: true, hp: 360, phase2: true });
    w.shells.push({ x: 848, y: 252, vx: -190, vy: 55, reflected: false, t: 0.1 });
    burst(w, 878, 242, '#ffb347', 14, 170);
    burst(w, 905, 218, '#ff7a3c', 10, 130);
    spawnWaveEnemy(w, 'barge'); Object.assign(w.enemies[1], { x: 880, y: 300, vx: -30, vy: 10, revealed: false });
    spawnWaveEnemy(w, 'barge'); Object.assign(w.enemies[2], { x: 300, y: 430, vx: 30, vy: -12, revealed: false });
    spawnWaveEnemy(w, 'eel'); Object.assign(w.enemies[3], { x: 760, y: 560, vx: -60, vy: -25, revealed: true });
    spawnWaveEnemy(w, 'skiff'); Object.assign(w.enemies[4], { x: 180, y: 160, vx: 45, vy: 25, revealed: false });
    spawnWaveEnemy(w, 'skiff'); Object.assign(w.enemies[5], { x: 1120, y: 520, vx: -46, vy: -18, revealed: false });
    spawnWaveEnemy(w, 'hulk'); Object.assign(w.enemies[6], { x: 1010, y: 610, anchored: true, revealed: true });
    spawnWaveEnemy(w, 'skiff'); Object.assign(w.enemies[7], { x: 900, y: 655, vx: -30, vy: -14, revealed: false });
    spawnWaveEnemy(w, 'eel'); Object.assign(w.enemies[8], { x: 1190, y: 430, vx: -40, vy: 8, revealed: false });
    spawnWaveEnemy(w, 'shieldfrigate'); Object.assign(w.enemies[9], { x: 1085, y: 360, vx: -24, vy: 10, revealed: true, shieldA: 3.4 });
    spawnWaveEnemy(w, 'minelayer'); Object.assign(w.enemies[10], { x: 150, y: 300, vx: 38, vy: 12, revealed: true });
    w.mines.push({ x: 210, y: 345, vx: 5, vy: 3, t: 1.1, life: 7 });
    w.mines.push({ x: 1020, y: 470, vx: -5, vy: -2, t: 2.2, life: 7 });
    w.salvage.push({ x: 830, y: 330, vx: -16, vy: 8, t: 0.5 });
    addFloater(w, 700, 250, '+1,200 DEFLECTED! x5', '#ffe9a8', 22);
    w.flares.push({ x: 950, y: 430, t: 0.8, life: 5.5 });
    w.flares.push({ x: 300, y: 545, t: 1.6, life: 5.5 });
    w.shells.push({ x: 880, y: 250, vx: -140, vy: 70, reflected: false, t: 0.3 });
    w.keeperAngle = Math.PI * 0.83; w.station = 'oil';
  } else if (kind === 'gameover') {
    w.wave = 4; w.score = 38950; w.lives = 0; w.wrecks = 9; w.kills = 64; w.maxCombo = 8; w.combo = 8; w.bestChain = 21; w.upgradesTaken = ['lens', 'wide', 'spikes'];
    w.beamAngle = 0.4;
    spawnWaveEnemy(w, 'barge'); Object.assign(w.enemies[0], { x: 900, y: 500, revealed: true });
    spawnWaveEnemy(w, 'skiff'); Object.assign(w.enemies[1], { x: 300, y: 220, revealed: false });
    spawnWaveEnemy(w, 'eel'); Object.assign(w.enemies[2], { x: 820, y: 180, revealed: true });
    w.flares.push({ x: 1020, y: 470, t: 2, life: 5.5 });
    w.mode = 'over'; w.slowmo = 0.15;
    w.best = Math.max(w.best, w.score);
    w.finalStats = { score: w.score, wave: w.wave, wrecks: w.wrecks, maxCombo: w.maxCombo, kills: w.kills, best: w.best, bestChain: w.bestChain, upgrades: w.upgradesTaken.length };
    burst(w, TOWER.x, TOWER.y - 30, '#ffd166', 26, 220);
  }
  w.kills = kind === 'cover' ? 23 : kind === 'focus' ? 41 : kind === 'boss' ? 58 : w.kills;
  w.enemies.forEach((e, i) => { e.age = i % 4 === 0 ? 0.3 : 2; });
  for (const e of w.enemies) {
    e.wake = [];
    for (let i = 0; i < 6; i++) e.wake.push({ x: e.x - e.vx * 0.14 * i, y: e.y - e.vy * 0.14 * i });
  }
}
