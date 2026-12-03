import type { Rect } from "./types";

// Acomoda casilleros de distinto tamaño dentro de una región, en filas de izquierda a derecha.
// Determinista y sin azar: el mismo contenido da siempre las mismas posiciones. El contenido nunca
// agranda la habitación: si no entra a tamaño real, se reduce todo con el mismo factor.

export interface PackItem {
  width: number;
  height: number;
  fixed?: boolean; // nunca se oculta (personas)
}

interface Placed extends Rect {
  scale: number;
}

const GAP = 8;
const SHRINK = 0.93;
const MIN_SCALE = 0.05;
const MIN_LEGIBLE = 0.5; // por debajo, los objetos se agrupan en "+N"
const CHIP = { width: 44, height: 22 };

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

export interface PackResult {
  // Alineado con `items`: null = no entró y quedó agrupado en el "+N"
  placed: (Placed | null)[];
  overflow: (Placed & { count: number }) | null;
}

export function packItems(
  items: readonly PackItem[],
  region: Rect,
): PackResult {
  const all = (placed: Placed[]): PackResult => ({ placed, overflow: null });
  if (items.length === 0) return all([]);

  // 1. Todo entra, a tamaño real o reducido hasta el mínimo legible
  for (let scale = 1; scale >= MIN_LEGIBLE - 1e-9; scale *= SHRINK) {
    const placed = tryPack(items, region, scale);
    if (placed) return all(placed);
  }

  // 2. No entra legible: se ocultan los últimos casilleros no fijos, reemplazados por un "+N"
  const hideable = items.map((_, i) => i).filter((i) => !items[i]!.fixed);
  for (let hidden = 1; hidden <= hideable.length; hidden++) {
    const dropped = new Set(hideable.slice(-hidden));
    const kept = items.filter((_, i) => !dropped.has(i));
    const placed = tryPack([...kept, CHIP], region, MIN_LEGIBLE);
    if (!placed) continue;
    const chip = placed.pop()!;
    const queue = [...placed];
    return {
      placed: items.map((_, i) => (dropped.has(i) ? null : queue.shift()!)),
      overflow: { ...chip, count: hidden },
    };
  }

  // 3. Ni lo fijo entra legible: se reduce todo hasta que quepa
  for (let scale = MIN_LEGIBLE * SHRINK; scale > MIN_SCALE; scale *= SHRINK) {
    const placed = tryPack(items, region, scale);
    if (placed) return all(placed);
  }
  // Región degenerada (sin espacio útil): todo en el origen, sin salirse del área
  return all(
    items.map(() => ({
      x: region.x,
      y: region.y,
      width: 1,
      height: 1,
      scale: MIN_SCALE,
    })),
  );
}
