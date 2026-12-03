import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Container } from "pixi.js";
import { Transitions, type Clock } from "../transitions";
import { PixiOverflowRenderer } from "../PixiOverflowRenderer";

function fakeClock() {
  const fns = new Set<(t: { deltaMS: number }) => void>();
  const clock: Clock = {
    add: (fn) => fns.add(fn),
    remove: (fn) => fns.delete(fn),
  };
  return {
    clock,
    tick: (ms: number) => [...fns].forEach((fn) => fn({ deltaMS: ms })),
    active: () => fns.size,
  };
}

describe("transiciones", () => {
  it("fadeIn lleva la opacidad de 0 a 1 y libera el reloj", () => {
    const c = fakeClock();
    const view = new Container();
    new Transitions(c.clock).fadeIn(view, 200);
    assert.equal(view.alpha, 0);
    c.tick(100);
    assert.ok(view.alpha > 0 && view.alpha < 1);
    c.tick(100);
    assert.equal(view.alpha, 1);
    assert.equal(c.active(), 0);
  });

  it("fadeOut avisa al terminar", () => {
    const c = fakeClock();
    const view = new Container();
    let done = false;
    new Transitions(c.clock).fadeOut(view, () => (done = true), 200);
    c.tick(150);
    assert.equal(done, false);
    c.tick(150);
    assert.equal(done, true);
    assert.equal(view.alpha, 0);
  });

  it("glide parte de la posición anterior y termina en la nueva", () => {
    const c = fakeClock();
    const view = new Container();
    view.position.set(100, 50);
    new Transitions(c.clock).glide(view, { x: 0, y: 0 }, 300);
    assert.deepEqual([view.x, view.y], [0, 0]);
    c.tick(300);
    assert.deepEqual([view.x, view.y], [100, 50]);
  });

  it("no toca una vista destruida a mitad de camino", () => {
    const c = fakeClock();
    const view = new Container();
    new Transitions(c.clock).fadeIn(view, 200);
    view.destroy();
    assert.doesNotThrow(() => c.tick(300));
  });

  it("sin reloj el cambio es inmediato", () => {
    const view = new Container();
    let done = false;
    new Transitions(null).fadeOut(view, () => (done = true));
    assert.equal(view.alpha, 0);
    assert.equal(done, true);
  });

  it("dispose corta lo pendiente", () => {
    const c = fakeClock();
    const t = new Transitions(c.clock);
    t.fadeIn(new Container(), 200);
    t.dispose();
    assert.equal(c.active(), 0);
  });
});

describe("pastilla +N", () => {
  it("se coloca en su casillero y escala", () => {
    const view = PixiOverflowRenderer.renderOverflow({
      areaId: "a",
      count: 7,
      x: 10,
      y: 20,
      width: 22,
      height: 11,
      scale: 0.5,
    });
    assert.deepEqual([view.x, view.y, view.scale.x], [10, 20, 0.5]);
    assert.equal(view.children.length, 2);
  });
});
