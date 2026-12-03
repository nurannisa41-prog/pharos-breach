// PHAROS BREACH — entry point: input, fixed-step loop, screenshot staging.
import { VIEW_W, VIEW_H, TOWER } from './config.js';
import { createWorld, startGame, updateWorld, fireSignalFlare, triggerFoghornShockwave, stageShot, chooseUpgrade } from './world.js';
import { renderGame } from './render.js';
import { initAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const world = createWorld(seed);
const input = { left: false, right: false, up: false, down: false };
let mouseX = TOWER.x + 220;
let mouseY = TOWER.y - 120;
let mouseDown = false;

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}
canvas.addEventListener('mousemove', (event) => {
  const p = toGameCoords(event);
  mouseX = p.x; mouseY = p.y;
});
canvas.addEventListener('mousedown', (event) => {
  initAudio();
  const p = toGameCoords(event);
  if (world.mode === 'title' || world.mode === 'over') { startGame(world); return; }
  if (world.draft) {
    const cw = 300, gap = 26, x0 = VIEW_W / 2 - (cw * 3 + gap * 2) / 2;
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * (cw + gap);
      if (p.x >= x && p.x <= x + cw && p.y >= 230 && p.y <= 420) { chooseUpgrade(world, i); return; }
    }
    return;
  }
  if (event.button === 2) fireSignalFlare(world, p.x, p.y);
  else mouseDown = true;
});
window.addEventListener('mouseup', () => { mouseDown = false; });
canvas.addEventListener('contextmenu', (event) => event.preventDefault());
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
};
window.addEventListener('keydown', (event) => {
  initAudio();
  if (KEYMAP[event.code]) { input[KEYMAP[event.code]] = true; event.preventDefault(); }
  if (event.code === 'Space') { triggerFoghornShockwave(world); event.preventDefault(); }
  if (event.code === 'KeyE') fireSignalFlare(world, mouseX, mouseY);
  if (world.draft && (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3')) {
    chooseUpgrade(world, Number(event.code.slice(-1)) - 1);
  }
  if (event.code === 'KeyP' || event.code === 'Escape') {
    if (world.mode === 'play') world.mode = 'pause';
    else if (world.mode === 'pause') world.mode = 'play';
  }
  if (event.code === 'Enter' || event.code === 'KeyR') {
    if (world.mode === 'title' || world.mode === 'over') startGame(world);
  }
});
window.addEventListener('keyup', (event) => {
  if (KEYMAP[event.code]) input[KEYMAP[event.code]] = false;
});

if (shot) {
  stageShot(world, shot);
  renderGame(ctx, world);
  document.title = `PHAROS BREACH shot ${shot}`;
} else {
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    world.beamAngle = Math.atan2(mouseY - (TOWER.y - 26), mouseX - TOWER.x);
    world.mouseX = mouseX; world.mouseY = mouseY;
    world.focusing = mouseDown && world.mode === 'play';
    while (acc >= STEP) {
      if (world.mode === 'play' || world.mode === 'over') updateWorld(world, input, STEP);
      else world.t += STEP;
      acc -= STEP;
    }
    renderGame(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
