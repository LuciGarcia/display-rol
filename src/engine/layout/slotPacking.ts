import type { Rect } from "./types";

// Acomoda casilleros de distinto tamaño dentro de una región, en filas de izquierda a derecha.
// Determinista y sin azar: el mismo contenido da siempre las mismas posiciones. El contenido nunca
// agranda la habitación: si no entra a tamaño real, se reduce todo con el mismo factor.

export interface PackItem {
  width: number;
  height: number;
}

export interface Placed extends Rect {
  scale: number;
}

const GAP = 8;
const SHRINK = 0.93;
const MIN_SCALE = 0.05;

function tryPack(
  items: readonly PackItem[],
  region: Rect,
  scale: number,
): Placed[] | null {
  const gap = Math.max(1, Math.round(GAP * scale));
  const placed: Placed[] = [];
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  for (const item of items) {
    const width = Math.max(1, Math.round(item.width * scale));
    const height = Math.max(1, Math.round(item.height * scale));
    if (width > region.width) return null;
    if (x > 0 && x + width > region.width) {
      y += rowHeight + gap;
      x = 0;
      rowHeight = 0;
    }
    if (y + height > region.height) return null;
    placed.push({ x: region.x + x, y: region.y + y, width, height, scale });
    x += width + gap;
    rowHeight = Math.max(rowHeight, height);
  }
  return placed;
}

export function packItems(
  items: readonly PackItem[],
  region: Rect,
): Placed[] {
  if (items.length === 0) return [];
  for (let scale = 1; scale > MIN_SCALE; scale *= SHRINK) {
    const placed = tryPack(items, region, scale);
    if (placed) return placed;
  }
  // Región degenerada (sin espacio útil): todo en el origen, sin salirse del área
  return items.map(() => ({
    x: region.x,
    y: region.y,
    width: 1,
    height: 1,
    scale: MIN_SCALE,
  }));
}
