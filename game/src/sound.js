// Small synthesised bleeps through WebAudio: no audio files, nothing to load.
// The context is created on the first user gesture; until then every call is
// a silent no-op, which also keeps the headless screenshot runs quiet.
let context = null;

function audio() {
  if (context) return context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    return context;
  } catch {
    return null;
  }
}

function tone(frequency, startIn, length, type, volume) {
  const ctx = audio();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    const start = ctx.currentTime + startIn;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + length + 0.05);
  } catch {
    // Sound is garnish: a failure here must never break the game.
  }
}

/** Play one named sound: key, guess, shift, freeze, win, lose or error. */
export function playSound(name) {
  if (name === 'key') tone(660, 0, 0.06, 'sine', 0.05);
  else if (name === 'guess') tone(440, 0, 0.09, 'triangle', 0.08);
  else if (name === 'error') tone(160, 0, 0.12, 'square', 0.05);
  else if (name === 'freeze') {
    tone(520, 0, 0.1, 'sine', 0.07);
    tone(780, 0.09, 0.12, 'sine', 0.07);
  } else if (name === 'shift') {
    tone(520, 0, 0.09, 'sine', 0.08);
    tone(392, 0.08, 0.09, 'sine', 0.08);
    tone(330, 0.16, 0.12, 'sine', 0.08);
  } else if (name === 'win') {
    tone(523, 0, 0.12, 'triangle', 0.09);
    tone(659, 0.11, 0.12, 'triangle', 0.09);
    tone(784, 0.22, 0.2, 'triangle', 0.09);
  } else if (name === 'lose') {
    tone(392, 0, 0.14, 'triangle', 0.08);
    tone(330, 0.13, 0.14, 'triangle', 0.08);
    tone(262, 0.26, 0.22, 'triangle', 0.08);
  }
}
