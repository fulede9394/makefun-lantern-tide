// Tiny WebAudio lantern chimes — no audio files, everything synthesized.
let ctx = null;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ac.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.05);
}

export function playCardSound() { tone(520, 0, 0.12, 'triangle', 0.08); }
export function trickWonSound() { tone(660, 0, 0.16); tone(880, 0.1, 0.22); }
export function trickLostSound() { tone(330, 0, 0.2, 'triangle', 0.09); }
export function matchWonSound() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.34)); }
export function matchLostSound() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.36, 'triangle', 0.1)); }
