import type { Graphics } from "pixi.js";
import { ENV, INK } from "../visual/theme";
import { seededRandom } from "../visual/random";

// Decoración procedural reutilizable. Todo se compone por patrones y superposiciones genéricas:
// ningún tipo de escenario tiene su propio dibujo.

const AO_BANDS = 6;
const AO_BAND_WIDTH = 5;

// Oclusión ambiental: el suelo se oscurece cerca de los muros (bandas concéntricas que se
// desvanecen hacia el centro). Da profundidad sin filtros ni texturas: solo trazos con alfa.
export function drawAmbientOcclusion(
  g: Graphics,
  width: number,
  height: number,
  inset: number,
): void {
  for (let i = 0; i < AO_BANDS; i++) {
    const offset = inset + i * AO_BAND_WIDTH + AO_BAND_WIDTH / 2;
    g.rect(offset, offset, width - 2 * offset, height - 2 * offset);
    g.stroke({
      color: INK.shadow,
      width: AO_BAND_WIDTH,
      alpha: 0.11 * (1 - i / AO_BANDS),
    });
  }
}

// Franja de peligro (diagonales) y grietas deterministas: la misma geometría produce el mismo dibujo.
export function drawHazard(
  g: Graphics,
  width: number,
  height: number,
  seed: number,
): void {
  const band = 10;
  g.rect(0, height - band, width, band);
  g.fill({ color: ENV.hazardDark });
  for (let px = -band; px < width; px += 20) {
    g.poly([
      px,
      height,
      px + 10,
      height,
      px + 10 + band,
      height - band,
      px + band,
      height - band,
    ]);
  }
  g.fill({ color: ENV.hazardYellow });

  const next = seededRandom(seed);
  for (let c = 0; c < 3; c++) {
    let cx = width * (0.2 + 0.3 * c) + next() * 20;
    let cy = 40 + next() * 20;
    g.moveTo(cx, cy);
    for (let k = 0; k < 4; k++) {
      cx += (next() - 0.5) * 26;
      cy += 18 + next() * 18;
      g.lineTo(cx, Math.min(cy, height - band - 4));
    }
  }
  g.stroke({ color: ENV.crack, width: 2, alpha: 0.7 });
}

export function drawFlood(g: Graphics, width: number, height: number): void {
  const top = height * 0.62;
  g.moveTo(0, top);
  for (let px = 0; px <= width; px += 8)
    g.lineTo(px, top + Math.sin(px / 14) * 3);
  g.lineTo(width, height).lineTo(0, height).closePath();
  g.fill({ color: ENV.flood, alpha: 0.38 });
}
