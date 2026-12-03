import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AIProposalError } from "../errors";
import { parseProposalText } from "../interpretInstruction";
import { compileOperations } from "../compileOperations";
import { WorldEngine } from "../../../engine/world/worldEngine";
import { BuildingLayoutEngine } from "../../../engine/layout/BuildingLayoutEngine";
import type { World } from "../../../domain/world/world";
import { makeWorld, okProposal } from "./fixtures";

// Un cambio en vivo es una propuesta de la IA que recorre el pipeline real:
// validación Zod → comandos → WorldEngine → layout.
function apply(operations: unknown[], base: World = makeWorld()): World {
  const proposal = parseProposalText(okProposal(operations));
  if (proposal.status !== "ok") throw new Error("se esperaba ok");
  const engine = new WorldEngine(base);
  for (const c of compileOperations(proposal.operations, base)) {
    engine.executeCommand(c);
  }
  return engine.getWorld();
}

const layoutOf = (w: World) => new BuildingLayoutEngine().compute(w);
const setOrden = (areaId: string, value: string) => ({
  type: "SET_STATE",
  targetType: "AREA",
  targetId: areaId,
  key: "orden",
  value,
});
const overlap = (
  a: { x: number; y: number; width: number; height: number },
  b: typeof a,
) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

describe("vocabulario de estados", () => {
  const reject = (op: unknown) =>
    assert.throws(
      () => parseProposalText(okProposal([op])),
      (e: unknown) => e instanceof AIProposalError && e.kind === "VALIDATION",
    );

  it("rechaza claves que el renderer ignoraría", () => {
    reject({ ...setOrden("warehouse", "x"), key: "mood", value: "triste" });
  });
  it("rechaza valores fuera del vocabulario", () => {
    reject(setOrden("warehouse", "muy sucio"));
    reject({
      type: "SET_STATE",
      targetType: "ENTITY",
      targetId: "machine-1",
      key: "condition",
      value: "explotada",
    });
  });
  it("rechaza claves inventadas al crear áreas y entidades", () => {
    reject({
      type: "ADD_ENTITY",
      entity: {
        id: "t",
        type: "truck",
        name: "T",
        areaId: "warehouse",
        state: { color: "rojo" },
      },
    });
  });
  it("acepta el vocabulario documentado", () => {
    assert.doesNotThrow(() =>
      parseProposalText(
        okProposal([
          setOrden("warehouse", "caotico"),
          {
            type: "SET_STATE",
            targetType: "ENTITY",
            targetId: "machine-1",
            key: "orientation",
            value: 90,
          },
        ]),
      ),
    );
  });
});

describe("cambios en vivo: desordenar", () => {
  const stocked = () =>
    apply(
      Array.from({ length: 6 }, (_, i) => ({
        type: "ADD_ENTITY",
        entity: {
          id: `box-${i}`,
          type: "box",
          name: `Caja ${i}`,
          areaId: "warehouse",
        },
      })),
    );

  it("cambia rotaciones de objetos pero no las áreas", () => {
    const tidy = stocked();
    const messy = apply([setOrden("warehouse", "caotico")], tidy);
    const before = layoutOf(tidy);
    const after = layoutOf(messy);
    assert.deepEqual(after.areas, before.areas);
    assert.deepEqual(after.walls, before.walls);
    assert.ok(before.entities.every((s) => !s.tilt));
    assert.ok(after.entities.some((s) => s.tilt));
    assert.notDeepEqual(
      after.entities.map((s) => [s.x, s.y]),
      before.entities.map((s) => [s.x, s.y]),
    );
  });

  it("los objetos inclinados no se superponen ni salen del área", () => {
    const layout = layoutOf(
      apply([setOrden("warehouse", "caotico")], stocked()),
    );
    const room = layout.areas.find((a) => a.id === "warehouse")!;
    const slots = layout.entities.filter((s) => s.areaId === "warehouse");
    for (const s of slots) {
      assert.ok(s.x >= room.x && s.x + s.width <= room.x + room.width);
      assert.ok(s.y >= room.y && s.y + s.height <= room.y + room.height);
    }
    for (let i = 0; i < slots.length; i++)
      for (let j = i + 1; j < slots.length; j++)
        assert.equal(overlap(slots[i]!, slots[j]!), false);
  });

  it("recargar el mismo mundo da la misma disposición", () => {
    const world = apply([setOrden("warehouse", "caotico")], stocked());
    assert.deepEqual(layoutOf(world), layoutOf(structuredClone(world)));
  });

  it("volver a ordenado restablece la disposición original", () => {
    const tidy = stocked();
    const back = apply(
      [setOrden("warehouse", "ordenado")],
      apply([setOrden("warehouse", "caotico")], tidy),
    );
    assert.deepEqual(layoutOf(back).entities, layoutOf(tidy).entities);
  });
});

describe("cambios en vivo: llenar el muelle de camiones", () => {
  const trucks = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      type: "ADD_ENTITY",
      entity: {
        id: `truck-${i}`,
        type: "truck",
        name: `Camión ${i}`,
        areaId: "dock",
      },
    }));
  const withDock = (n: number) =>
    apply([
      {
        type: "ADD_AREA",
        area: { id: "dock", type: "loading_dock", name: "Muelle" },
      },
      ...trucks(n),
    ]);

  it("produce las entidades esperadas, todas legibles y sin solaparse", () => {
    const world = withDock(4);
    assert.equal(world.entities.filter((e) => e.areaId === "dock").length, 4);
    const layout = layoutOf(world);
    const slots = layout.entities.filter((s) => s.areaId === "dock");
    assert.equal(slots.length, 4);
    assert.equal(layout.overflows, undefined);
    for (let i = 0; i < slots.length; i++)
      for (let j = i + 1; j < slots.length; j++)
        assert.equal(overlap(slots[i]!, slots[j]!), false);
  });

  it("si no caben, el excedente se agrupa en +N sin crecer el área", () => {
    const small = layoutOf(withDock(4));
    const full = layoutOf(withDock(40));
    const slots = full.entities.filter((s) => s.areaId === "dock");
    const chip = full.overflows?.find((o) => o.areaId === "dock");
    assert.ok(chip);
    assert.equal(slots.length + chip.count, 40);
    assert.deepEqual(
      full.areas.find((a) => a.id === "dock"),
      small.areas.find((a) => a.id === "dock"),
    );
    for (const s of slots) assert.ok((s.scale ?? 1) >= 0.5 - 1e-9);
    for (const s of slots) assert.equal(overlap(s, chip), false);
  });
});
