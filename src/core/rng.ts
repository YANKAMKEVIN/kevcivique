/** Générateur pseudo-aléatoire déterministe (mulberry32) : rend les tirages testables. */
export type Rng = () => number;

export function creerRng(graine: number): Rng {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function graineAleatoire(): number {
  return Math.floor(Math.random() * 0xffffffff);
}

/** Mélange de Fisher-Yates, sans muter l'entrée. */
export function melanger<T>(items: readonly T[], rng: Rng): T[] {
  const copie = items.slice();
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copie[i] as T;
    copie[i] = copie[j] as T;
    copie[j] = tmp;
  }
  return copie;
}

/** Tire n éléments distincts, en favorisant ceux de poids élevé (tirage pondéré sans remise). */
export function tirerPondere<T>(items: readonly T[], n: number, poids: (x: T) => number, rng: Rng): T[] {
  // Clés d'Efraimidis-Spirakis : u^(1/w), on garde les n plus grandes.
  const cles = items.map((x) => {
    const w = Math.max(poids(x), 1e-6);
    return { x, k: Math.pow(rng(), 1 / w) };
  });
  cles.sort((a, b) => b.k - a.k);
  return cles.slice(0, n).map((c) => c.x);
}
