// Meridian Street Soccer — audio.js
// One job: every sound in the game, synthesized live with WebAudio.
// No audio files exist; every kick, whistle and cheer is built from oscillators
// and filtered noise, so the game loads nothing over the network.

let audioCtx = null;
let crowdGain = null;
let crowdSource = null;

export function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioCtx = new Ctor();
  // A quiet looping crowd bed: brown-ish noise through a low-pass filter.
  const length = audioCtx.sampleRate * 2;
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  crowdSource = audioCtx.createBufferSource();
  crowdSource.buffer = buffer;
  crowdSource.loop = true;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  crowdGain = audioCtx.createGain();
  crowdGain.gain.value = 0.035;
  crowdSource.connect(filter).connect(crowdGain).connect(audioCtx.destination);
  crowdSource.start();
  return audioCtx;
}

function thump(frequency, duration, volume) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, frequency * 0.4), ctx.currentTime + duration);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export function playKick(hard) {
  thump(hard ? 150 : 110, hard ? 0.14 : 0.09, hard ? 0.5 : 0.32);
}

export function playPass() {
  thump(190, 0.07, 0.22);
}

export function playBounce() {
  thump(90, 0.05, 0.12);
}

export function playWhistle(times) {
  const ctx = ensureAudio();
  if (!ctx) return;
  for (let k = 0; k < times; k++) {
    const start = ctx.currentTime + k * 0.42;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2350, start);
    osc.frequency.setValueAtTime(2650, start + 0.09);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
    gain.gain.setValueAtTime(0.14, start + 0.28);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.38);
  }
}

// A goal cheer: the crowd bed swells and a burst of bright noise washes over it.
export function playCheer() {
  const ctx = ensureAudio();
  if (!ctx) return;
  if (crowdGain) {
    crowdGain.gain.setValueAtTime(0.035, ctx.currentTime);
    crowdGain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.25);
    crowdGain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 2.6);
  }
  const length = ctx.sampleRate * 1.6;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1100;
  const gain = ctx.createGain();
  gain.gain.value = 0.5;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}
