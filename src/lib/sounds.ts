let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) audioCtx = new AudioContext();
  if (audioCtx.state === "suspended") void audioCtx.resume();
  return audioCtx;
}

function beep(
  frequency: number,
  duration: number,
  type: OscillatorType = "sine",
  volume = 0.06
) {
  const ctx = getCtx();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.value = frequency;
  osc.type = type;
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

export const sounds = {
  tap: () => beep(880, 0.04, "square"),
  flip: () => {
    beep(520, 0.05, "sine");
    setTimeout(() => beep(780, 0.05, "sine"), 60);
  },
  scanStart: () => {
    beep(330, 0.08, "sawtooth", 0.05);
    setTimeout(() => beep(660, 0.1, "sawtooth", 0.05), 90);
  },
  scanTick: () => beep(1400, 0.02, "square", 0.03),
  scanComplete: () => {
    beep(523, 0.1, "sine");
    setTimeout(() => beep(659, 0.1, "sine"), 100);
    setTimeout(() => beep(784, 0.15, "sine"), 200);
  },
  analyzeStart: () => {
    beep(400, 0.06, "triangle");
    setTimeout(() => beep(800, 0.08, "triangle"), 80);
  },
  match: () => {
    beep(600, 0.08, "sine");
    setTimeout(() => beep(900, 0.12, "sine"), 100);
  },
  noMatch: () => beep(220, 0.2, "sawtooth", 0.05),
};
