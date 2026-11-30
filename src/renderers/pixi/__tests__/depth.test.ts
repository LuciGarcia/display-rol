import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Container, Graphics } from "pixi.js";
import { AreaSchema } from "../../../domain/world/area";
import { drawAmbientOcclusion } from "../areaDecor";
import { PixiAreaRenderer } from "../PixiAreaRenderer";

describe("profundidad", () => {
  it("la oclusión ambiental dibuja bandas que se desvanecen hacia el centro", () => {
    const g = new Graphics();
    drawAmbientOcclusion(g, 200, 160, 6);
    const strokes = g.context.instructions.filter((i) => i.action === "stroke");
    assert.equal(strokes.length, 6);
    const alphas = strokes.map(
      (i) => (i.data as { style: { alpha: number } }).style.alpha,
    );
    assert.deepEqual([...alphas].sort((a, b) => b - a), alphas);
  });

  it("el área se compone con suelo, oclusión y acento en ese orden", () => {
    const area = AreaSchema.parse({ id: "a", type: "office", name: "A" });
    const view: Container = PixiAreaRenderer.renderArea(
      area,
      { x: 0, y: 0, width: 240, height: 200 },
      false,
    );
    const [floor, depth, accent] = view.children;
    assert.ok(floor instanceof Graphics); // sin navegador el suelo es plano
    assert.ok(depth instanceof Graphics && accent instanceof Graphics);
  });
});
