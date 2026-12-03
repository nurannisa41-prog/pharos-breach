// Procedural Web Audio: surf, foghorn, arc-lamp crackle, reef crunch, bell.
let ctx = null;
let master = null;
export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startSurf();
  } catch { ctx = null; }
}
function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}
function startSurf() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(2.5);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
}
function tone({ type = 'sine', freq = 220, freqEnd = null, dur = 0.2, gain = 0.2, filterFreq = null }) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), ctx.currentTime + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  let node = osc;
  if (filterFreq) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filterFreq;
    osc.connect(f); node = f;
  }
  node.connect(g); g.connect(master);
  osc.start(); osc.stop(ctx.currentTime + dur + 0.02);
}
function noiseBurst({ dur = 0.15, gain = 0.25, filterFreq = 1800, type = 'bandpass' }) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.05);
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(); src.stop(ctx.currentTime + dur + 0.02);
}
export const sfx = {
  foghorn() { tone({ type: 'sawtooth', freq: 92, freqEnd: 74, dur: 0.85, gain: 0.32, filterFreq: 520 }); tone({ type: 'sawtooth', freq: 138, freqEnd: 110, dur: 0.8, gain: 0.16, filterFreq: 640 }); },
  burn() { noiseBurst({ dur: 0.09, gain: 0.1, filterFreq: 2600 }); },
  wreck() { noiseBurst({ dur: 0.4, gain: 0.4, filterFreq: 320, type: 'lowpass' }); tone({ type: 'triangle', freq: 120, freqEnd: 40, dur: 0.4, gain: 0.3 }); },
  bell() { tone({ type: 'sine', freq: 1244, dur: 0.7, gain: 0.16 }); tone({ type: 'sine', freq: 1866, dur: 0.5, gain: 0.08 }); },
  deflect() { tone({ type: 'square', freq: 880, freqEnd: 1320, dur: 0.14, gain: 0.12, filterFreq: 2400 }); },
  flare() { noiseBurst({ dur: 0.25, gain: 0.16, filterFreq: 1200 }); tone({ type: 'sine', freq: 520, freqEnd: 900, dur: 0.2, gain: 0.08 }); },
  hurt() { tone({ type: 'sawtooth', freq: 180, freqEnd: 60, dur: 0.45, gain: 0.3, filterFreq: 700 }); },
  overheat() { noiseBurst({ dur: 0.5, gain: 0.22, filterFreq: 900 }); },
  wave() { tone({ type: 'triangle', freq: 196, dur: 0.3, gain: 0.16 }); setTimeout(() => tone({ type: 'triangle', freq: 294, dur: 0.35, gain: 0.16 }), 140); },
  gameover() { tone({ type: 'sawtooth', freq: 220, freqEnd: 55, dur: 1.4, gain: 0.28, filterFreq: 600 }); },
};
