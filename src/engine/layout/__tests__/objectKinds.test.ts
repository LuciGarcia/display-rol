import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FOOTPRINT, itemBox, kindOf, rotationOf } from "../objectKinds";
import { packItems } from "../slotPacking";

describe("kindOf", () => {
  it("reconoce sinónimos en español e inglés, con acentos y plurales", () => {
    const cases: [string, string][] = [
      ["truck", "truck"],
      ["Camión", "truck"],
      ["delivery_truck", "truck"],
      ["conveyor_belt", "conveyor"],
      ["cinta transportadora", "conveyor"],
      ["machine", "machine"],
      ["machines", "machine"],
      ["press", "machine"],
      ["Máquina", "machine"],
      ["shelf", "shelf"],
      ["estantes", "shelf"],
      ["desk", "desk"],
      ["tables", "desk"],
      ["mesa", "desk"],
      ["boxes", "box"],
      ["caja", "box"],
    ];
    for (const [type, kind] of cases) assert.equal(kindOf(type), kind, type);
  });

  it("lo desconocido (y la cama, excluida del MVP) cae a generic", () => {
    assert.equal(kindOf("widget"), "generic");
    assert.equal(kindOf("bed"), "generic");
    assert.equal(kindOf(""), "generic");
  });
});

describe("rotationOf", () => {
  it("normaliza grados y palabras a 0/90/180/270", () => {
    assert.equal(rotationOf({}), 0);
    assert.equal(rotationOf({ orientation: 90 }), 90);
    assert.equal(rotationOf({ orientation: -90 }), 270);
    assert.equal(rotationOf({ orientation: 450 }), 90);
    assert.equal(rotationOf({ orientation: "vertical" }), 90);
    assert.equal(rotationOf({ orientation: "horizontal" }), 0);
    assert.equal(rotationOf({ orientation: "180" }), 180);
    assert.equal(rotationOf({ orientation: "raro" }), 0);
  });
});

describe("itemBox", () => {
  it("intercambia ancho y alto al girar 90 o 270 grados", () => {
    const flat = itemBox("conveyor", 0);
    const turned = itemBox("conveyor", 90);
    assert.equal(flat.objectWidth, FOOTPRINT.conveyor.width);
    assert.equal(turned.objectWidth, FOOTPRINT.conveyor.height);
    assert.equal(turned.objectHeight, FOOTPRINT.conveyor.width);
    assert.equal(itemBox("conveyor", 180).objectWidth, flat.objectWidth);
  });
});

describe("packItems", () => {
  const region = { x: 10, y: 20, width: 300, height: 160 };
  const overlap = (
    a: { x: number; y: number; width: number; height: number },
    b: typeof a,
  ) =>
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height;

  for (const count of [1, 6, 30, 80]) {
    it(`${count} casilleros: dentro de la región y sin superponerse`, () => {
      const items = Array.from({ length: count }, (_, i) => ({
        width: 56 + (i % 3) * 20,
        height: 40 + (i % 2) * 20,
      }));
      const placed = packItems(items, region);
      assert.equal(placed.length, count);
      for (const p of placed) {
        assert.ok(p.x >= region.x && p.y >= region.y);
        assert.ok(p.x + p.width <= region.x + region.width);
        assert.ok(p.y + p.height <= region.y + region.height);
      }
      for (let i = 0; i < placed.length; i++)
        for (let j = i + 1; j < placed.length; j++)
          assert.equal(overlap(placed[i]!, placed[j]!), false, `${i}/${j}`);
    });
  }

  it("es determinista y no escala si todo entra", () => {
    const items = [
      { width: 60, height: 50 },
      { width: 80, height: 50 },
    ];
    assert.deepEqual(packItems(items, region), packItems(items, region));
    assert.equal(packItems(items, region)[0]!.scale, 1);
  });

  it("agregar un casillero al final no mueve los anteriores", () => {
    const items = Array.from({ length: 4 }, () => ({ width: 60, height: 50 }));
    const before = packItems(items, region);
    const after = packItems([...items, { width: 60, height: 50 }], region);
    assert.deepEqual(after.slice(0, 4), before);
  });
});
