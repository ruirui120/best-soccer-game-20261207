function createTone(context, frequency, duration, type = 'sine', volume = 0.04, delay = 0) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, context.currentTime + delay);
  gain.gain.setValueAtTime(0.0001, context.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(volume, context.currentTime + delay + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + delay + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(context.currentTime + delay);
  oscillator.stop(context.currentTime + delay + duration + 0.03);
}

function createCrowdBurst(context, volume = 0.06) {
  const length = Math.floor(context.sampleRate * 0.55);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) {
    const envelope = 1 - index / length;
    data[index] = (Math.sin(index * 0.17) * 0.35 + Math.random() * 0.65) * envelope;
  }
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  filter.type = 'bandpass';
  filter.frequency.value = 1250;
  filter.Q.value = 0.8;
  gain.gain.value = volume;
  source.buffer = buffer;
  source.connect(filter).connect(gain).connect(context.destination);
  source.start();
}

export function createAudio() {
  let context = null;

  function ensureContext() {
    if (context) return context;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
    return context;
  }

  function unlock() {
    const audioContext = ensureContext();
    if (audioContext?.state === 'suspended') audioContext.resume();
  }

  function playPass() {
    const audioContext = ensureContext();
    if (!audioContext) return;
    unlock();
    createTone(audioContext, 280, 0.1, 'triangle', 0.035);
    createTone(audioContext, 420, 0.08, 'sine', 0.018, 0.035);
  }

  function playShot() {
    const audioContext = ensureContext();
    if (!audioContext) return;
    unlock();
    createTone(audioContext, 110, 0.22, 'sawtooth', 0.055);
    createTone(audioContext, 185, 0.3, 'triangle', 0.045, 0.04);
  }

  function playTackle() {
    const audioContext = ensureContext();
    if (!audioContext) return;
    unlock();
    createTone(audioContext, 95, 0.08, 'square', 0.035);
    createTone(audioContext, 55, 0.12, 'triangle', 0.028, 0.02);
  }

  function playGoal() {
    const audioContext = ensureContext();
    if (!audioContext) return;
    unlock();
    createTone(audioContext, 392, 0.24, 'sawtooth', 0.06);
    createTone(audioContext, 523, 0.34, 'sawtooth', 0.07, 0.08);
    createTone(audioContext, 784, 0.48, 'triangle', 0.05, 0.17);
    createCrowdBurst(audioContext, 0.085);
  }

  function playWhistle() {
    const audioContext = ensureContext();
    if (!audioContext) return;
    unlock();
    createTone(audioContext, 1600, 0.18, 'sine', 0.045);
    createTone(audioContext, 1320, 0.25, 'sine', 0.045, 0.2);
  }

  return { unlock, playPass, playShot, playTackle, playGoal, playWhistle };
}
