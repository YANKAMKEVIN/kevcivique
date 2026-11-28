/** Retour sonore discret (Web Audio, aucun fichier) + vibration légère. */
let ctx: AudioContext | null = null;

function contexte(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  ctx ??= new AudioContext();
  return ctx;
}

function note(freq: number, debut: number, duree: number, volume: number, type: OscillatorType = 'sine'): void {
  const c = contexte();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, c.currentTime + debut);
  g.gain.linearRampToValueAtTime(volume, c.currentTime + debut + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + debut + duree);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + debut);
  o.stop(c.currentTime + debut + duree + 0.05);
}

export function sonJuste(actif: boolean): void {
  if (!actif) return;
  note(659.25, 0, 0.18, 0.08);
  note(987.77, 0.07, 0.28, 0.06);
  navigator.vibrate?.(12);
}

export function sonFaux(actif: boolean): void {
  if (!actif) return;
  note(220, 0, 0.22, 0.07, 'triangle');
  navigator.vibrate?.([18, 40, 18]);
}

export function sonVictoire(actif: boolean): void {
  if (!actif) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(f, i * 0.11, 0.42, 0.06));
}
