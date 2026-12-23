/** Suoni sintetizzati, spenti finché chi gioca non li accende. */
let audio: AudioContext | null = null;
let enabled = false;

function tone(from: number, to: number, seconds: number, volume: number, delay = 0): void {
  if (!audio || !enabled) return;
  const t = audio.currentTime + delay;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.setValueAtTime(from, t);
  oscillator.frequency.exponentialRampToValueAtTime(to, t + seconds);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(t);
  oscillator.stop(t + seconds);
}

/** Va chiamata da un gesto: il browser non fa partire l'audio da solo. */
export function toggleSound(): boolean {
  audio ??= new AudioContext();
  void audio.resume();
  enabled = !enabled;
  tone(880, 880, 0.4, 0.055);
  return enabled;
}

export const sounds = {
  jump: () => tone(310, 760, 0.26, 0.055, 0.13),
  land: () => tone(135, 45, 0.22, 0.14),
  reject: () => tone(190, 100, 0.18, 0.07),
  win: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 1.3, 0.07, i * 0.1)),
  stuck: () => tone(330, 120, 0.5, 0.04, 0.06),
};
