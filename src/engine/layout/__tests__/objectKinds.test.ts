import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FOOTPRINT,
  itemBox,
  kindOf,
  orderOf,
  rotationOf,
  tiltOf,
} from "../objectKinds";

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
  it("intercambia ancho y alto a 90 grados y conserva a 180", () => {
    const { width, height } = FOOTPRINT.conveyor;
    assert.deepEqual(itemBox("conveyor", 0), { width, height });
    assert.deepEqual(itemBox("conveyor", 90), { width: height, height: width });
    assert.deepEqual(itemBox("conveyor", 180), { width, height });
  });

  it("un giro intermedio da el rectángulo que contiene al objeto", () => {
    const box = itemBox("truck", 30);
    assert.ok(box.width > FOOTPRINT.truck.height);
    assert.ok(box.height > FOOTPRINT.truck.height);
  });
});

describe("desorden", () => {
  it("orderOf: lo desconocido es ordenado", () => {
    assert.equal(orderOf({}), "ordenado");
    assert.equal(orderOf({ orden: "caotico" }), "caotico");
    assert.equal(orderOf({ orden: "raro" }), "ordenado");
  });

  it("tiltOf: 0 si está ordenado o es genérico; estable y acotado si no", () => {
    assert.equal(tiltOf("ordenado", "m1", "machine"), 0);
    assert.equal(tiltOf("caotico", "m1", "generic"), 0);
    const a = tiltOf("caotico", "m1", "machine");
    assert.equal(a, tiltOf("caotico", "m1", "machine"));
    for (let i = 0; i < 50; i++) {
      assert.ok(Math.abs(tiltOf("desordenado", `id${i}`, "box")) <= 12);
      assert.ok(Math.abs(tiltOf("caotico", `id${i}`, "box")) <= 45);
    }
    const spread = new Set(
      Array.from({ length: 20 }, (_, i) => tiltOf("caotico", `x${i}`, "box")),
    );
    assert.ok(spread.size > 5, "los objetos no deben inclinarse todos igual");
  });
});
