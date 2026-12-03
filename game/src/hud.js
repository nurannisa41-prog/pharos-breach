// PHAROS BREACH hud — score pills, boss bar, wave banner, title and game-over panels.
import { VIEW_W, VIEW_H, TOWER, PALETTE as P, clamp } from './config.js';
import { waveNameFor } from './waves.js';

export function hudPill(ctx, x, y, wdt, hgt) {
  ctx.beginPath();
  ctx.roundRect(x, y, wdt, hgt, 10);
  ctx.fillStyle = 'rgba(5,16,23,0.84)'; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = P.hudBorder; ctx.stroke();
}
export function drawPerimeterFrame(ctx, w) {
  ctx.save();
  ctx.strokeStyle = 'rgba(212,163,89,0.4)'; ctx.lineWidth = 2;
  const corners = [[10, 10, 1, 1], [VIEW_W - 10, 10, -1, 1], [10, VIEW_H - 10, 1, -1], [VIEW_W - 10, VIEW_H - 10, -1, -1]];
  for (const [x, y, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x + sx * 34, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * 34);
    ctx.stroke();
    ctx.fillStyle = 'rgba(212,163,89,0.55)';
    ctx.beginPath(); ctx.arc(x + sx * 6, y + sy * 6, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(212,163,89,0.5)';
  ctx.font = 'bold 12px ui-monospace, monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('N', VIEW_W / 2, 12);
  ctx.fillText('W', 12, VIEW_H / 2);
  ctx.fillText('E', VIEW_W - 12, VIEW_H / 2);
  ctx.restore();
}
export function drawReticle(ctx, w) {
  if (w.mode !== 'play' || w.mouseX === undefined) return;
  const x = w.mouseX, y = w.mouseY;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,248,220,0.9)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 17, y); ctx.lineTo(x - 7, y);
  ctx.moveTo(x + 7, y); ctx.lineTo(x + 17, y);
  ctx.moveTo(x, y - 17); ctx.lineTo(x, y - 7);
  ctx.moveTo(x, y + 7); ctx.lineTo(x, y + 17);
  ctx.stroke();
  if (w.flareCd > 0) {
    ctx.strokeStyle = P.crimson; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - w.flareCd / 4));
    ctx.stroke();
  }
  if (w.heat > 70) {
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
export function drawHud(ctx, w) {
  ctx.textBaseline = 'middle';
  hudPill(ctx, VIEW_W / 2 - 176, 12, 352, 68);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 11px ui-monospace, monospace';
  ctx.fillText('SCORE', VIEW_W / 2 - 100, 27);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px ui-monospace, monospace';
  ctx.fillText(String(Math.floor(w.score)).padStart(6, '0'), VIEW_W / 2 - 42, 51);
  ctx.fillStyle = w.combo > 1 ? P.gold : '#9fb6c4';
  ctx.font = 'bold 22px ui-monospace, monospace';
  ctx.fillText(`x${w.combo % 1 ? w.combo.toFixed(1) : w.combo}`, VIEW_W / 2 + 112, 45);
  if (w.feverT > 0) {
    ctx.fillStyle = '#ff7ab6'; ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.fillText(`FEVER x2 ${w.feverT.toFixed(1)}s`, VIEW_W / 2 + 112, 65);
  } else if (w.chain > 0) {
    ctx.fillStyle = '#7be3ff'; ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillText(`CHAIN ${w.chain}`, VIEW_W / 2 + 112, 63);
    ctx.fillStyle = '#16222b'; ctx.fillRect(VIEW_W / 2 + 76, 70, 72, 5);
    ctx.fillStyle = '#7be3ff';
    ctx.fillRect(VIEW_W / 2 + 77, 71, 70 * clamp(w.comboT / (w.mods.chainDecay + 0.9), 0, 1), 3);
  }
  if (w.overdriveT > 0) {
    ctx.fillStyle = P.crimsonSoft; ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.fillText('2x OVERDRIVE', VIEW_W / 2 - 100, 65);
  }
  if (w.upgradesTaken && w.upgradesTaken.length > 0) {
    const taken = w.upgradesTaken.slice(0, 6);
    const rowW = taken.length * 34;
    taken.forEach((id, i) => {
      const cx = VIEW_W / 2 - rowW / 2 + 17 + i * 34, cy = 96;
      ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(5,16,23,0.88)'; ctx.fill();
      ctx.lineWidth = 1.8; ctx.strokeStyle = P.gold; ctx.stroke();
      ctx.save(); ctx.translate(cx, cy); ctx.scale(0.46, 0.46);
      drawUpgradeIcon(ctx, id, 0, 0);
      ctx.restore();
    });
  }
  hudPill(ctx, 14, 12, 246, 88);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 12px ui-monospace, monospace';
  ctx.fillText('BEACON INTEGRITY', 27, 29);
  for (let i = 0; i < Math.max(3, w.lives); i++) {
    const x = 40 + i * 31, y = 55;
    ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fillStyle = i < w.lives ? P.gold : '#2c3a44'; ctx.fill();
    ctx.lineWidth = 2.4; ctx.strokeStyle = P.ink; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = i < w.lives ? P.beamCore : '#16222b'; ctx.fill();
  }
  ctx.fillStyle = '#9fb6c4'; ctx.font = 'bold 11px ui-monospace, monospace';
  ctx.fillText('HEAT', 154, 48);
  ctx.fillStyle = '#16222b'; ctx.fillRect(154, 56, 86, 8);
  ctx.fillStyle = w.heat > 75 ? P.crimson : P.brass;
  ctx.fillRect(155, 57, 84 * clamp(w.heat / 100, 0, 1), 6);
  ctx.fillStyle = '#9fb6c4';
  ctx.fillText('STEAM', 154, 76);
  ctx.fillStyle = '#16222b'; ctx.fillRect(154, 84, 86, 8);
  ctx.fillStyle = P.teal;
  ctx.fillRect(155, 85, 84 * clamp(w.steam / 100, 0, 1), 6);
  hudPill(ctx, VIEW_W - 290, 12, 276, 80);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 21px ui-monospace, monospace';
  ctx.fillText(`WAVE ${String(w.wave).padStart(2, '0')} — ${waveNameFor(w)}`, VIEW_W - 30, 35);
  ctx.fillStyle = '#16222b'; ctx.fillRect(VIEW_W - 274, 54, 244, 8);
  ctx.fillStyle = P.gold;
  ctx.fillRect(VIEW_W - 273, 55, 242 * clamp(w.waveT / w.waveDur, 0, 1), 6);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fb6c4'; ctx.font = 'bold 13px ui-monospace, monospace';
  ctx.fillText(`HOSTILES ${w.enemies.length} · KILLS ${w.kills} · UPGRADES ${w.upgradesTaken.length}`, VIEW_W - 30, 74);
  const boss = w.enemies.find((e) => e.type === 'dreadnought');
  if (boss) {
    hudPill(ctx, VIEW_W / 2 - 230, VIEW_H - 90, 460, 44);
    ctx.textAlign = 'center';
    ctx.fillStyle = P.crimsonSoft; ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillText('IRONCLAD DREADNOUGHT', VIEW_W / 2, VIEW_H - 78);
    ctx.fillStyle = '#16222b'; ctx.fillRect(VIEW_W / 2 - 214, VIEW_H - 66, 428, 10);
    ctx.fillStyle = P.crimson;
    ctx.fillRect(VIEW_W / 2 - 213, VIEW_H - 65, 426 * clamp(boss.hp / boss.maxHp, 0, 1), 8);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(232,244,248,0.82)';
  ctx.font = 'bold 13px ui-monospace, monospace';
  ctx.fillText('MOUSE aim beam · HOLD focus lance · RIGHT-CLICK/E flare lure · WASD keeper stations · SPACE foghorn', VIEW_W / 2, VIEW_H - 16);
  if (w.flareCd > 0) {
    ctx.fillStyle = P.crimsonSoft; ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillText(`FLARE ${w.flareCd.toFixed(1)}s`, VIEW_W / 2, VIEW_H - 36);
  }
}
export function drawBanner(ctx, w) {
  if (w.bannerT <= 0 || w.mode !== 'play') return;
  const a = clamp(w.bannerT / 0.5, 0, 1);
  ctx.save(); ctx.globalAlpha = a;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 46px ui-monospace, monospace';
  ctx.lineWidth = 7; ctx.strokeStyle = P.ink;
  const text = `WAVE ${String(w.wave).padStart(2, '0')} — ${waveNameFor(w)}`;
  ctx.strokeText(text, VIEW_W / 2, 150);
  ctx.fillStyle = P.gold;
  ctx.fillText(text, VIEW_W / 2, 150);
  ctx.restore();
}
export function drawTitle(ctx, w) {
  ctx.fillStyle = 'rgba(4,13,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 74px ui-monospace, monospace';
  ctx.lineWidth = 9; ctx.strokeStyle = P.ink;
  ctx.strokeText('PHAROS BREACH', VIEW_W / 2, 196);
  ctx.fillStyle = P.gold;
  ctx.fillText('PHAROS BREACH', VIEW_W / 2, 196);
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillStyle = '#e8f4f8';
  ctx.fillText('Sweep the searchlight. Lure the ghost fleet onto the reefs. Keep the beacon lit.', VIEW_W / 2, 252);
  ctx.font = 'bold 17px ui-monospace, monospace';
  ctx.fillStyle = '#ffe9a8';
  const lines = [
    'MOUSE — aim the beam      HOLD CLICK — focus lance (watch the heat)',
    'RIGHT-CLICK / E — signal flare: ships chase it onto the rocks',
    'WASD — run the keeper to VENT, OIL and BELL stations',
    'SPACE — foghorn shockwave: knockback + deflect mortar shells',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 318 + i * 34));
  ctx.font = 'bold 26px ui-monospace, monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CLICK OR PRESS ENTER TO LIGHT THE BEACON', VIEW_W / 2, 512);
  if (w.best > 0) {
    ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.fillStyle = P.teal;
    ctx.fillText(`BEST ${String(w.best).padStart(6, '0')}`, VIEW_W / 2, 552);
  }
}
export function drawGameOver(ctx, w) {
  const s = w.finalStats || { score: w.score, wave: w.wave, wrecks: w.wrecks, maxCombo: w.maxCombo, kills: w.kills, best: w.best };
  ctx.fillStyle = 'rgba(4,13,20,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = VIEW_W / 2 - 300, y = 150, wdt = 600, hgt = 400;
  ctx.beginPath(); ctx.roundRect(x, y, wdt, hgt, 16);
  ctx.fillStyle = 'rgba(8,22,32,0.96)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = P.hudBorder; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = P.hudBorder; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 14, y + 16); ctx.lineTo(VIEW_W / 2, y + 6); ctx.lineTo(VIEW_W / 2 + 14, y + 16);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(VIEW_W / 2, y + 24, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#3a3a3a'; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = P.crimsonSoft; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(VIEW_W / 2 - 6, y + 19); ctx.lineTo(VIEW_W / 2 + 2, y + 25); ctx.lineTo(VIEW_W / 2 - 2, y + 30); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 120, y + 40); ctx.lineTo(VIEW_W / 2 - 24, y + 40);
  ctx.moveTo(VIEW_W / 2 + 24, y + 40); ctx.lineTo(VIEW_W / 2 + 120, y + 40);
  ctx.strokeStyle = P.hudBorder; ctx.lineWidth = 2; ctx.stroke();
  ctx.font = 'bold 44px ui-monospace, monospace';
  ctx.fillStyle = P.crimsonSoft;
  ctx.fillText('GAME OVER', VIEW_W / 2, y + 74);
  ctx.font = 'bold 17px ui-monospace, monospace';
  ctx.fillStyle = '#e8f4f8';
  ctx.fillText('BEACON EXTINGUISHED', VIEW_W / 2, y + 110);
  ctx.font = 'bold 15px ui-monospace, monospace';
  ctx.fillStyle = '#9fb6c4';
  ctx.fillText('FINAL SCORE', VIEW_W / 2, y + 148);
  ctx.font = 'bold 56px ui-monospace, monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(Math.floor(s.score)).padStart(6, '0'), VIEW_W / 2, y + 192);
  ctx.font = 'bold 19px ui-monospace, monospace';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`WAVE REACHED ${s.wave}    REEF WRECKS ${s.wrecks}`, VIEW_W / 2, y + 250);
  ctx.fillText(`MAX COMBO x${s.maxCombo % 1 ? s.maxCombo.toFixed(1) : s.maxCombo}    KILLS ${s.kills}`, VIEW_W / 2, y + 284);
  ctx.fillStyle = '#7be3ff';
  ctx.fillText(`BEST CHAIN ${s.bestChain || 0}    UPGRADES ${s.upgrades || 0}`, VIEW_W / 2, y + 310);
  ctx.fillStyle = P.teal;
  ctx.fillText(`HIGH SCORE ${String(Math.floor(s.best)).padStart(6, '0')}`, VIEW_W / 2, y + 336);
  if (s.score >= s.best && s.best > 0) {
    ctx.save();
    ctx.translate(VIEW_W / 2 + 210, y + 150);
    ctx.rotate(0.32);
    ctx.fillStyle = P.crimson;
    ctx.beginPath(); ctx.roundRect(-62, -15, 124, 30, 6); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.fillText('NEW BEST!', 0, 1);
    ctx.restore();
  }
  ctx.font = 'bold 22px ui-monospace, monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('[ ENTER / CLICK ] PLAY AGAIN', VIEW_W / 2, y + 360);
}

