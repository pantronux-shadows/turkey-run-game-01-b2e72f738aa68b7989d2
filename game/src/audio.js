// The sound: every noise is synthesised with the Web Audio API from oscillators and noise, so the
// game loads no audio file and nothing over the network. There is a small farmyard score (a banjo-ish
// pluck loop on a pentatonic scale) and one sound per event, all of them short and dry so a run
// stays readable.
//
// The context is created on the first user gesture, as browsers require; before that every call is
// a silent no-op, so the title screen can be drawn without one.

const MASTER = 0.5;

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let musicTimer = 0;
  let musicStep = 0;
  let started = false;

  function ensure() {
    if (context) return context;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = muted ? 0 : MASTER;
    master.connect(context.destination);
    return context;
  }

  /** Start (or resume) the audio, once the browser will allow it. */
  function unlock() {
    const ctx = ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    started = true;
  }

  /** One short tone: a waveform, a pitch, a length and a volume. */
  function tone(frequency, duration, options) {
    const ctx = ensure();
    if (!ctx || !started) return;
    const settings = options || {};
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = settings.type || 'triangle';
    osc.frequency.setValueAtTime(frequency, now);
    if (settings.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, settings.slide), now + duration);
    const peak = (settings.volume === undefined ? 0.22 : settings.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** A burst of filtered noise: the wind, a thud, a splash of straw. */
  function noise(duration, options) {
    const ctx = ensure();
    if (!ctx || !started) return;
    const settings = options || {};
    const now = ctx.currentTime;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < frames; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / frames);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = settings.filter || 'bandpass';
    filter.frequency.setValueAtTime(settings.frequency || 900, now);
    if (settings.sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(60, settings.sweep), now + duration);
    filter.Q.value = settings.q === undefined ? 1.2 : settings.q;
    const gain = ctx.createGain();
    gain.gain.value = settings.volume === undefined ? 0.2 : settings.volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  // ---- the sounds of a run -------------------------------------------------

  function jump() {
    tone(330, 0.16, { type: 'square', slide: 620, volume: 0.12 });
    noise(0.08, { frequency: 1400, volume: 0.05 });
  }

  function flap() {
    tone(520, 0.14, { type: 'triangle', slide: 880, volume: 0.1 });
    noise(0.12, { frequency: 2200, volume: 0.06 });
  }

  function dash() {
    noise(0.22, { frequency: 600, sweep: 2400, volume: 0.16, filter: 'bandpass', q: 0.8 });
    tone(180, 0.2, { type: 'sawtooth', slide: 90, volume: 0.1 });
  }

  function corn() {
    tone(880, 0.1, { type: 'triangle', volume: 0.14 });
    setTimeout(() => tone(1320, 0.12, { type: 'triangle', volume: 0.11 }), 70);
  }

  function feather() {
    tone(660, 0.12, { type: 'triangle', volume: 0.13 });
    setTimeout(() => tone(990, 0.12, { type: 'triangle', volume: 0.12 }), 90);
    setTimeout(() => tone(1320, 0.2, { type: 'triangle', volume: 0.1 }), 180);
  }

  function dodge() {
    tone(1046, 0.06, { type: 'sine', volume: 0.07 });
  }

  function hit() {
    noise(0.3, { frequency: 380, sweep: 90, volume: 0.3, filter: 'lowpass' });
    tone(150, 0.3, { type: 'sawtooth', slide: 70, volume: 0.2 });
  }

  function caught() {
    // A sad trombone, of sorts: three descending notes and a wobble.
    tone(392, 0.24, { type: 'sawtooth', volume: 0.16 });
    setTimeout(() => tone(349, 0.24, { type: 'sawtooth', volume: 0.16 }), 200);
    setTimeout(() => tone(311, 0.5, { type: 'sawtooth', slide: 240, volume: 0.17 }), 400);
    noise(0.5, { frequency: 240, volume: 0.12, filter: 'lowpass' });
  }

  function escaped() {
    // A fanfare of four rising plucks and a shimmer.
    const notes = [523, 659, 784, 1046];
    notes.forEach((note, index) => {
      setTimeout(() => tone(note, 0.22, { type: 'triangle', volume: 0.16 }), index * 130);
    });
    setTimeout(() => tone(1568, 0.6, { type: 'sine', volume: 0.1 }), 560);
  }

  function stage() {
    tone(440, 0.18, { type: 'triangle', volume: 0.12 });
    setTimeout(() => tone(587, 0.26, { type: 'triangle', volume: 0.12 }), 150);
  }

  function shout() {
    noise(0.16, { frequency: 700, volume: 0.1, filter: 'bandpass', q: 2 });
    tone(210, 0.16, { type: 'square', slide: 160, volume: 0.09 });
  }

  // ---- the farmyard score -------------------------------------------------

  /** A pentatonic banjo-ish loop, stepped from the game's own clock, so it never drifts. */
  const MELODY = [0, 3, 5, 7, 5, 3, 0, -2, 0, 5, 7, 10, 7, 5, 3, 0];
  const ROOT = 196;
  function stepMusic(dt, intensity) {
    if (!started) return;
    musicTimer -= dt;
    if (musicTimer > 0) return;
    musicTimer = 0.19;
    const note = MELODY[musicStep % MELODY.length];
    musicStep += 1;
    const frequency = ROOT * Math.pow(2, note / 12) * (intensity > 0.6 ? 2 : 1);
    tone(frequency, 0.18, { type: 'triangle', volume: 0.045 + intensity * 0.02 });
    if (musicStep % 4 === 1) tone(ROOT / 2, 0.16, { type: 'sine', volume: 0.05 });
  }

  return {
    unlock,
    /** Every event the loop can report, by name. */
    play(name) {
      if (!started) return;
      if (name === 'jump') jump();
      else if (name === 'flap') flap();
      else if (name === 'dash') dash();
      else if (name === 'corn') corn();
      else if (name === 'feather') feather();
      else if (name === 'dodge') dodge();
      else if (name === 'hit') hit();
      else if (name === 'caught') caught();
      else if (name === 'escaped') escaped();
      else if (name === 'stage') stage();
      else if (name === 'shout') shout();
    },
    stepMusic,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : MASTER;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
