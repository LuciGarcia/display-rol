import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AREA_KIT } from "../../../application/ai/areaKit";
import { WorldSchema } from "../../../domain/world/world";
import type { AreaType } from "../../../domain/world/area";
import { BuildingLayoutEngine } from "../BuildingLayoutEngine";

const overlap = (
  a: { x: number; y: number; width: number; height: number },
  b: typeof a,
) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

describe("dotación completa por tipo de área", () => {
  for (const [type, kit] of Object.entries(AREA_KIT)) {
    it(`${type}: entra con 2 personas, a escala real y sin superponerse`, () => {
      const entities = Object.entries(kit).flatMap(([t, n]) =>
        Array.from({ length: n }, (_, i) => ({
          id: `${t}-${i}`,
          type: t,
          name: `${t} ${i}`,
          areaId: "a",
        })),
      );
      const world = WorldSchema.parse({
        id: "w",
        metadata: { name: "T", createdAt: "x", updatedAt: "x" },
        environment: { id: "e", type: "custom", name: "E" },
        areas: [{ id: "a", type: type as AreaType, name: "A" }],
        entities,
        roleDefinitions: [{ id: "r", name: "R" }],
        roleInstances: [1, 2].map((i) => ({
          id: `p${i}`,
          roleDefinitionId: "r",
          name: `P${i}`,
          areaId: "a",
        })),
      });
      const layout = new BuildingLayoutEngine().compute(world);
      const room = layout.areas[0]!;
      const slots = [...layout.entities, ...layout.roles];
      for (const s of slots) {
        assert.equal(s.scale, 1, `${s.id} reducido`);
        assert.ok(s.x >= room.x && s.x + s.width <= room.x + room.width);
        assert.ok(s.y >= room.y && s.y + s.height <= room.y + room.height);
      }
      for (let i = 0; i < slots.length; i++)
        for (let j = i + 1; j < slots.length; j++)
          assert.equal(overlap(slots[i]!, slots[j]!), false);
    });
  }
});
