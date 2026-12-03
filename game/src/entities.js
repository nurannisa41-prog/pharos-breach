// PHAROS BREACH entities — six enemy AI behaviors, reef-lure steering, tentacle crush, mortar shells.
import { VIEW_W, VIEW_H, TOWER, BEAM, REEFS, clamp, angleDelta, dist } from './config.js';
import { spawnWaveEnemy } from './waves.js';

export function beamHitsEnemy(w, e) {
  const d = dist(e.x, e.y, TOWER.x, TOWER.y - 26);
  const range = w.dimT > 0 ? 180 : (w.focusing ? BEAM.focusRange : BEAM.range);
  if (d > range + e.r) return false;
  const a = Math.atan2(e.y - (TOWER.y - 26), e.x - TOWER.x);
  const cone = (w.dimT > 0 ? 0.35 : (w.focusing ? BEAM.focusCone : BEAM.cone)) * w.mods.coneMul;
  return Math.abs(angleDelta(a, w.beamAngle)) < cone / 2 + Math.atan2(e.r, Math.max(60, d));
}
export function updateEnemies(w, dt, fx) {
  for (const e of w.enemies) {
    if (e.dead) continue;
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    const inBeam = beamHitsEnemy(w, e);
    e.age += dt;
    if (e.type === 'shieldfrigate') e.shieldA += dt * 0.85;
    if (inBeam && w.mode === 'play') {
      const wasRevealed = e.revealed;
      e.revealed = true;
      let dmg = (w.focusing ? BEAM.focusDps * w.mods.dpsMul : BEAM.dps) * dt;
      if (e.type === 'shieldfrigate') {
        const toTower = Math.atan2(TOWER.y - e.y, TOWER.x - e.x);
        if (Math.abs(angleDelta(e.shieldA, toTower)) < 1.15) {
          dmg *= 0.2;
          if (w.rng() < dt * 24) w.particles.push({ x: e.x + Math.cos(e.shieldA) * e.r * 1.3, y: e.y + Math.sin(e.shieldA) * e.r * 1.3, vx: (w.rng() - 0.5) * 90, vy: (w.rng() - 0.5) * 90, t: 0, life: 0.3, color: '#7be3ff', r: 2.2 });
        }
      }
      e.hp -= dmg;
      e.hitFlash = Math.max(e.hitFlash, 0.09);
      if (w.rng() < dt * 48) w.particles.push({ x: e.x + (w.rng() - 0.5) * e.r * 1.2, y: e.y - e.r * 0.4, vx: (w.rng() - 0.5) * 160, vy: -70 - w.rng() * 90, t: 0, life: 0.45, color: w.rng() < 0.5 ? '#fff3c4' : '#ff9f1c', r: 3 });
      if (w.rng() < dt * 7) { const sa = w.rng() * Math.PI * 2; w.particles.push({ x: e.x, y: e.y, vx: Math.cos(sa) * 260, vy: Math.sin(sa) * 260, t: 0, life: 0.3, color: '#ffffff', r: 2.4 }); }
      if (e.type === 'eel' && !wasRevealed) e.dashT = 0.7;
      if (e.hp <= 0) { fx.evaluateReefWreck(w, e, false); continue; }
    } else if (e.type !== 'eel') {
      e.revealed = e.revealed && dist(e.x, e.y, TOWER.x, TOWER.y) < 520;
    } else if (!inBeam) {
      e.revealed = false;
    }
    if (e.type === 'tentacle') {
      e.crushT -= dt;
      if (e.crushT <= 0) { e.dead = true; fx.loseLife(w, e.x, e.y); }
      continue;
    }
    let tx = TOWER.x, ty = TOWER.y;
    let lured = false;
    for (const f of w.flares) {
      if ((e.type === 'barge' || e.type === 'eel' || e.type === 'skiff' || e.type === 'minelayer') && dist(e.x, e.y, f.x, f.y) < 250) { tx = f.x; ty = f.y; lured = true; }
    }
    if (!lured && (e.type === 'barge' || e.type === 'skiff' || e.type === 'shieldfrigate')) {
      for (const reef of REEFS) {
        const rd = dist(e.x, e.y, reef.x, reef.y);
        const clearance = reef.r + e.r + 30;
        if (rd < clearance && rd > 1) {
          const push = (clearance - rd) / clearance;
          tx += ((e.x - reef.x) / rd) * 190 * push;
          ty += ((e.y - reef.y) / rd) * 190 * push;
        }
      }
    }
    if (e.type === 'hulk') {
      const d = dist(e.x, e.y, TOWER.x, TOWER.y);
      e.anchored = d < 330;
      e.shootT -= dt;
      if (e.anchored && e.shootT <= 0) {
        e.shootT = 3.4 + w.rng() * 1.2;
        const a = Math.atan2(TOWER.y - e.y, TOWER.x - e.x);
        w.shells.push({ x: e.x, y: e.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, reflected: false, t: 0 });
        fx.burst(w, e.x, e.y, '#ffb347', 6, 140);
      }
      if (e.anchored) { e.vx *= 0.9; e.vy *= 0.9; }
    }
    if (e.type === 'minelayer') {
      e.mineT -= dt;
      if (e.mineT <= 0) {
        e.mineT = 2.8 + w.rng() * 0.8;
        w.mines.push({ x: e.x - e.vx * 0.3, y: e.y - e.vy * 0.3, vx: e.vx * 0.15, vy: e.vy * 0.15, t: 0, life: 7 });
      }
    }
    if (e.type === 'dreadnought') {
      const phase2 = e.hp < e.maxHp * 0.4;
      if (phase2 && !e.phase2) {
        e.phase2 = true;
        fx.burst(w, e.x, e.y, '#ff7a3c', 30, 240);
        if (w.enemies.filter((o) => !o.dead).length < 10) { spawnWaveEnemy(w, 'tentacle'); spawnWaveEnemy(w, 'minelayer'); }
      }
      e.shootT -= dt;
      if (e.shootT <= 0) {
        e.shootT = phase2 ? 1.9 : 2.6;
        const a = Math.atan2(TOWER.y - e.y, TOWER.x - e.x) + (w.rng() - 0.5) * 0.3;
        w.shells.push({ x: e.x, y: e.y, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, reflected: false, t: 0 });
        fx.burst(w, e.x, e.y, '#ffb347', 6, 140);
        if (w.enemies.filter((o) => !o.dead).length < 9) spawnWaveEnemy(w, 'skiff');
      }
    }
    const a = Math.atan2(ty - e.y, tx - e.x);
    const sp = e.speed * (e.dashT > 0 ? 2.4 : 1) * (e.type === 'hulk' && e.anchored ? 0 : 1) * (e.phase2 ? 1.35 : 1);
    e.dashT = Math.max(0, e.dashT - dt);
    e.vx += (Math.cos(a) * sp - e.vx) * Math.min(1, dt * 1.6);
    e.vy += (Math.sin(a) * sp - e.vy) * Math.min(1, dt * 1.6);
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.wake.unshift({ x: e.x - e.vx * 0.12, y: e.y - e.vy * 0.12 });
    if (e.wake.length > 7) e.wake.pop();
    if (e.type === 'barge' || e.type === 'skiff' || e.type === 'eel' || e.type === 'minelayer' || e.type === 'shieldfrigate') {
      for (const reef of REEFS) {
        if (dist(e.x, e.y, reef.x, reef.y) < reef.r * 0.94 + e.r * 0.6) {
          if (e.type === 'eel' || e.type === 'shieldfrigate') { e.hp -= e.type === 'eel' ? 30 : 60; e.hitFlash = 0.12; e.vx *= -0.4; e.vy *= -0.4; if (e.hp <= 0) fx.evaluateReefWreck(w, e, false); }
          else fx.evaluateReefWreck(w, e, true);
          break;
        }
      }
      if (e.dead) continue;
    }
    if (dist(e.x, e.y, TOWER.x, TOWER.y) < TOWER.towerR + e.r * 0.7) {
      e.dead = true;
      fx.loseLife(w, e.x, e.y);
    }
  }
  w.enemies = w.enemies.filter((e) => !e.dead);
}
export function updateShells(w, dt, fx) {
  for (const s of w.shells) {
    s.t += dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (!s.reflected && w.focusing && w.dimT <= 0) {
      const d = dist(s.x, s.y, TOWER.x, TOWER.y - 26);
      const a = Math.atan2(s.y - (TOWER.y - 26), s.x - TOWER.x);
      if (d < BEAM.focusRange && Math.abs(angleDelta(a, w.beamAngle)) < BEAM.focusCone / 2 + 0.03) {
        s.t = 99; fx.addScore(w, 80, s.x, s.y, 'INTERCEPTED'); fx.burst(w, s.x, s.y, '#ffd166', 10, 120);
      }
    }
    if (s.reflected) {
      for (const e of w.enemies) {
        if (!e.dead && dist(s.x, s.y, e.x, e.y) < e.r + 8) { e.hp -= 90; e.hitFlash = 0.15; s.t = 99; if (e.hp <= 0) fx.evaluateReefWreck(w, e, false); break; }
      }
    } else if (dist(s.x, s.y, TOWER.x, TOWER.y) < TOWER.towerR + 6) {
      s.t = 99; fx.loseLife(w, s.x, s.y);
    } else if (!s.grazed && dist(s.x, s.y, TOWER.x, TOWER.y) < 115) {
      s.grazed = true; fx.addScore(w, 25, s.x, s.y - 10, 'CLOSE CALL');
    }
  }
  w.shells = w.shells.filter((s) => s.t < 6 && s.x > -80 && s.x < VIEW_W + 80 && s.y > -80 && s.y < VIEW_H + 80);
}

export function updateMines(w, dt, fx) {
  for (const m of w.mines) {
    m.t += dt;
    m.x += m.vx * dt; m.y += m.vy * dt;
    const inBeam = beamHitsEnemy(w, { x: m.x, y: m.y, r: 10 });
    if ((inBeam && w.mode === 'play') || m.t >= m.life) {
      m.t = 99;
      fx.burst(w, m.x, m.y, '#ffb347', 18, 190);
      fx.burst(w, m.x, m.y, '#e8f4f8', 12, 140);
      for (const e of w.enemies) {
        if (!e.dead && dist(e.x, e.y, m.x, m.y) < 100) { e.hp -= 70; e.hitFlash = 0.15; if (e.hp <= 0) fx.evaluateReefWreck(w, e, false); }
      }
      if (dist(m.x, m.y, TOWER.x, TOWER.y) < 125) fx.loseLife(w, m.x, m.y);
      else if (inBeam) fx.addScore(w, 40, m.x, m.y, 'MINE CLEAR');
    }
  }
  w.mines = w.mines.filter((m) => m.t < 90);
}
