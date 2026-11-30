import { hashString } from "./semantics";
import { seededRandom } from "./random";
import type { FloorMaterial } from "./theme";

// Pinta la textura de un material de suelo en un lienzo cuadrado que se repite sin costuras.
// Es PURO (solo dibuja en el contexto recibido) y determinista: mismo material, mismo dibujo.
// Se pinta en blanco y gris: el color final lo pone el renderer con un tinte (multiplicación),
// así un mismo material sirve para cualquier paleta y para el modo "sin luz".

export const TILE_SIZE = 128;
type Ctx = CanvasRenderingContext2D;
type Random = () => number;

const ink = (ctx: Ctx, alpha: number) => {
  ctx.fillStyle = `rgba(0,0,0,${alpha.toFixed(3)})`;
};
const stroke = (ctx: Ctx, alpha: number, width: number) => {
  ctx.strokeStyle = `rgba(0,0,0,${alpha.toFixed(3)})`;
  ctx.lineWidth = width;
};
const line = (ctx: Ctx, x1: number, y1: number, x2: number, y2: number) => {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
};
const between = (rnd: Random, min: number, max: number) =>
  min + rnd() * (max - min);

function speckle(
  ctx: Ctx,
  rnd: Random,
  count: number,
  maxSize: number,
  minAlpha: number,
  maxAlpha: number,
) {
  for (let i = 0; i < count; i++) {
    ink(ctx, between(rnd, minAlpha, maxAlpha));
    const size = 1 + Math.floor(rnd() * maxSize);
    ctx.fillRect(
      Math.floor(rnd() * TILE_SIZE),
      Math.floor(rnd() * TILE_SIZE),
      size,
      size,
    );
  }
}

// Juntas cada `step` px; se dibujan desde el borde interior para que el borde del lienzo no se note
function joints(ctx: Ctx, step: number, alpha: number, width: number) {
  stroke(ctx, alpha, width);
  for (let p = 0; p < TILE_SIZE; p += step) {
    line(ctx, p + width / 2, 0, p + width / 2, TILE_SIZE);
    line(ctx, 0, p + width / 2, TILE_SIZE, p + width / 2);
  }
}

const PAINTERS: Record<FloorMaterial, (ctx: Ctx, rnd: Random) => void> = {
  concrete(ctx, rnd) {
    speckle(ctx, rnd, 320, 2, 0.03, 0.12);
    joints(ctx, 64, 0.14, 1);
  },
  metal(ctx, rnd) {
    for (let i = 0; i < 36; i++) {
      stroke(ctx, between(rnd, 0.02, 0.07), 1);
      const y = Math.floor(rnd() * TILE_SIZE) + 0.5;
      line(ctx, 0, y, TILE_SIZE, y);
    }
    joints(ctx, 64, 0.2, 2);
    ink(ctx, 0.35);
    for (const px of [0, 64]) {
      for (const py of [0, 64]) {
        for (const [dx, dy] of [
          [8, 8],
          [56, 8],
          [8, 56],
          [56, 56],
        ]) {
          ctx.beginPath();
          ctx.arc(px + dx, py + dy, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  },
  asphalt(ctx, rnd) {
    speckle(ctx, rnd, 360, 3, 0.05, 0.22);
  },
  tile(ctx, rnd) {
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        ink(ctx, between(rnd, 0, 0.04));
        ctx.fillRect(i * 32, j * 32, 32, 32);
      }
    }
    joints(ctx, 32, 0.18, 2);
  },
  wood(ctx, rnd) {
    for (let k = 0; k < 8; k++) {
      const y = k * 16;
      ink(ctx, between(rnd, 0, 0.1));
      ctx.fillRect(0, y, TILE_SIZE, 16);
      stroke(ctx, 0.3, 1);
      line(ctx, 0, y + 0.5, TILE_SIZE, y + 0.5);
      const x = Math.floor(rnd() * TILE_SIZE) + 0.5;
      line(ctx, x, y, x, y + 16);
      stroke(ctx, 0.06, 1);
      for (let g = 0; g < 3; g++) {
        const gy = y + between(rnd, 3, 13);
        line(ctx, 0, gy, TILE_SIZE, gy);
      }
    }
  },
  carpet(ctx, rnd) {
    speckle(ctx, rnd, 1100, 1, 0.02, 0.09);
    speckle(ctx, rnd, 120, 2, 0.02, 0.05);
  },
};

// Desgaste: manchas y rayones, dentro del lienzo para no romper la repetición
function wear(ctx: Ctx, rnd: Random) {
  for (let i = 0; i < 18; i++) {
    ink(ctx, between(rnd, 0.03, 0.1));
    ctx.beginPath();
    ctx.arc(
      between(rnd, 20, TILE_SIZE - 20),
      between(rnd, 20, TILE_SIZE - 20),
      between(rnd, 6, 18),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  const inside = (v: number) => Math.min(TILE_SIZE, Math.max(0, v));
  for (let i = 0; i < 10; i++) {
    stroke(ctx, between(rnd, 0.12, 0.25), 1);
    const x = rnd() * TILE_SIZE;
    const y = rnd() * TILE_SIZE;
    line(
      ctx,
      x,
      y,
      inside(x + between(rnd, -30, 30)),
      inside(y + between(rnd, -30, 30)),
    );
  }
}

export function paintFloor(
  ctx: Ctx,
  material: FloorMaterial,
  worn: boolean,
): void {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  PAINTERS[material](ctx, seededRandom(hashString(material)));
  if (worn) wear(ctx, seededRandom(hashString(`${material}:worn`)));
}
