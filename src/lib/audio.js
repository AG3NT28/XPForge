// Zero-dependency 8-Bit Web Audio API Sound Synthesizer

let audioCtx = null;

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

/** Play classic 8-bit RPG fanfare upon completing a focus session */
export function playVictoryChime() {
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

      osc.type = "triangle"; // 16-bit warmth
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);

      gain.gain.setValueAtTime(0.15, ctx.currentTime + delay);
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

/** Play short 8-bit blip click */
export function playBlip() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "square";
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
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
      this.gainNode.gain.setValueAtTime(0.12, ctx.currentTime);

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
