import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AreaTypeSchema, AreaSchema } from "../../../domain/world/area";
import { paintFloor } from "../floorPaint";
import { seededRandom } from "../random";
import { resolveAreaVisual } from "../semantics";
import { AREA_PALETTES, type FloorMaterial } from "../theme";

const MATERIALS: FloorMaterial[] = [
  "concrete",
  "metal",
  "asphalt",
  "tile",
  "wood",
  "carpet",
];

// Contexto falso que registra cada operación de dibujo
function recordingContext(): { ctx: CanvasRenderingContext2D; log: string[] } {
  const log: string[] = [];
  const ctx = new Proxy(
    {},
    {
      get: (_, name) => (...args: unknown[]) =>
        void log.push(`${String(name)}(${args.join(",")})`),
      set: (_, name, value) => {
        log.push(`${String(name)}=${value}`);
        return true;
      },
    },
  ) as unknown as CanvasRenderingContext2D;
  return { ctx, log };
}

const paint = (material: FloorMaterial, worn: boolean) => {
  const { ctx, log } = recordingContext();
  paintFloor(ctx, material, worn);
  return log.join("|");
};

describe("suelos procedurales", () => {
  it("el mismo material produce siempre el mismo dibujo", () => {
    for (const m of MATERIALS) assert.equal(paint(m, false), paint(m, false));
  });

  it("cada material y el desgaste producen dibujos distintos", () => {
    const drawings = MATERIALS.map((m) => paint(m, false));
    assert.equal(new Set(drawings).size, MATERIALS.length);
    for (const m of MATERIALS) assert.notEqual(paint(m, true), paint(m, false));
  });

  it("todo tipo de área tiene un material válido", () => {
    for (const type of AreaTypeSchema.options) {
      assert.ok(MATERIALS.includes(AREA_PALETTES[type].material), type);
    }
  });

  it("el estado de condición marca el suelo como desgastado", () => {
    const area = (condition?: string) =>
      AreaSchema.parse({
        id: "a",
        type: "office",
        name: "A",
        state: condition ? { condition } : {},
      });
    assert.equal(resolveAreaVisual(area()).worn, false);
    assert.equal(resolveAreaVisual(area("operativo")).worn, false);
    assert.equal(resolveAreaVisual(area("Dañado")).worn, true);
    assert.equal(resolveAreaVisual(area("sucio")).worn, true);
  });

  it("seededRandom es determinista", () => {
    const a = seededRandom(7);
    const b = seededRandom(7);
    for (let i = 0; i < 5; i++) assert.equal(a(), b());
  });
});
