(() => {
  'use strict';

  const silence = .0001;
  let variation = 0;

  function randomFor(kind) {
    let seed = [30747, 24659, 61717][['splash', 'ice-drop', 'berg-drop'].indexOf(kind)] ^
      Math.imul(++variation, 0x75a239);
    return () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    };
  }

  function waterVoice(context, output, start, intensity, noise, random, sources) {
    function schedule(source, filters, level, delay, attack, body, duration, offset) {
      const at = start + delay;
      const amp = context.createGain();
      const peak = Math.max(silence, level * intensity);
      amp.gain.setValueAtTime(silence, at);
      amp.gain.exponentialRampToValueAtTime(peak, at + attack);
      amp.gain.exponentialRampToValueAtTime(Math.max(silence, peak * .26), at + body);
      amp.gain.exponentialRampToValueAtTime(silence, at + duration);
      const nodes = [source, ...filters, amp];
      for (let i = 1; i < nodes.length; i++) nodes[i - 1].connect(nodes[i]);
      amp.connect(output);
      source.addEventListener('ended', () => { for (const node of nodes) node.disconnect(); }, {once: true});
      if (offset === undefined) source.start(at);
      else source.start(at, offset);
      source.stop(at + duration + .012);
      sources.push(source);
    }

    function wash({delay = 0, attack = .004, body, duration, low, high, tailHigh = high, level}) {
      if (!noise?.duration) return;
      const source = context.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const lowPass = context.createBiquadFilter();
      const highPass = context.createBiquadFilter();
      highPass.type = 'highpass';
      highPass.frequency.value = low;
      highPass.Q.value = .55;
      lowPass.type = 'lowpass';
      lowPass.Q.value = .7;
      lowPass.frequency.setValueAtTime(high, start + delay);
      lowPass.frequency.exponentialRampToValueAtTime(tailHigh, start + delay + duration);
      schedule(source, [highPass, lowPass], level, delay, attack, body, duration, random() * noise.duration);
    }

    function pressure({delay = 0, attack = .009, body, duration, pitch, settle, end, level, shape = 'sine'}) {
      const voice = context.createOscillator();
      const at = start + delay;
      voice.type = shape;
      voice.frequency.setValueAtTime(pitch, at);
      voice.frequency.exponentialRampToValueAtTime(settle, at + body);
      voice.frequency.exponentialRampToValueAtTime(end, at + duration);
      schedule(voice, [], level, delay, attack, body, duration);
    }

    function droplets({count, start: delay, spacing, scale, pitch, scatter}) {
      for (let i = 0; i < count; i++) {
        const at = delay + i * spacing + random() * scatter;
        const frequency = pitch * (.72 + random() * .76);
        const gain = scale * (.54 + random() * .46) * Math.exp(-i * .18);
        pressure({
          delay: at, attack: .002, body: .012 + random() * .009, duration: .036 + random() * .034,
          pitch: frequency * .62, settle: frequency * 1.16, end: frequency * 1.34, level: gain
        });
      }
    }

    return {wash, pressure, droplets};
  }

  function animalSplash({wash, pressure, droplets}) {
    // A quick displacement, bright spray, then a few short rising bubbles.
    wash({attack: .006, body: .051, duration: .22, low: 72, high: 2300, tailHigh: 420, level: .75});
    wash({delay: .014, attack: .021, body: .095, duration: .42, low: 720, high: 8250, tailHigh: 1700, level: .56});
    pressure({delay: .009, attack: .012, body: .061, duration: .154, pitch: 208, settle: 118, end: 75, level: .12});
    droplets({count: 8, start: .043, spacing: .039, scale: .062, pitch: 490, scatter: .045});
  }

  function shardDrop({wash, pressure, droplets}) {
    // A rigid lump punches the water before the displaced spray fans out.
    wash({attack: .005, body: .072, duration: .35, low: 35, high: 1140, tailHigh: 280, level: 1.11});
    pressure({attack: .008, body: .075, duration: .24, pitch: 137, settle: 72, end: 43, level: .24});
    wash({delay: .022, attack: .049, body: .148, duration: .64, low: 390, high: 6320, tailHigh: 1350, level: .79});
    wash({delay: .13, attack: .057, body: .173, duration: .52, low: 125, high: 1250, tailHigh: 480, level: .38});
    droplets({count: 9, start: .10, spacing: .041, scale: .071, pitch: 336, scatter: .070});
  }

  function bergDrop({wash, pressure, droplets}) {
    // Long ice resonance and a low hit give this fall mass, followed by rolling wash.
    wash({attack: .011, body: .16, duration: .63, low: 28, high: 510, tailHigh: 145, level: 1.45});
    pressure({attack: .016, body: .141, duration: .49, pitch: 83, settle: 47, end: 28, level: .30});
    pressure({
      delay: .037, attack: .035, body: .194, duration: .65, pitch: 143, settle: 84, end: 53,
      level: .115, shape: 'triangle'
    });
    pressure({delay: .11, attack: .091, body: .35, duration: .94, pitch: 111, settle: 71, end: 46, level: .086});
    wash({delay: .019, attack: .052, body: .16, duration: .75, low: 370, high: 5350, tailHigh: 1150, level: 1});
    wash({delay: .17, attack: .085, body: .29, duration: 1.05, low: 136, high: 2280, tailHigh: 510, level: .83});
    wash({delay: .43, attack: .125, body: .31, duration: 1.12, low: 84, high: 980, tailHigh: 275, level: .49});
    droplets({count: 12, start: .23, spacing: .061, scale: .055, pitch: 236, scatter: .105});
  }

  const designs = {'splash': animalSplash, 'ice-drop': shardDrop, 'berg-drop': bergDrop};

  function play({context, output, kind, strength = 1, start, noise}) {
    if (!context || !output || !Object.hasOwn(designs, kind) || !(strength > 0)) return [];
    const intensity = Math.min(1, strength) ** .75;
    const when = Number.isFinite(start) ? Math.max(start, context.currentTime) : context.currentTime;
    const sources = [];
    designs[kind](waterVoice(context, output, when, intensity, noise, randomFor(kind), sources));
    return sources;
  }

  window.FloeWaterAudio = {play};
})();
