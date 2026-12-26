(() => {
  'use strict';

  const fullTurn = 2 * Math.PI;
  const variantCount = 3;
  const masterVolume = .65;
  const active = new Set();
  let context;
  let master;
  let waterNoise;
  let muted = false;
  let unavailable = false;

  function makeRandom(seed) {
    let state = seed;
    return () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) / 0x100000000;
    };
  }

  // Filter noise between two one-pole cutoff frequencies and shape the burst.
  function noise(output, rate, random, at, duration, lowHz, highHz, gain, attack, decay) {
    const start = Math.round(at * rate);
    const limit = Math.min(Math.round(duration * rate), output.length - start);
    const lowStep = 1 - Math.exp(-fullTurn * lowHz / rate);
    const highStep = 1 - Math.exp(-fullTurn * highHz / rate);
    let low = 0;
    let high = 0;
    for (let i = 0; i < limit; i++) {
      const time = i / rate;
      const sample = random() * 2 - 1;
      low += (sample - low) * lowStep;
      high += (sample - high) * highStep;
      const ramp = Math.min(1, time / attack, (duration - time) * 125);
      output[start + i] += (high - low) * gain * ramp * Math.exp(-decay * time);
    }
  }

  function tone(output, rate, at, duration, frequency, change, gain, attack, decay) {
    const start = Math.round(at * rate);
    const limit = Math.min(Math.round(duration * rate), output.length - start);
    let phase = 0;
    for (let i = 0; i < limit; i++) {
      const time = i / rate;
      const pitch = frequency + change * (1 - Math.exp(-time * 26));
      phase += fullTurn * pitch / rate;
      const ramp = Math.min(1, time / attack, (duration - time) * 125);
      output[start + i] += Math.sin(phase) * gain * ramp * Math.exp(-decay * time);
    }
  }

  function buildCreak(output, rate, random) {
    const pitch = .9 + random() * .23;
    // Low, irregular strain under short scratches of crystals rubbing.
    noise(output, rate, random, 0, .57, 130, 740, .31, .13, 3.4);
    noise(output, rate, random, .11, .52, 380, 3100, .18, .10, 3.6);
    tone(output, rate, .015, .52, 112 * pitch, -22, .052, .12, 5);
    tone(output, rate, .09, .38, 226 * pitch, 62, .047, .07, 7);
    tone(output, rate, .20, .29, 547 * pitch, 68, .036, .065, 9);
    for (let i = 0; i < 13; i++) {
      const at = .047 + i * .033 + random() * .026;
      const gain = (.075 + random() * .21) * (1 - i * .031);
      noise(output, rate, random, at, .025 + random() * .05, 660, 2100 + random() * 4300, gain, .0015, 50);
      tone(output, rate, at, .068, 550 + random() * 1200, 30 + random() * 110, gain * .13, .0016, 42);
    }
  }

  function buildCrack(output, rate, random) {
    // A broadband edge snaps first, with deeper resonances and smaller fractures following it.
    noise(output, rate, random, 0, .075, 925, 9950, 1, .0008, 55);
    noise(output, rate, random, .002, .22, 55, 920, .77, .005, 13);
    tone(output, rate, .002, .23, 82 + random() * 36, -19, .21, .0035, 17);
    tone(output, rate, .003, .18, 190 + random() * 56, -32, .11, .002, 23);
    tone(output, rate, .009, .16, 445 + random() * 88, -58, .058, .002, 29);
    for (let i = 0; i < 8; i++) {
      const at = .011 + i ** 1.35 * .013 + random() * .011;
      const gain = .7 * Math.exp(-i * .31) * (.65 + random() * .5);
      noise(output, rate, random, at, .025 + random() * .045, 760 + random() * 880, 7100 + random() * 2600, gain, .0009, 64);
      tone(output, rate, at, .085, 620 + random() * 1100, -63, gain * .105, .0018, 45);
    }
  }

  function buildScrape(output, rate, random) {
    // A short scratch with irregular crystal grains. No loop runs under the pointer.
    noise(output, rate, random, 0, .12, 420, 3100, .41, .013, 17);
    noise(output, rate, random, .013, .107, 1400, 6700, .22, .021, 23);
    for (let i = 0; i < 6; i++) {
      const at = .006 + i * .014 + random() * .009;
      noise(output, rate, random, at, .014 + random() * .013, 1900, 4500 + random() * 3200, .15 + random() * .33, .0018, 67);
    }
  }

  function buildCut(output, rate, random) {
    // A grainy release followed by the bright, short snap of the cut opening up.
    noise(output, rate, random, 0, .085, 420, 4200, .37, .014, 14);
    noise(output, rate, random, .039, .085, 1250, 9700, .81, .0011, 56);
    noise(output, rate, random, .043, .13, 110, 1520, .48, .0023, 22);
    tone(output, rate, .043, .13, 260 + random() * 75, -48, .118, .003, 26);
    for (let i = 0; i < 5; i++) {
      const at = .055 + i * .018 + random() * .009;
      noise(output, rate, random, at, .027, 1850, 7800, .46 * Math.exp(-i * .4), .0011, 65);
    }
  }

  const cues = new Map([
    ['scrape', {synth: buildScrape, duration: .13, peak: .24, seed: 27743, next: 0, buffers: []}],
    ['cut', {synth: buildCut, duration: .18, peak: .73, seed: 32887, next: 0, buffers: []}],
    ['creak', {synth: buildCreak, duration: .67, peak: .54, seed: 18437, next: 0, buffers: []}],
    ['crack', {synth: buildCrack, duration: .32, peak: .88, seed: 11783, next: 0, buffers: []}]
  ]);
  const waterCues = new Set(['splash', 'ice-drop', 'berg-drop']);

  function getBuffer(definition) {
    const index = definition.next++ % variantCount;
    if (definition.buffers[index]) return definition.buffers[index];

    const rate = context.sampleRate;
    const buffer = context.createBuffer(1, Math.ceil(definition.duration * rate), rate);
    const samples = buffer.getChannelData(0);
    definition.synth(samples, rate, makeRandom(definition.seed + index * 32771));
    let peak = 0;
    for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
    const scale = definition.peak / (peak || 1);
    for (let i = 0; i < samples.length; i++) samples[i] *= scale;
    definition.buffers[index] = buffer;
    return buffer;
  }

  function wake() {
    if (unavailable || muted) return;
    if (!context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) { unavailable = true; return; }
      try {
        context = new AudioContextClass();
        master = context.createGain();
        master.gain.value = masterVolume;
        const compressor = context.createDynamicsCompressor?.();
        if (compressor) {
          compressor.threshold.value = -9;
          compressor.knee.value = 9;
          compressor.ratio.value = 8;
          compressor.attack.value = .003;
          compressor.release.value = .10;
          master.connect(compressor);
          compressor.connect(context.destination);
        } else {
          master.connect(context.destination);
        }
      } catch {
        unavailable = true;
        return;
      }
    }
    if (context.state !== 'running') return context.resume().catch(() => {});
  }

  function waterNoiseBuffer() {
    if (waterNoise) return waterNoise;
    const random = makeRandom(59659);
    waterNoise = context.createBuffer(1, Math.ceil(context.sampleRate * 4), context.sampleRate);
    const samples = waterNoise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = random() * 2 - 1;
    return waterNoise;
  }

  function mix(pan, strength, schedule) {
    if (!context || unavailable || muted || document.hidden || !(strength > 0)) return;
    const gain = context.createGain();
    const panner = context.createStereoPanner?.();
    let output = gain;
    if (panner) {
      panner.pan.value = Number.isFinite(pan) ? Math.max(-1, Math.min(1, pan)) : 0;
      gain.connect(panner);
      output = panner;
    }
    output.connect(master);
    const sources = new Set(schedule(gain, context.currentTime + .008, Math.min(1, strength)));
    function release() {
      gain.disconnect();
      panner?.disconnect();
      active.delete(group);
    }
    const group = {gain, sources};
    if (!sources.size) { release(); return; }
    active.add(group);
    for (const source of sources) {
      source.addEventListener('ended', () => {
        source.disconnect();
        sources.delete(source);
        if (!sources.size) release();
      }, {once: true});
    }
  }

  function cue(kind, pan = 0, strength = 1) {
    if (kind === 'scrape' && context?.state !== 'running') return;
    const definition = cues.get(kind);
    if (definition) {
      mix(pan, strength, (output, start, level) => {
        const source = context.createBufferSource();
        source.buffer = getBuffer(definition);
        output.gain.value = level ** .75;
        source.connect(output);
        source.start(start);
        return [source];
      });
    } else if (waterCues.has(kind) && window.FloeWaterAudio) {
      mix(pan, strength, (output, start, level) => window.FloeWaterAudio.play({
        context, output, kind, start, strength: level, noise: waterNoiseBuffer()
      }));
    }
  }

  function animal(kind, action, pan, strength) {
    if (!window.FloeAnimalAudio) return;
    mix(pan, strength, (output, start, level) => window.FloeAnimalAudio.play({
      context, output, start, kind, action, strength: level
    }));
  }

  function setMuted(value) {
    muted = Boolean(value);
    master?.gain.setTargetAtTime(muted ? 0 : masterVolume, context.currentTime, .014);
    if (muted) stop();
  }

  function stop() {
    for (const {gain, sources} of active) {
      const now = context.currentTime;
      gain.gain.setTargetAtTime(0, now, .005);
      for (const source of sources) source.stop(now + .025);
    }
    active.clear();
  }

  window.FloeIceAudio = {wake, cue, animal, setMuted, stop};
})();
