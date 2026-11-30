/** Generador pseudoaleatorio determinista (LCG): la misma semilla produce siempre la misma secuencia. */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
