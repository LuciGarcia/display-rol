import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BuildingLayoutEngine } from "../BuildingLayoutEngine";
import { WorldSchema } from "../../../domain/world/world";

const world = (entities: { type: string; state?: Record<string, unknown> }[]) =>
  WorldSchema.parse({
    id: "w",
    metadata: { name: "T", createdAt: "x", updatedAt: "x" },
    environment: { id: "e", type: "custom", name: "E" },
    areas: [{ id: "a", type: "warehouse", name: "A" }],
    entities: entities.map((e, i) => ({
      id: `e${i}`,
      name: `E${i}`,
      areaId: "a",
      ...e,
    })),
  });

const compute = (w: ReturnType<typeof world>) =>
  new BuildingLayoutEngine().compute(w);

describe("layout de objetos", () => {
  it("asigna kind y rotation a cada entidad", () => {
    const layout = compute(
      world([
        { type: "truck" },
        { type: "conveyor", state: { orientation: 90 } },
        { type: "widget" },
      ]),
    );
    const slots = layout.entities;
    assert.deepEqual(
      slots.map((s) => [s.kind, s.rotation]),
      [
        ["truck", 0],
        ["conveyor", 90],
        ["generic", 0],
      ],
    );
  });

  it("80 entidades no agrandan el área y no se superponen", () => {
    const few = compute(world([{ type: "box" }]));
    const many = compute(
      world(Array.from({ length: 80 }, () => ({ type: "box" }))),
    );
    assert.equal(many.areas[0]!.height, few.areas[0]!.height);
    const s = many.entities;
    assert.equal(s.length, 80);
    for (let i = 0; i < s.length; i++)
      for (let j = i + 1; j < s.length; j++) {
        const a = s[i]!;
        const b = s[j]!;
        const hit =
          a.x < b.x + b.width &&
          b.x < a.x + a.width &&
          a.y < b.y + b.height &&
          b.y < a.y + a.height;
        assert.equal(hit, false, `${i}/${j}`);
      }
  });

  it("agregar una entidad no mueve las existentes", () => {
    const base = [{ type: "truck" }, { type: "box" }, { type: "shelf" }];
    const a = compute(world(base)).entities;
    const b = compute(world([...base, { type: "desk" }])).entities;
    assert.deepEqual(b.slice(0, 3), a);
  });
});
