(() => {
  'use strict';

  const turn = 2 * Math.PI;
  const variantsPerCall = 3;
  const buffersByContext = new WeakMap();

  // Phrase entries give start, length, onset pitch, stressed pitch, release pitch and level.
  const voices = {
    penguin: {
      seed: 7381, gain: .36, air: .18, flutter: 15, roughness: .015, attack: .013,
      breath: [970, 5430], formants: [[1080, 420, .73], [2650, 820, .56], [3980, 900, .18]],
      alert: [[0, .130, 654, 792, 609, .92], [.169, .105, 665, 749, 555, .57]],
      fall: [[0, .166, 711, 892, 604, 1], [.181, .126, 658, 793, 530, .71]]
    },
    seal: {
      seed: 9737, gain: .38, air: .46, flutter: 19, roughness: .037, attack: .021,
      breath: [330, 3770], formants: [[588, 243, .86], [1375, 410, .51], [2410, 718, .25]],
      alert: [[0, .216, 219, 252, 180, 1], [.238, .117, 182, 197, 156, .39]],
      fall: [[0, .197, 220, 286, 191, 1], [.225, .180, 198, 243, 163, .68]]
    },
    fox: {
      seed: 14623, gain: .36, air: .36, flutter: 13, roughness: .025, attack: .010,
      breath: [680, 5170], formants: [[710, 256, .83], [1850, 503, .63], [3360, 740, .24]],
      alert: [[0, .155, 426, 568, 315, 1]],
      fall: [[0, .166, 469, 629, 340, 1], [.185, .113, 404, 515, 309, .54]]
    },
    bear: {
      seed: 18691, gain: .42, air: .52, flutter: 23, roughness: .050, attack: .035,
      breath: [100, 1930], formants: [[335, 218, .85], [760, 370, .44], [1260, 494, .24]],
      alert: [[0, .273, 110, 138, 91, 1]],
      fall: [[0, .241, 130, 161, 106, 1], [.233, .196, 114, 137, 89, .58]]
    }
  };

  function randomFrom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function smoothRamp(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }

  function harmonicsFor(voice, pitch, rate) {
    const maxHarmonic = Math.min(20, Math.floor(rate * .4 / pitch), Math.floor((voice.breath[1] + 1050) / pitch));
    const amplitudes = [];
    for (let harmonic = 1; harmonic <= maxHarmonic; harmonic++) {
      const frequency = pitch * harmonic;
      let resonance = .10;
      for (const [center, width, gain] of voice.formants) {
        const offset = (frequency - center) / width;
        resonance += gain * Math.exp(-.5 * offset * offset);
      }
      amplitudes.push(harmonic === 1 ? resonance + .36 : resonance / harmonic ** 1.27);
    }
    return amplitudes;
  }

  function voiceNote(samples, rate, voice, phrase, random, detune) {
    const [arrival, duration, onset, accent, release, level] = phrase;
    const start = Math.round(arrival * rate);
    const length = Math.min(samples.length - start, Math.ceil(duration * rate));
    const harmonics = harmonicsFor(voice, (onset + accent + release) * detune / 3, rate);
    const [lowHz, highHz] = voice.breath;
    const lowStep = 1 - Math.exp(-turn * lowHz / rate);
    const highStep = 1 - Math.exp(-turn * highHz / rate);
    const flutter = (voice.flutter + random() * 3.2) * turn;
    const stressAt = .27 + random() * .14;
    let phase = random() * turn;
    let slow = 0, fast = 0;
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      const position = t / duration;
      const stress = smoothRamp(position / stressAt);
      const relaxation = smoothRamp((position - stressAt) / (1 - stressAt));
      const clench = Math.sin(t * flutter);
      const pitch = onset + (accent - onset) * stress + (release - accent) * relaxation;
      phase += turn * pitch * detune * (1 + clench * voice.roughness * (1 - .48 * relaxation)) / rate;

      const sinPhase = Math.sin(phase), cosPhase = Math.cos(phase);
      let sinHarmonic = sinPhase, cosHarmonic = cosPhase, voiced = 0;
      for (const amplitude of harmonics) {
        voiced += amplitude * sinHarmonic;
        const sine = sinHarmonic * cosPhase + cosHarmonic * sinPhase;
        cosHarmonic = cosHarmonic * cosPhase - sinHarmonic * sinPhase;
        sinHarmonic = sine;
      }

      const breathSound = random() * 2 - 1;
      slow += lowStep * (breathSound - slow);
      fast += highStep * (breathSound - fast);
      const opening = smoothRamp(t / voice.attack);
      const closing = smoothRamp((duration - t) / (duration * .46));
      const gasping = voice.air * (.32 + .55 * relaxation + .24 * (1 - stress));
      const voicedEnvelope = opening * closing * (1 - .35 * relaxation) * (1 + clench * voice.roughness * 1.7);
      const breathEnvelope = Math.min(1, t / (voice.attack * .68)) * closing;
      samples[start + i] += level * (voiced * voicedEnvelope + (fast - slow) * gasping * breathEnvelope);
    }
  }

  function buildBuffer(context, voice, action, variant) {
    const notes = voice[action];
    const duration = Math.max(...notes.map(([at, length]) => at + length)) + .045;
    const rate = context.sampleRate;
    const buffer = context.createBuffer(1, Math.ceil(duration * rate), rate);
    const samples = buffer.getChannelData(0);
    const random = randomFrom(voice.seed + variant * 10903 + (action === 'fall' ? 2939 : 0));
    const detune = .94 + random() * .12;
    for (const note of notes) voiceNote(samples, rate, voice, note, random, detune);
    let peak = 0;
    for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
    const level = voice.gain * (action === 'fall' ? 1.13 : 1) / Math.max(.001, peak);
    for (let i = 0; i < samples.length; i++) samples[i] *= level;
    return buffer;
  }

  function takeBuffer(context, kind, action) {
    let cache = buffersByContext.get(context);
    if (!cache) {
      cache = new Map();
      buffersByContext.set(context, cache);
    }
    const key = kind + ':' + action;
    if (!cache.has(key)) cache.set(key, {next: 0, buffers: []});
    const pool = cache.get(key);
    const variant = pool.next++ % variantsPerCall;
    if (!pool.buffers[variant]) pool.buffers[variant] = buildBuffer(context, voices[kind], action, variant);
    return pool.buffers[variant];
  }

  function play({context, output, kind, action = 'alert', strength = 1, start} = {}) {
    if (!context || !output || !Object.hasOwn(voices, kind) || !(strength > 0)) return [];
    const intensity = Math.min(1, strength);
    const source = context.createBufferSource();
    const volume = context.createGain();
    source.buffer = takeBuffer(context, kind, action === 'fall' ? 'fall' : 'alert');
    source.playbackRate.value = .97 + intensity * .07;
    volume.gain.value = intensity ** .8;
    source.connect(volume);
    volume.connect(output);
    source.addEventListener('ended', () => {
      source.disconnect();
      volume.disconnect();
    }, {once: true});
    source.start(Number.isFinite(start) ? Math.max(context.currentTime, start) : context.currentTime);
    return [source];
  }

  window.FloeAnimalAudio = {play};
})();
