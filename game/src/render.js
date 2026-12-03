// PHAROS BREACH — canvas rendering: storm sea, volumetric beam, HUD, panels.
import { VIEW_W, VIEW_H, TOWER, BEAM, PALETTE as P, REEFS, STATIONS, clamp } from './config.js';
import { drawHud, drawBanner, drawTitle, drawGameOver, drawPerimeterFrame, drawReticle, drawDraft } from './hud.js';

function reefPoints(reef, seed) {
  const pts = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const rr = reef.r * (0.72 + 0.38 * Math.abs(Math.sin(seed + i * 2.7)));
    pts.push([reef.x + Math.cos(a) * rr, reef.y + Math.sin(a) * rr * 0.82]);
  }
  return pts;
}
let oceanTexture = null;
function buildOceanTexture() {
  const off = document.createElement('canvas');
  off.width = VIEW_W; off.height = VIEW_H;
  const c = off.getContext('2d');
  const g = c.createRadialGradient(TOWER.x, TOWER.y, 60, TOWER.x, TOWER.y, 760);
  g.addColorStop(0, '#16425c'); g.addColorStop(0.45, P.oceanMid); g.addColorStop(1, '#071a26');
  c.fillStyle = g;
  c.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const reef of REEFS) {
    const halo = c.createRadialGradient(reef.x, reef.y, 6, reef.x, reef.y, reef.r * 2.6);
    halo.addColorStop(0, 'rgba(32,122,140,0.55)');
    halo.addColorStop(0.55, 'rgba(18,69,84,0.35)');
    halo.addColorStop(1, 'rgba(13,49,64,0)');
    c.fillStyle = halo;
    c.beginPath(); c.arc(reef.x, reef.y, reef.r * 2.6, 0, Math.PI * 2); c.fill();
  }
  const shoalHalo = c.createRadialGradient(TOWER.x, TOWER.y, 20, TOWER.x, TOWER.y, 240);
  shoalHalo.addColorStop(0, 'rgba(32,122,140,0.4)');
  shoalHalo.addColorStop(1, 'rgba(13,49,64,0)');
  c.fillStyle = shoalHalo;
  c.beginPath(); c.arc(TOWER.x, TOWER.y, 240, 0, Math.PI * 2); c.fill();
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * VIEW_W, y = rnd() * VIEW_H;
    const len = 4 + rnd() * 14;
    c.strokeStyle = rnd() > 0.5 ? 'rgba(120,190,215,0.07)' : 'rgba(4,20,32,0.16)';
    c.lineWidth = 1 + rnd() * 1.6;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y + (rnd() - 0.5) * 3); c.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const x = rnd() * VIEW_W, y = rnd() * VIEW_H;
    const trench = c.createRadialGradient(x, y, 4, x, y, 90 + rnd() * 120);
    trench.addColorStop(0, 'rgba(3,14,24,0.35)');
    trench.addColorStop(1, 'rgba(3,14,24,0)');
    c.fillStyle = trench;
    c.beginPath(); c.arc(x, y, 210, 0, Math.PI * 2); c.fill();
  }
  return off;
}
function drawOcean(ctx, w) {
  if (!oceanTexture) oceanTexture = buildOceanTexture();
  ctx.drawImage(oceanTexture, 0, 0);
  if (w.wave >= 5 && w.mode === 'play') {
    const flash = Math.max(0, Math.sin(w.t * 0.7) - 0.86) * 6;
    if (flash > 0.05) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, flash);
      ctx.strokeStyle = '#dff2ff'; ctx.lineWidth = 2.6;
      ctx.shadowColor = '#9fd8ff'; ctx.shadowBlur = 12;
      ctx.beginPath();
      let lx = 180 + (Math.floor(w.t * 0.7) % 5) * 210, ly = 0;
      ctx.moveTo(lx, ly);
      for (let i = 0; i < 6; i++) { lx += Math.sin(i * 2.7 + w.t) * 26; ly += 34; ctx.lineTo(lx, ly); }
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#bfe0ee';
  for (let i = 0; i < 5; i++) {
    const x = ((i * 317 + w.t * 14) % (VIEW_W + 320)) - 160;
    const y = 90 + i * 130;
    ctx.beginPath(); ctx.ellipse(x, y, 190, 22, -0.12, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(23,80,110,0.5)';
  ctx.lineWidth = 2;
  for (let r = 130; r < 760; r += 92) {
    ctx.beginPath();
    ctx.arc(TOWER.x, TOWER.y, r + Math.sin(w.t * 0.7 + r) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(232,244,248,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173 + w.t * 22) % (VIEW_W + 120)) - 60;
    const y = 70 + ((i * 97) % 600);
    ctx.beginPath();
    ctx.arc(x, y, 16 + (i % 4) * 5, Math.PI * 1.08, Math.PI * 1.62);
    ctx.stroke();
  }
  if (w.wave >= 3 || w.mode === 'over') {
    ctx.strokeStyle = 'rgba(190,220,240,0.34)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 70; i++) {
      const x = (i * 149 + w.t * 420) % (VIEW_W + 80) - 40;
      const y = (i * 83 + w.t * 620) % (VIEW_H + 60) - 30;
      ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 22);
    }
    ctx.stroke();
  }
}
function drawReefs(ctx, w) {
  REEFS.forEach((reef, idx) => {
    const pts = reefPoints(reef, idx * 3.1 + 1);
    ctx.beginPath();
    ctx.ellipse(reef.x + 10, reef.y + 12, reef.r * 1.05, reef.r * 0.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(2,10,18,0.45)'; ctx.fill();
    for (let tier = 0; tier < 3; tier++) {
      const shrink = 1 - tier * 0.24;
      const lift = tier * 7;
      ctx.beginPath();
      pts.forEach(([x, y], i) => {
        const px = reef.x + (x - reef.x) * shrink;
        const py = reef.y + (y - reef.y) * shrink - lift;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fillStyle = tier === 0 ? '#1a2a36' : (tier === 1 ? P.rock : P.rockFacet);
      ctx.fill();
      ctx.lineWidth = 3 - tier * 0.5; ctx.strokeStyle = P.ink; ctx.stroke();
    }
    const reefBeamD = Math.hypot(reef.x - TOWER.x, reef.y - (TOWER.y - 26));
    const reefBeamA = Math.atan2(reef.y - (TOWER.y - 26), reef.x - TOWER.x);
    let reefDelta = Math.abs(((reefBeamA - w.beamAngle) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
    if (reefBeamD < 600 && reefDelta < 0.4) {
      ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(reef.x, reef.y - 6, reef.r * 0.72, Math.PI * 0.9, Math.PI * 1.7);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(190,225,245,0.75)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(reef.x - reef.r * 0.4, reef.y - reef.r * 0.55);
    ctx.lineTo(reef.x - reef.r * 0.05, reef.y - reef.r * 0.78);
    ctx.lineTo(reef.x + reef.r * 0.3, reef.y - reef.r * 0.5);
    ctx.stroke();
    ctx.strokeStyle = `rgba(232,244,248,${0.6 + 0.3 * Math.sin(w.t * 2.4 + idx)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(reef.x, reef.y, reef.r * 1.2, reef.r * 0.97, 0, 0.3, Math.PI * 1.7);
    ctx.stroke();
    ctx.strokeStyle = `rgba(232,244,248,${0.3 + 0.2 * Math.sin(w.t * 2.4 + idx + 1.4)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(reef.x, reef.y, reef.r * 1.42, reef.r * 1.16, 0, 0.6, Math.PI * 1.55);
    ctx.stroke();
  });
}
function beamWedge(ctx, angle, cone, range, alpha, color) {
  const ox = TOWER.x, oy = TOWER.y - 26;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.arc(ox, oy, range, angle - cone / 2, angle + cone / 2);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.fill();
  ctx.globalAlpha = 1;
}
function drawBeam(ctx, w) {
  if (w.mode === 'title') return;
  const dim = w.dimT > 0;
  const cone = dim ? 0.35 : (w.focusing ? BEAM.focusCone : BEAM.cone);
  const range = dim ? 190 : (w.focusing ? BEAM.focusRange : BEAM.range);
  const flicker = 0.92 + 0.08 * Math.sin(w.t * 31);
  beamWedge(ctx, w.beamAngle, cone * 1.25, range, 0.1 * flicker, P.gold);
  beamWedge(ctx, w.beamAngle, cone, range, 0.18 * flicker, P.gold);
  beamWedge(ctx, w.beamAngle, cone * 0.62, range * 0.97, w.focusing ? 0.42 : 0.3, w.focusing ? P.beamCore : P.gold);
  if (w.focusing && !dim) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      let px = TOWER.x, py = TOWER.y - 26;
      ctx.moveTo(px, py);
      for (let s = 1; s <= 7; s++) {
        const d = (range / 7) * s;
        const jitter = Math.sin(w.t * 47 + i * 9 + s * 3.1) * cone * 26;
        px = TOWER.x + Math.cos(w.beamAngle) * d + Math.cos(w.beamAngle + Math.PI / 2) * jitter * 0.12;
        py = TOWER.y - 26 + Math.sin(w.beamAngle) * d + Math.sin(w.beamAngle + Math.PI / 2) * jitter * 0.12;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    for (const e of w.enemies) {
      const d = Math.hypot(e.x - TOWER.x, e.y - (TOWER.y - 26));
      const a = Math.atan2(e.y - (TOWER.y - 26), e.x - TOWER.x);
      let delta = Math.abs(((a - w.beamAngle) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
      if (d < range && delta < cone / 2 + 0.05) {
        const flare = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, 34);
        flare.addColorStop(0, 'rgba(255,255,255,0.95)');
        flare.addColorStop(0.4, 'rgba(255,209,102,0.6)');
        flare.addColorStop(1, 'rgba(255,159,28,0)');
        ctx.fillStyle = flare;
        ctx.beginPath(); ctx.arc(e.x, e.y, 34, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  const tipX = TOWER.x + Math.cos(w.beamAngle) * range * 0.92;
  const tipY = TOWER.y - 26 + Math.sin(w.beamAngle) * range * 0.92;
  const pool = ctx.createRadialGradient(tipX, tipY, 4, tipX, tipY, 120);
  pool.addColorStop(0, 'rgba(255,248,220,0.34)');
  pool.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = pool;
  ctx.beginPath(); ctx.arc(tipX, tipY, 120, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(TOWER.x, TOWER.y - 26);
  ctx.arc(TOWER.x, TOWER.y - 26, range, w.beamAngle - cone / 2, w.beamAngle + cone / 2);
  ctx.closePath(); ctx.clip();
  ctx.strokeStyle = 'rgba(255,248,220,0.5)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 14; i++) {
    const d = ((i * 61 + w.t * 190) % range);
    const a = w.beamAngle + Math.sin(i * 7.3) * cone * 0.4;
    const x = TOWER.x + Math.cos(a) * d, y = TOWER.y - 26 + Math.sin(a) * d;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 13); ctx.stroke();
  }
  ctx.restore();
}
function drawShoalAndTower(ctx, w) {
  ctx.save();
  ctx.translate(TOWER.x, TOWER.y);
  ctx.rotate(w.beamAngle + Math.PI);
  const shadow = ctx.createLinearGradient(0, 0, 300, 0);
  shadow.addColorStop(0, 'rgba(2,10,18,0.42)');
  shadow.addColorStop(1, 'rgba(2,10,18,0)');
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.moveTo(0, -26); ctx.lineTo(300, -52); ctx.lineTo(300, 52); ctx.lineTo(0, 26);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(TOWER.x, TOWER.y + 8, TOWER.shoalR * 1.22, TOWER.shoalR * 0.98, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#16262f'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = P.ink; ctx.stroke();
  ctx.strokeStyle = `rgba(232,244,248,${0.5 + 0.25 * Math.sin(w.t * 2.8)})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(TOWER.x, TOWER.y + 8, TOWER.shoalR * 1.34, TOWER.shoalR * 1.08, 0, 0.4, Math.PI * 1.75);
  ctx.stroke();
  for (const st of STATIONS) {
    const x = TOWER.x + Math.cos(st.angle) * TOWER.keeperR;
    const y = TOWER.y + Math.sin(st.angle) * TOWER.keeperR;
    const active = w.station === st.id;
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.fillStyle = active ? 'rgba(255,209,102,0.85)' : 'rgba(212,163,89,0.28)';
    ctx.fill();
    ctx.lineWidth = 2.4; ctx.strokeStyle = active ? P.beamCore : P.hudBorder; ctx.stroke();
    ctx.strokeStyle = active ? '#231600' : '#ffe9a8'; ctx.lineWidth = 1.8;
    if (st.label === 'VENT') {
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(x - 7, y + i * 4); ctx.lineTo(x + 7, y + i * 4); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(x + Math.sin(w.t * 3) * 2, y - 13, 3, 0, Math.PI * 2); ctx.fill();
    } else if (st.label === 'OIL') {
      ctx.beginPath(); ctx.ellipse(x, y, 6, 7, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 6, y - 2); ctx.lineTo(x + 6, y - 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 6, y + 3); ctx.lineTo(x + 6, y + 3); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(x, y - 8); ctx.lineTo(x + 6, y + 4); ctx.lineTo(x - 6, y + 4);
      ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y + 6, 2, 0, Math.PI * 2); ctx.fillStyle = active ? '#231600' : '#ffe9a8'; ctx.fill();
    }
    ctx.fillStyle = active ? '#231600' : '#ffe9a8';
    ctx.font = 'bold 8px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(st.label, x, st.label === 'VENT' ? y - 24 : y + 13);
    if (active) {
      ctx.strokeStyle = P.gold; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 22, w.t * 3, w.t * 3 + Math.PI * 1.4);
      ctx.stroke();
    }
  }
  if (w.overdriveT > 0) {
    ctx.strokeStyle = `rgba(255,209,102,${0.55 + 0.3 * Math.sin(w.t * 9)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(TOWER.x, TOWER.y - 26, 24 + Math.sin(w.t * 9) * 3, 0, Math.PI * 2); ctx.stroke();
  }
  const blink = w.invulnT > 0 && Math.floor(w.t * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(TOWER.x - 21, TOWER.y + 34);
  ctx.lineTo(TOWER.x - 13, TOWER.y - 18);
  ctx.lineTo(TOWER.x + 13, TOWER.y - 18);
  ctx.lineTo(TOWER.x + 21, TOWER.y + 34);
  ctx.closePath();
  ctx.fillStyle = '#e9e2d0'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = P.ink; ctx.stroke();
  ctx.fillStyle = P.crimson;
  ctx.fillRect(TOWER.x - 17, TOWER.y + 4, 34, 9);
  ctx.fillRect(TOWER.x - 15, TOWER.y + 20, 30, 8);
  ctx.beginPath(); ctx.arc(TOWER.x, TOWER.y - 26, 15, 0, Math.PI * 2);
  ctx.fillStyle = w.mode === 'over' ? '#3a3a3a' : (w.dimT > 0 ? '#8a6a2a' : P.gold);
  ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.ink; ctx.stroke();
  ctx.strokeStyle = 'rgba(4,13,18,0.65)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) {
    const a = w.t * 1.4 + (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(TOWER.x + Math.cos(a) * 5, TOWER.y - 26 + Math.sin(a) * 5);
    ctx.lineTo(TOWER.x + Math.cos(a) * 14, TOWER.y - 26 + Math.sin(a) * 14);
    ctx.stroke();
  }
  if (w.mode !== 'over' && w.dimT <= 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.2;
    const ga = w.t * 2.2;
    ctx.beginPath();
    ctx.arc(TOWER.x, TOWER.y - 26, 11, ga, ga + 1.1);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(120,40,40,0.5)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    const yy = TOWER.y + 12 + i * 8;
    ctx.beginPath();
    ctx.moveTo(TOWER.x - 18 + i, yy); ctx.lineTo(TOWER.x + 18 - i, yy);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(35,22,0,0.85)'; ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(TOWER.x + Math.cos(a) * 30, TOWER.y - 12 + Math.sin(a) * 10);
    ctx.lineTo(TOWER.x + Math.cos(a) * 30, TOWER.y - 6 + Math.sin(a) * 10);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(TOWER.x - 17, TOWER.y - 40); ctx.lineTo(TOWER.x, TOWER.y - 54); ctx.lineTo(TOWER.x + 17, TOWER.y - 40);
  ctx.closePath(); ctx.fillStyle = P.brass; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = P.ink; ctx.stroke();
  ctx.restore();
  const kx = TOWER.x + Math.cos(w.keeperAngle) * TOWER.keeperR;
  const ky = TOWER.y + Math.sin(w.keeperAngle) * TOWER.keeperR;
  ctx.beginPath(); ctx.arc(kx, ky - 3, 9, 0, Math.PI * 2);
  ctx.fillStyle = P.keeper; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = P.ink; ctx.stroke();
  ctx.beginPath(); ctx.arc(kx, ky - 12, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#f4c99b'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(kx + 10, ky - 6, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = P.gold; ctx.fill(); ctx.stroke();
}
function drawShipShape(ctx, e, w) {
  const a = Math.atan2(e.vy, e.vx) || 0;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(a);
  const flash = e.hitFlash > 0;
  if (e.type === 'skiff' || e.type === 'barge' || e.type === 'hulk' || e.type === 'dreadnought' || e.type === 'minelayer' || e.type === 'shieldfrigate') {
    const L = e.r * (e.type === 'dreadnought' ? 2.6 : 1.9);
    const W = e.r * (e.type === 'dreadnought' ? 1.5 : 1.05);
    ctx.beginPath();
    ctx.moveTo(L * 0.62, 0); ctx.lineTo(L * 0.2, -W / 2); ctx.lineTo(-L * 0.5, -W / 2);
    ctx.lineTo(-L * 0.62, 0); ctx.lineTo(-L * 0.5, W / 2); ctx.lineTo(L * 0.2, W / 2);
    ctx.closePath();
    ctx.fillStyle = flash ? '#ffffff' : (e.revealed ? P.copper : P.silhouette);
    ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = e.revealed ? P.ink : '#2d607a'; ctx.stroke();
    if (!e.revealed) {
      ctx.strokeStyle = 'rgba(150,205,235,0.8)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(L * 0.55, -W * 0.2); ctx.lineTo(-L * 0.45, -W * 0.42); ctx.stroke();
    }
    if (e.revealed) {
      ctx.fillStyle = e.type === 'skiff' ? P.sail : '#7d4a38';
      ctx.fillRect(-L * 0.18, -W * 0.3, L * 0.3, W * 0.6);
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.strokeRect(-L * 0.18, -W * 0.3, L * 0.3, W * 0.6);
      if (e.type === 'barge' || e.type === 'dreadnought') {
        ctx.fillStyle = '#54626e';
        for (let i = 0; i < 3; i++) ctx.fillRect(-L * 0.42 + i * L * 0.3, -W * 0.46, L * 0.2, W * 0.2);
      }
      if (e.type === 'dreadnought' || e.type === 'hulk') {
        ctx.fillStyle = P.brass;
        ctx.beginPath(); ctx.arc(L * 0.3, 0, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(-L * 0.3, 0, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      if (e.type === 'dreadnought') {
        ctx.fillStyle = '#3d4a55';
        ctx.fillRect(-L * 0.08, -W * 0.42, L * 0.1, W * 0.22);
        ctx.fillRect(L * 0.12, -W * 0.42, L * 0.1, W * 0.22);
        ctx.fillStyle = 'rgba(30,30,34,0.55)';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(-L * 0.1 - i * 14, -W * 0.5 - i * 7, 5 + i * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffb347';
        for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.36 + i * L * 0.22, W * 0.28, 7, 4);
        if (e.phase2) {
          ctx.strokeStyle = 'rgba(255,122,60,0.85)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, e.r * 1.05, 0, Math.PI * 2); ctx.stroke();
        }
        if (e.hp < e.maxHp * 0.55) {
          ctx.fillStyle = 'rgba(12,16,20,0.55)';
          ctx.beginPath(); ctx.ellipse(-L * 0.7, W * 0.3, L * 0.42, W * 0.3, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ff7a3c';
          ctx.beginPath(); ctx.arc(L * 0.18, W * 0.12, 8 + Math.sin(w.t * 13) * 2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = P.gold;
          ctx.beginPath(); ctx.arc(L * 0.18, W * 0.12, 4, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (e.type === 'skiff') {
        ctx.beginPath();
        ctx.moveTo(-L * 0.05, -W * 0.32); ctx.lineTo(L * 0.34, 0); ctx.lineTo(-L * 0.05, W * 0.32);
        ctx.closePath();
        ctx.fillStyle = P.sail; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = P.ink; ctx.stroke();
      }
      if (e.type === 'minelayer') {
        ctx.fillStyle = '#54626e';
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-L * 0.34 + i * L * 0.16, W * 0.34, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 1.6; ctx.stroke(); }
        ctx.strokeStyle = P.brass; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(L * 0.1, -W * 0.2); ctx.lineTo(L * 0.34, -W * 0.52); ctx.stroke();
        ctx.fillStyle = P.crimson;
        ctx.beginPath(); ctx.arc(L * 0.34, -W * 0.52, 3.4, 0, Math.PI * 2); ctx.fill();
      }
    if (e.type === 'shieldfrigate') {
        ctx.fillStyle = '#3d4a55';
        ctx.beginPath(); ctx.arc(0, 0, e.r * 0.42, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = P.teal; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.fillStyle = P.teal;
        ctx.beginPath(); ctx.arc(0, 0, e.r * 0.18, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.beginPath(); ctx.arc(L * 0.5, 0, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = P.crimson; ctx.fill();
  } else if (e.type === 'eel') {
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const x = -e.r * 1.6 + (i / 6) * e.r * 3.2;
      const y = Math.sin(w.t * 9 + e.seed + i * 1.2) * 5;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.strokeStyle = flash ? '#ffffff' : (e.revealed ? P.teal : 'rgba(5,17,24,0.85)');
    ctx.stroke();
    ctx.lineWidth = 2.4; ctx.strokeStyle = P.ink;
    ctx.beginPath(); ctx.arc(e.r * 1.55, Math.sin(w.t * 9 + e.seed + 7.2) * 5, 5, 0, Math.PI * 2);
    ctx.fillStyle = e.revealed ? P.teal : P.silhouette; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(e.r * 1.7, Math.sin(w.t * 9 + e.seed + 7.2) * 5 - 1, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = P.gold; ctx.fill();
  } else if (e.type === 'tentacle') {
    ctx.strokeStyle = 'rgba(46,196,182,0.75)'; ctx.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 16, 16 + i * 9, w.t * 2.4 + i, w.t * 2.4 + i + Math.PI * 1.25);
      ctx.stroke();
    }
    ctx.strokeStyle = P.crimson; ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(0, 16, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(1 - e.crushT / 8, 0, 1));
    ctx.stroke();
    const grow = clamp(1 - e.crushT / 8, 0.25, 1);
    ctx.beginPath();
    ctx.ellipse(2, 24, 24, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(8,10,24,0.5)'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10, 26);
    for (let i = 1; i <= 5; i++) {
      const yy = 26 - (84 * grow * i) / 5;
      const xx = -10 + i * 2.2 + Math.sin(w.t * 2.6 + e.seed + i * 1.15) * (3 + i * 1.6);
      ctx.lineTo(xx, yy);
    }
    for (let i = 5; i >= 1; i--) {
      const yy = 26 - (84 * grow * i) / 5;
      const xx = 12 - i * 0.6 + Math.sin(w.t * 2.6 + e.seed + i * 1.15) * (3 + i * 1.6);
      ctx.lineTo(xx, yy);
    }
    ctx.lineTo(12, 26);
    ctx.closePath();
    ctx.fillStyle = flash ? '#ffffff' : (e.revealed ? '#7a4a8c' : '#1d1430');
    ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.ink; ctx.stroke();
    ctx.fillStyle = P.teal;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, -12 - i * 11 * grow, 3.4, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
  if (e.revealed && e.hp < e.maxHp && e.type !== 'dreadnought') {
    const bw = e.r * 2;
    ctx.fillStyle = 'rgba(4,13,18,0.8)';
    ctx.fillRect(e.x - bw / 2, e.y - e.r - 16, bw, 6);
    ctx.fillStyle = e.hp / e.maxHp > 0.35 ? '#7be382' : P.crimson;
    ctx.fillRect(e.x - bw / 2 + 1, e.y - e.r - 15, (bw - 2) * clamp(e.hp / e.maxHp, 0, 1), 4);
  }
}
function drawEnemies(ctx, w) {
  for (const e of w.enemies) {
    if (e.revealed) {
      const g = ctx.createRadialGradient(e.x, e.y, 4, e.x, e.y, e.r * 2.1);
      g.addColorStop(0, 'rgba(255,209,102,0.20)');
      g.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 2.1, 0, Math.PI * 2); ctx.fill();
    }
    if (e.age < 0.9 && e.type !== 'tentacle') {
      ctx.strokeStyle = `rgba(255,77,79,${0.85 - e.age})`; ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 14 - e.age * 8, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const e of w.enemies) {
    if (e.wake.length > 1 && e.type !== 'tentacle') {
      ctx.strokeStyle = 'rgba(232,244,248,0.68)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      e.wake.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      ctx.fillStyle = 'rgba(232,244,248,0.55)';
      e.wake.forEach((p, i) => { if (i % 2 === 0) { ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2); ctx.fill(); } });
    }
    drawShipShape(ctx, e, w);
    if (e.hitFlash > 0.02 && e.type !== 'tentacle') {
      const fl = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, e.r * 1.8);
      fl.addColorStop(0, 'rgba(255,255,255,0.9)');
      fl.addColorStop(0.35, 'rgba(255,209,102,0.55)');
      fl.addColorStop(1, 'rgba(255,159,28,0)');
      ctx.fillStyle = fl;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.8, 0, Math.PI * 2); ctx.fill();
    }
    if (e.revealed && e.type !== 'tentacle' && e.type !== 'eel') {
      const ha = Math.atan2(e.vy, e.vx) || 0;
      ctx.fillStyle = '#ffe9a8';
      for (const off of [-0.32, 0.32]) {
        const lx = e.x + Math.cos(ha) * e.r * off * 1.6, ly = e.y + Math.sin(ha) * e.r * off * 1.6;
        ctx.beginPath(); ctx.arc(lx, ly, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (e.type === 'dreadnought' && e.phase2) {
      ctx.fillStyle = '#ff7a3c'; ctx.font = 'bold 13px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('PHASE 2 — ENRAGED', e.x, e.y - e.r - 22);
    }
    if (e.type === 'shieldfrigate') {
      ctx.strokeStyle = 'rgba(123,227,255,0.9)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.32, e.shieldA - 1.15, e.shieldA + 1.15); ctx.stroke();
      ctx.strokeStyle = 'rgba(123,227,255,0.35)'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.32, e.shieldA - 1.15, e.shieldA + 1.15); ctx.stroke();
    }
  }
  for (const m of w.mines) {
    ctx.strokeStyle = 'rgba(255,159,28,0.4)'; ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.arc(m.x, m.y, 46 + Math.sin(w.t * 5) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      ctx.beginPath(); ctx.moveTo(m.x + Math.cos(a) * 8, m.y + Math.sin(a) * 8); ctx.lineTo(m.x + Math.cos(a) * 15, m.y + Math.sin(a) * 15); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(m.x, m.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#54626e'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(m.x, m.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = Math.sin(w.t * 9) > 0 ? P.crimson : '#5c1a1c'; ctx.fill();
  }
  for (const c of w.salvage) {
    const bob = Math.sin(w.t * 4 + c.x) * 2;
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.rotate(0.2 * Math.sin(w.t * 2 + c.y));
    ctx.strokeStyle = 'rgba(123,227,130,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 17 + Math.sin(w.t * 6) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#8a6a2a'; ctx.fillRect(-11, -11, 22, 22);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 2.4; ctx.strokeRect(-11, -11, 22, 22);
    ctx.strokeStyle = P.gold; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.moveTo(0, -6); ctx.lineTo(0, 6); ctx.stroke();
    ctx.restore();
  }
  for (const s of w.shells) {
    ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = s.reflected ? P.beamCore : '#ffb347'; ctx.fill();
    ctx.lineWidth = 2.4; ctx.strokeStyle = P.ink; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,179,71,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.14, s.y - s.vy * 0.14); ctx.stroke();
    if (!s.reflected) {
      ctx.strokeStyle = 'rgba(255,159,28,0.8)'; ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(s.x, s.y, 13 + Math.sin(w.t * 10) * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}
function drawFlaresAndFx(ctx, w) {
  for (const f of w.flares) {
    const pulse = 1 + 0.12 * Math.sin(w.t * 8);
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = P.crimsonSoft; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(f.x, f.y, 52 * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.arc(f.x, f.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = P.crimson; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = P.ink; ctx.stroke();
    ctx.beginPath(); ctx.arc(f.x, f.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = P.beamCore; ctx.fill();
    ctx.strokeStyle = 'rgba(255,77,79,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(f.x, f.y - 8); ctx.lineTo(f.x + Math.sin(w.t * 11) * 4, f.y - 30); ctx.stroke();
  }
  for (const r of w.rings) {
    const cx = r.x !== undefined ? r.x : TOWER.x;
    const cy = r.y !== undefined ? r.y : TOWER.y;
    ctx.beginPath(); ctx.arc(cx, cy, r.r, 0, Math.PI * 2);
    ctx.strokeStyle = r.surf ? 'rgba(232,244,248,0.85)' : (r.emergency ? 'rgba(255,133,135,0.8)' : 'rgba(255,209,102,0.85)');
    ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r.r * 0.82, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,248,220,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  }
  for (const d of w.wreckage) {
    const fade = clamp(1 - d.t / d.life, 0, 1);
    ctx.save();
    ctx.globalAlpha = fade * 0.85;
    ctx.translate(d.x, d.y + Math.sin(w.t * 1.6 + d.seed) * 2);
    ctx.rotate(d.seed);
    ctx.fillStyle = '#6e5138';
    ctx.fillRect(-16, -3, 32, 6);
    ctx.fillRect(-8, -9, 18, 5);
    ctx.fillStyle = 'rgba(20,26,30,0.5)';
    ctx.beginPath(); ctx.ellipse(4, 6, 22, 7, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const p of w.particles) {
    ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1);
    if (p.plank) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot || 0) + p.t * 7);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.r * 2.2, -p.r * 0.5, p.r * 4.4, p.r);
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color; ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of w.floaters) {
    ctx.globalAlpha = clamp(1 - f.t / f.life, 0, 1);
    ctx.font = `bold ${f.size}px ui-monospace, monospace`;
    ctx.lineWidth = 4; ctx.strokeStyle = P.ink;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
export function renderGame(ctx, w) {
  ctx.save();
  if (w.shakeT > 0) {
    const m = w.shakeT * 14;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawOcean(ctx, w);
  drawReefs(ctx, w);
  drawBeam(ctx, w);
  drawEnemies(ctx, w);
  drawShoalAndTower(ctx, w);
  drawFlaresAndFx(ctx, w);
  const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2,8,14,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();
  if (w.mode === 'play' || w.mode === 'pause') { drawPerimeterFrame(ctx, w); drawHud(ctx, w); drawBanner(ctx, w); drawReticle(ctx, w); }
  if (w.mode === 'pause') {
    ctx.fillStyle = 'rgba(4,13,20,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 44px ui-monospace, monospace'; ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED — P TO RESUME', VIEW_W / 2, VIEW_H / 2);
  }
  if (w.mode === 'title') drawTitle(ctx, w);
  if (w.mode === 'play' && w.wave >= 4) {
    ctx.fillStyle = w.wave >= 5 ? 'rgba(255,77,79,0.05)' : 'rgba(150,90,220,0.06)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (w.mode === 'play' && w.feverT > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(w.t * 7);
    ctx.strokeStyle = `rgba(255,122,182,${0.35 + pulse * 0.3})`;
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, VIEW_W - 8, VIEW_H - 8);
    ctx.strokeStyle = `rgba(255,209,102,${0.18 + pulse * 0.14})`;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, VIEW_W - 20, VIEW_H - 20);
  }
  if (w.mode === 'over') { drawHud(ctx, w); drawGameOver(ctx, w); }
  drawDraft(ctx, w);
}
