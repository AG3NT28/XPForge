// Zero-dependency Retro Web Audio API Sound Synthesizer

let audioCtx = null;
let globalSoundEnabled = true;
let globalVolume = 0.8; // 0.0 to 1.0

export function configureAudio({ soundEnabled, volume } = {}) {
  if (soundEnabled !== undefined) globalSoundEnabled = Boolean(soundEnabled);
  if (volume !== undefined) globalVolume = Math.max(0, Math.min(1, Number(volume) / 100));
}

function getAudioContext() {
  if (!audioCtx && typeof window !== "undefined") {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) {
      audioCtx = new AudioContext();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

/** Play classic RPG victory fanfare upon completing a focus sprint or level up */
export function playVictoryChime() {
  if (!globalSoundEnabled || globalVolume <= 0) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const notes = [
      { freq: 261.63, duration: 0.1, delay: 0 },    // C4
      { freq: 329.63, duration: 0.1, delay: 0.1 },  // E4
      { freq: 392.00, duration: 0.1, delay: 0.2 },  // G4
      { freq: 523.25, duration: 0.25, delay: 0.3 }, // C5
      { freq: 659.25, duration: 0.35, delay: 0.55 },// E5
    ];

    notes.forEach(({ freq, duration, delay }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);

      const targetGain = 0.18 * globalVolume;
      gain.gain.setValueAtTime(targetGain, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + duration);
    });
  } catch (err) {
    console.debug("Audio play failed:", err);
  }
}

/** Play cheerful ascending arpeggio when fulfilling a quest bounty */
export function playQuestCompleteChime() {
  if (!globalSoundEnabled || globalVolume <= 0) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const notes = [
      { freq: 440.00, duration: 0.08, delay: 0 },    // A4
      { freq: 554.37, duration: 0.08, delay: 0.07 }, // C#5
      { freq: 659.25, duration: 0.18, delay: 0.14 }, // E5
    ];

    notes.forEach(({ freq, duration, delay }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);

      const targetGain = 0.16 * globalVolume;
      gain.gain.setValueAtTime(targetGain, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + duration);
    });
  } catch (err) {
    console.debug("Audio play failed:", err);
  }
}

/** Play short blip click */
export function playBlip() {
  if (!globalSoundEnabled || globalVolume <= 0) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "square";
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.05);

    const targetGain = 0.08 * globalVolume;
    gain.gain.setValueAtTime(targetGain, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  } catch (err) {
    console.debug("Audio play failed:", err);
  }
}

/** Synthesize ambient campfire / white noise */
class CampfireAmbience {
  constructor() {
    this.noiseNode = null;
    this.gainNode = null;
    this.isPlaying = false;
  }

  start() {
    if (!globalSoundEnabled || globalVolume <= 0) return;
    if (this.isPlaying) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);

      // Generate brown/pink warm noise for fireplace embers
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5; // boost
      }

      this.noiseNode = ctx.createBufferSource();
      this.noiseNode.buffer = noiseBuffer;
      this.noiseNode.loop = true;

      // Filter for low warm hearth
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 400;

      this.gainNode = ctx.createGain();
      const targetGain = 0.12 * globalVolume;
      this.gainNode.gain.setValueAtTime(targetGain, ctx.currentTime);

      this.noiseNode.connect(filter);
      filter.connect(this.gainNode);
      this.gainNode.connect(ctx.destination);

      this.noiseNode.start();
      this.isPlaying = true;
    } catch (err) {
      console.debug("Ambience start failed:", err);
    }
  }

  stop() {
    if (!this.isPlaying) return;
    try {
      if (this.gainNode && audioCtx) {
        this.gainNode.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
      }
      setTimeout(() => {
        if (this.noiseNode) {
          try {
            this.noiseNode.stop();
            this.noiseNode.disconnect();
          } catch {}
          this.noiseNode = null;
        }
        this.isPlaying = false;
      }, 350);
    } catch {
      this.isPlaying = false;
    }
  }
}

export const campfireAmbience = new CampfireAmbience();
