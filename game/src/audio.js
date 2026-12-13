// Synthesized sound with WebAudio: no audio files, everything is an oscillator
// or a short noise burst. The context starts on the first input so browsers
// never block it, and every call is guarded so silence is never a crash.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

function tone(freqFrom, freqTo, seconds, type, gainPeak, delay = 0) {
  if (!ctx || !master) return;
  try {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  } catch {
    // A muted or busy audio stack must never break the game loop.
  }
}

function noise(seconds, filterFreq, gainPeak, delay = 0) {
  if (!ctx || !master) return;
  try {
    const t0 = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  } catch {
    // Same guard as tone(): audio is decoration, never a dependency.
  }
}

export const sfx = {
  cast() { tone(900, 300, 0.22, 'sine', 0.12); noise(0.18, 2400, 0.05); },
  splash() { noise(0.28, 900, 0.22); tone(320, 90, 0.18, 'sine', 0.08); },
  tease() { tone(660, 520, 0.07, 'sine', 0.06); },
  bite() { tone(1180, 1180, 0.09, 'square', 0.1); tone(1180, 1180, 0.09, 'square', 0.1, 0.12); },
  hook() { tone(180, 420, 0.12, 'triangle', 0.2); noise(0.1, 1600, 0.12); },
  reelTick() { tone(1400, 1100, 0.03, 'square', 0.03); },
  caught() { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.14, i * 0.08)); },
  snap() { noise(0.12, 4000, 0.3); tone(1400, 120, 0.25, 'sawtooth', 0.12); },
  escape() { tone(500, 160, 0.3, 'sine', 0.12); },
  coin() { tone(1568, 1568, 0.08, 'square', 0.07); tone(2093, 2093, 0.16, 'square', 0.07, 0.07); },
  over() { [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.97, 0.22, 'triangle', 0.14, i * 0.16)); },
  ui() { tone(740, 740, 0.05, 'sine', 0.06); },
};
