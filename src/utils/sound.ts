let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTapSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(540, now);
  osc.frequency.exponentialRampToValueAtTime(360, now + 0.045);

  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.05);
}

export function playSuccessSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const compressor = ctx.createDynamicsCompressor();
  compressor.connect(ctx.destination);

  // Loud, bright rising chime (C5 - E5 - G5 - C6)
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    const start = ctx.currentTime + idx * 0.07;
    const duration = idx === notes.length - 1 ? 0.36 : 0.22;

    const osc = ctx.createOscillator();
    const oscHarmonic = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    oscHarmonic.type = 'sine';
    oscHarmonic.frequency.setValueAtTime(freq * 2, start);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.25, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.65, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    oscHarmonic.connect(harmonicGain);
    harmonicGain.connect(gain);
    gain.connect(compressor);

    osc.start(start);
    oscHarmonic.start(start);
    osc.stop(start + duration + 0.02);
    oscHarmonic.stop(start + duration + 0.02);
  });
}

export function playTryAgainSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const compressor = ctx.createDynamicsCompressor();
  compressor.connect(ctx.destination);

  // Classic loud game-show buzzer sound ("buzz - buzz")
  const buzzes = [
    { offset: 0, duration: 0.16, f1: 150, f2: 142 },
    { offset: 0.2, duration: 0.28, f1: 138, f2: 112 },
  ];

  buzzes.forEach(({ offset, duration, f1, f2 }) => {
    const start = ctx.currentTime + offset;
    const oscSaw = ctx.createOscillator();
    const oscSquare = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    // Detuned sawtooth + square creates an unmistakable crisp buzz texture
    oscSaw.type = 'sawtooth';
    oscSaw.frequency.setValueAtTime(f1, start);
    oscSaw.frequency.linearRampToValueAtTime(f2, start + duration);

    oscSquare.type = 'square';
    oscSquare.frequency.setValueAtTime(f1 * 0.96, start);
    oscSquare.frequency.linearRampToValueAtTime(f2 * 0.96, start + duration);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1450, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.55, start + 0.012);
    gain.gain.setValueAtTime(0.52, start + duration - 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    oscSaw.connect(filter);
    oscSquare.connect(filter);
    filter.connect(gain);
    gain.connect(compressor);

    oscSaw.start(start);
    oscSquare.start(start);
    oscSaw.stop(start + duration + 0.02);
    oscSquare.stop(start + duration + 0.02);
  });
}
