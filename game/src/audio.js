// Every sound the garden makes, synthesized with WebAudio — no audio files.
// Short oscillator blips: a pluck for planting, a splash for watering, a
// chime for harvest, a coin ping for buying, and a soft chord when a day ends.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = undefined;
      }
    }
    if (context && context.state === 'suspended') void context.resume();
    return context || null;
  }

  function tone(freq, when, length, type, gain) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0.0001, ctx.currentTime + when);
    amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + when + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + length);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + length + 0.05);
  }

  function noise(when, length, gain) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const size = Math.floor(ctx.sampleRate * length);
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < size; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / size);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start(ctx.currentTime + when);
  }

  return {
    plant() { tone(420, 0, 0.12, 'triangle', 0.12); tone(630, 0.06, 0.1, 'triangle', 0.08); },
    water() { noise(0, 0.25, 0.15); tone(300, 0.05, 0.15, 'sine', 0.06); },
    harvest() { tone(523, 0, 0.1, 'triangle', 0.12); tone(659, 0.07, 0.1, 'triangle', 0.12); tone(784, 0.14, 0.18, 'triangle', 0.12); },
    buy() { tone(880, 0, 0.08, 'square', 0.05); tone(1174, 0.07, 0.12, 'square', 0.05); },
    weed() { noise(0, 0.12, 0.1); },
    refill() { tone(392, 0, 0.1, 'sine', 0.08); tone(523, 0.09, 0.14, 'sine', 0.08); },
    day() { tone(262, 0, 0.15, 'triangle', 0.08); tone(330, 0.12, 0.15, 'triangle', 0.08); tone(392, 0.24, 0.25, 'triangle', 0.08); },
    error() { tone(160, 0, 0.12, 'sawtooth', 0.05); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
  };
}
