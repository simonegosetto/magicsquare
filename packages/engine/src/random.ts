/** Generatore pseudocasuale deterministico (FNV-1a per il seed, poi mulberry32). Solo aritmetica a 32 bit. */
export function createRandom(seed: string): (maxExclusive: number) => number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    hash = Math.imul(hash ^ seed.charCodeAt(i), 0x01000193);
  }
  let a = hash >>> 0;

  return (maxExclusive) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 0x100000000) * maxExclusive);
  };
}
