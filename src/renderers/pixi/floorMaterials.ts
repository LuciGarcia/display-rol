import { Texture, TilingSprite } from "pixi.js";
import { paintFloor, TILE_SIZE } from "../visual/floorPaint";
import type { FloorMaterial } from "../visual/theme";

// Texturas de suelo: se generan una vez por (material, desgaste) y se comparten entre áreas.
// Viven mientras viva la aplicación (son pocas y pequeñas: 128×128 px).
const cache = new Map<string, Texture | null>();

function floorTexture(material: FloorMaterial, worn: boolean): Texture | null {
  const key = `${material}:${worn}`;
  if (cache.has(key)) return cache.get(key) ?? null;

  let texture: Texture | null = null;
  // Sin navegador (tests, servidor) no hay lienzo: el llamador usa un color plano
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = TILE_SIZE;
    canvas.height = TILE_SIZE;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      paintFloor(ctx, material, worn);
      texture = Texture.from(canvas);
      texture.source.style.addressMode = "repeat";
    }
  }
  cache.set(key, texture);
  return texture;
}

/** Suelo con textura y color de la paleta; `null` si no hay forma de generar la textura. */
export function createFloorSprite(
  material: FloorMaterial,
  worn: boolean,
  color: number,
  width: number,
  height: number,
  seed: number,
): TilingSprite | null {
  const texture = floorTexture(material, worn);
  if (!texture) return null;
  const sprite = new TilingSprite({ texture, width, height });
  sprite.tint = color;
  // Desfase por área: dos habitaciones del mismo material no repiten el mismo dibujo alineado
  sprite.tilePosition.set(seed % TILE_SIZE, (seed >>> 8) % TILE_SIZE);
  return sprite;
}
