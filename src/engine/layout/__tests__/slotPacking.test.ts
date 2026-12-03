import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { packItems } from "../slotPacking";

const region = { x: 10, y: 20, width: 300, height: 160 };
const overlap = (
  a: { x: number; y: number; width: number; height: number },
  b: typeof a,
) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

const sizes = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    width: 56 + (i % 3) * 20,
    height: 40 + (i % 2) * 20,
  }));

describe("packItems", () => {
  for (const count of [1, 6, 30, 80]) {
    it(`${count} casilleros: dentro de la región, sin superponerse y legibles`, () => {
      const { placed, overflow } = packItems(sizes(count), region);
      const shown = placed.filter((p) => p !== null);
      const all = overflow ? [...shown, overflow] : shown;
      assert.equal(shown.length + (overflow?.count ?? 0), count);
      for (const p of all) {
        assert.ok(p.x >= region.x && p.y >= region.y);
        assert.ok(p.x + p.width <= region.x + region.width);
        assert.ok(p.y + p.height <= region.y + region.height);
        assert.ok(p.scale >= 0.5 - 1e-9, "escala ilegible");
      }
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++)
          assert.equal(overlap(all[i]!, all[j]!), false, `${i}/${j}`);
    });
  }

  it("lo que no entra legible se agrupa en un +N con la cuenta exacta", () => {
    const { placed, overflow } = packItems(sizes(80), region);
    assert.ok(overflow);
    assert.equal(overflow.count, placed.filter((p) => p === null).length);
    // se ocultan siempre los últimos
    const firstHidden = placed.indexOf(null);
    assert.ok(placed.slice(firstHidden).every((p) => p === null));
  });

  it("los casilleros fijos (personas) nunca se ocultan", () => {
    const items = [...sizes(80), { width: 80, height: 44, fixed: true }];
    const { placed } = packItems(items, region);
    assert.ok(placed[80]);
  });

  it("es determinista y no escala si todo entra", () => {
    const items = [
      { width: 60, height: 50 },
      { width: 80, height: 50 },
    ];
    assert.deepEqual(packItems(items, region), packItems(items, region));
    assert.equal(packItems(items, region).placed[0]!.scale, 1);
    assert.equal(packItems(items, region).overflow, null);
  });

  it("agregar un casillero al final no mueve los anteriores", () => {
    const items = Array.from({ length: 4 }, () => ({ width: 60, height: 50 }));
    const before = packItems(items, region).placed;
    const after = packItems(
      [...items, { width: 60, height: 50 }],
      region,
    ).placed;
    assert.deepEqual(after.slice(0, 4), before);
  });
});
