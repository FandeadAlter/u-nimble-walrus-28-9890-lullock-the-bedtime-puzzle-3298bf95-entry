// The sound of Lullock: nothing but gentle WebAudio tones, made here, no audio files.
// A soft three-note pad hums underneath, a quiet pentatonic chime answers each settled star,
// and a low tone swells and fades with the closing breaths. Everything gets quieter as the
// session dims: the master gain falls with the dusk, never in a jump.

/** Notes for the six settles, one step up the pentatonic ladder each time. */
const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

/** The pad chord underneath it all, low and warm. */
const PAD_NOTES = [261.63, 329.63, 392.0];

/** The pad's starting volume; dusk scales it down from here. */
const PAD_VOLUME = 0.14;

export function createLullabyAudio() {
  let ctx = null;
  let master = null;
  let padGain = null;
  let breathGain = null;

  /** Start the audio graph. Only called from a user gesture, so browsers allow it. */
  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // The pad: three soft sines through a lowpass, breathing very slowly on an LFO.
    padGain = ctx.createGain();
    padGain.gain.value = 0.5;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    padGain.connect(filter);
    filter.connect(master);
    PAD_NOTES.forEach((frequency, index) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      const voice = ctx.createGain();
      voice.gain.value = index === 1 ? 0.16 : 0.12;
      osc.connect(voice);
      voice.connect(padGain);
      osc.start();
    });
    const swell = ctx.createOscillator();
    swell.frequency.value = 0.05;
    const swellGain = ctx.createGain();
    swellGain.gain.value = 0.15;
    swell.connect(swellGain);
    swellGain.connect(padGain.gain);
    swell.start();

    // The breath tone: a low sine whose volume follows the breathing circle.
    breathGain = ctx.createGain();
    breathGain.gain.value = 0;
    const breathOsc = ctx.createOscillator();
    breathOsc.type = 'sine';
    breathOsc.frequency.value = 110;
    breathOsc.connect(breathGain);
    breathGain.connect(master);
    breathOsc.start();

    // Fade the whole room in over three slow seconds, never all at once.
    master.gain.linearRampToValueAtTime(PAD_VOLUME, ctx.currentTime + 3);
  }

  /** The scene has dimmed to `dusk` (0 bright, 1 fully dim): quiet the room to match. */
  function setDusk(dusk) {
    if (!ctx || !master) return;
    const target = PAD_VOLUME * (1 - dusk * 0.8);
    master.gain.linearRampToValueAtTime(target, ctx.currentTime + 1.5);
  }

  /** One soft chime for a settled star; `step` is which star it was, 0 to 5. */
  function chime(step) {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = CHIME_NOTES[Math.min(step, CHIME_NOTES.length - 1)];
    const voice = ctx.createGain();
    voice.gain.setValueAtTime(0.0001, ctx.currentTime);
    voice.gain.exponentialRampToValueAtTime(0.1, ctx.currentTime + 0.05);
    voice.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.5);
    osc.connect(voice);
    voice.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + 2.6);
  }

  /** How full the breath is right now, 0 empty to 1 full: the low tone swells with it. */
  function setBreath(amount) {
    if (!ctx || !breathGain) return;
    breathGain.gain.setTargetAtTime(0.05 * amount, ctx.currentTime, 0.4);
  }

  return { ensure, setDusk, chime, setBreath };
}
