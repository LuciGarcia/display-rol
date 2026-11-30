import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { BuildingLayoutEngine } from "../../../engine/layout/BuildingLayoutEngine";
import { LAYOUT_SCENARIOS } from "../../../engine/layout/__tests__/scenarios";
import { BUILDING } from "../../visual/theme";
import { doorSwing, PixiBuildingRenderer } from "../PixiBuildingRenderer";

const engine = new BuildingLayoutEngine();

describe("puertas y muros", () => {
  it("la hoja de cada puerta abre hacia el interior de su habitación", () => {
    for (const scenario of LAYOUT_SCENARIOS) {
      const layout = engine.compute(scenario.build());
      for (const o of layout.openings ?? []) {
        const area = layout.areas.find((a) => a.id === o.areaId)!;
        const { leafX, leafY } = doorSwing(o, area);
        const eps = BUILDING.wallThickness;
        assert.ok(
          leafX >= area.x - eps &&
            leafX <= area.x + area.width + eps &&
            leafY >= area.y - eps &&
            leafY <= area.y + area.height + eps,
          `${scenario.id}/${o.id}: la hoja sale del área`,
        );
      }
    }
  });

  it("la hoja es perpendicular al muro y mide lo que el hueco", () => {
    const o = { id: "o", areaId: "a", orientation: "h" as const, x: 10, y: 20, length: 24 };
    const down = doorSwing(o, { x: 0, y: 20, width: 100, height: 100 });
    assert.deepEqual([down.leafX, Math.round(down.leafY)], [10, 44]);
    const up = doorSwing(o, { x: 0, y: -100, width: 100, height: 100 });
    assert.deepEqual([up.leafX, Math.round(up.leafY)], [10, -4]);
    const v = { ...o, orientation: "v" as const };
    const right = doorSwing(v, { x: 10, y: 0, width: 100, height: 100 });
    assert.deepEqual([Math.round(right.leafX), right.leafY], [34, 20]);
  });

  it("renderWalls dibuja sin áreas (valores por defecto) y con ellas", () => {
    const layout = engine.compute(LAYOUT_SCENARIOS[0].build());
    const walls = layout.walls ?? [];
    const openings = layout.openings ?? [];
    assert.ok(PixiBuildingRenderer.renderWalls(walls, openings).children.length > 0);
    assert.ok(
      PixiBuildingRenderer.renderWalls(walls, openings, layout.areas).children.length > 0,
    );
  });
});