function drawUpgradeIcon(ctx, id, cx, cy) {
  ctx.save();
  ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (id === 'lens') {
    ctx.strokeStyle = P.gold; ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.gold;
    for (let a = 0; a < 8; a++) { const t = a * Math.PI / 4; ctx.beginPath(); ctx.moveTo(cx + Math.cos(t) * 20, cy + Math.sin(t) * 20); ctx.lineTo(cx + Math.cos(t) * 26, cy + Math.sin(t) * 26); ctx.stroke(); }
  } else if (id === 'wide') {
    ctx.fillStyle = 'rgba(255,209,102,0.85)';
    ctx.beginPath(); ctx.moveTo(cx - 24, cy - 4); ctx.lineTo(cx + 24, cy - 20); ctx.lineTo(cx + 24, cy + 20); ctx.lineTo(cx - 24, cy + 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(cx - 22, cy); ctx.lineTo(cx + 22, cy - 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 22, cy); ctx.lineTo(cx + 22, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 22, cy); ctx.lineTo(cx + 22, cy + 12); ctx.stroke();
    ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(cx - 24, cy, 6, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'oil') {
    ctx.fillStyle = P.crimson;
    ctx.beginPath(); ctx.moveTo(cx, cy - 24); ctx.bezierCurveTo(cx + 16, cy - 2, cx + 13, cy + 16, cx, cy + 20); ctx.bezierCurveTo(cx - 13, cy + 16, cx - 16, cy - 2, cx, cy - 24); ctx.fill();
    ctx.fillStyle = '#ffb3a0'; ctx.beginPath(); ctx.arc(cx - 5, cy + 6, 4, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'steam') {
    ctx.strokeStyle = P.teal; ctx.beginPath(); ctx.roundRect(cx - 13, cy - 18, 26, 38, 12); ctx.stroke();
    ctx.fillStyle = 'rgba(79,209,197,0.5)'; ctx.fillRect(cx - 10, cy + 2, 20, 15);
    ctx.fillStyle = '#dff2fb';
    ctx.beginPath(); ctx.arc(cx - 4, cy + 8, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 4, cy + 12, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 1, cy - 2, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.teal; ctx.beginPath(); ctx.moveTo(cx - 6, cy - 24); ctx.lineTo(cx - 6, cy - 18); ctx.moveTo(cx + 6, cy - 24); ctx.lineTo(cx + 6, cy - 18); ctx.stroke();
  } else if (id === 'lamp') {
    ctx.strokeStyle = P.gold; ctx.beginPath(); ctx.roundRect(cx - 12, cy - 16, 24, 34, 5); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(cx, cy + 1, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.gold; ctx.beginPath(); ctx.moveTo(cx - 16, cy - 16); ctx.lineTo(cx + 16, cy - 16); ctx.moveTo(cx - 16, cy + 18); ctx.lineTo(cx + 16, cy + 18); ctx.stroke();
  } else if (id === 'magnet') {
    ctx.strokeStyle = P.crimson; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(cx, cy - 2, 15, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 15, cy - 2); ctx.lineTo(cx - 15, cy + 14); ctx.moveTo(cx + 15, cy - 2); ctx.lineTo(cx + 15, cy + 14); ctx.stroke();
    ctx.fillStyle = '#e8f4f8'; ctx.fillRect(cx - 20, cy + 12, 10, 8); ctx.fillRect(cx + 10, cy + 12, 10, 8);
  } else if (id === 'chain') {
    ctx.strokeStyle = '#7be3ff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx - 10, cy, 13, 8, -0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx + 10, cy, 13, 8, -0.5, 0, Math.PI * 2); ctx.stroke();
  } else if (id === 'spikes') {
    ctx.fillStyle = '#ff7a3c';
    ctx.beginPath(); ctx.moveTo(cx - 24, cy + 16); ctx.lineTo(cx - 12, cy - 14); ctx.lineTo(cx - 4, cy + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.moveTo(cx - 6, cy + 16); ctx.lineTo(cx + 6, cy - 22); ctx.lineTo(cx + 16, cy + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff7a3c';
    ctx.beginPath(); ctx.moveTo(cx + 10, cy + 16); ctx.lineTo(cx + 20, cy - 8); ctx.lineTo(cx + 26, cy + 16); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = P.gold;
    ctx.beginPath(); ctx.moveTo(cx, cy - 20); ctx.lineTo(cx + 16, cy); ctx.lineTo(cx, cy + 20); ctx.lineTo(cx - 16, cy); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawDraft(ctx, w) {
  if (!w.draft) return;
  ctx.fillStyle = 'rgba(4,13,20,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 36px ui-monospace, monospace';
  ctx.lineWidth = 6; ctx.strokeStyle = P.ink;
  ctx.strokeText('WAVE CLEARED — CHOOSE AN UPGRADE', VIEW_W / 2, 162);
  ctx.fillStyle = P.gold;
  ctx.fillText('WAVE CLEARED — CHOOSE AN UPGRADE', VIEW_W / 2, 162);
  const cw = 300, ch = 220, gap = 26, x0 = VIEW_W / 2 - (cw * 3 + gap * 2) / 2, y0 = 216;
  w.draft.options.forEach((u, i) => {
    const x = x0 + i * (cw + gap);
    ctx.beginPath(); ctx.roundRect(x, y0, cw, ch, 14);
    ctx.fillStyle = 'rgba(8,22,32,0.97)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = i === 0 ? P.gold : P.hudBorder; ctx.stroke();
    ctx.fillStyle = i === 0 ? 'rgba(212,163,89,0.22)' : 'rgba(84,98,110,0.22)';
    ctx.beginPath(); ctx.roundRect(x + 3, y0 + 3, cw - 6, 44, 12); ctx.fill();
    ctx.fillStyle = P.crimsonSoft; ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.fillText(`[ ${i + 1} ]`, x + cw / 2, y0 + 25);
    const icx = x + cw / 2, icy = y0 + 88;
    const disc = ctx.createRadialGradient(icx, icy, 4, icx, icy, 36);
    disc.addColorStop(0, 'rgba(255,209,102,0.2)');
    disc.addColorStop(1, 'rgba(212,163,89,0.04)');
    ctx.beginPath(); ctx.arc(icx, icy, 36, 0, Math.PI * 2);
    ctx.fillStyle = disc; ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(212,163,89,0.65)'; ctx.stroke();
    ctx.save(); ctx.translate(icx, icy); ctx.scale(1.35, 1.35);
    drawUpgradeIcon(ctx, u.id, 0, 0);
    ctx.restore();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px ui-monospace, monospace';
    ctx.fillText(u.name, x + cw / 2, y0 + 140);
    ctx.fillStyle = '#9fb6c4'; ctx.font = 'bold 15px ui-monospace, monospace';
    const words = u.desc.split(' ');
    let line = '', ly = y0 + 168;
    for (const word of words) {
      if ((line + ' ' + word).length > 26) { ctx.fillText(line, x + cw / 2, ly); ly += 22; line = word; }
      else line = line ? line + ' ' + word : word;
    }
    ctx.fillText(line, x + cw / 2, ly);
    ctx.fillStyle = P.teal; ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillText(i === 0 ? 'AUTO-PICK IN ' + Math.max(0, 4 - w.draft.t).toFixed(1) + 's' : 'PRESS ' + (i + 1), x + cw / 2, y0 + ch - 26);
  });
  ctx.fillStyle = '#e8f4f8'; ctx.font = 'bold 15px ui-monospace, monospace';
  ctx.fillText('PRESS 1 / 2 / 3 OR CLICK A CARD', VIEW_W / 2, y0 + ch + 38);
}
