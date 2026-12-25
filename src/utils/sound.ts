let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0,
): void {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Silent fallback when Web Audio is unavailable
  }
}

export function playSound(kind: 'correct' | 'wrong' | 'hint' | 'next' | 'finish', enabled: boolean): void {
  if (!enabled) return;
  if (kind === 'correct') {
    playTone(587.33, 0.14, 'triangle', 0.09, 0);
    playTone(880.0, 0.24, 'triangle', 0.09, 0.09);
  } else if (kind === 'wrong') {
    playTone(240, 0.12, 'sine', 0.07, 0);
    playTone(190, 0.18, 'sine', 0.06, 0.09);
  } else if (kind === 'hint') {
    playTone(698.46, 0.11, 'sine', 0.06, 0);
  } else if (kind === 'next') {
    playTone(460, 0.06, 'triangle', 0.04, 0);
  } else if (kind === 'finish') {
    playTone(523.25, 0.14, 'triangle', 0.08, 0);
    playTone(659.25, 0.14, 'triangle', 0.08, 0.1);
    playTone(783.99, 0.16, 'triangle', 0.08, 0.2);
    playTone(1046.5, 0.34, 'triangle', 0.09, 0.31);
  }
}
