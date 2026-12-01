import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Sprite, Texture } from "pixi.js";
import { PixiEntityRenderer } from "../PixiEntityRenderer";
import type { TextureLoader } from "../spriteAsset";
import type { ResolvedAsset } from "../../../assets/types";
import type { ObjectKind } from "../../../engine/layout/objectKinds";

const entity = {
  id: "o1",
  type: "x",
  name: "O1",
  areaId: "a",
  localPosition: { x: 0, y: 0, z: 0 },
  state: {},
};
const slot = (kind?: ObjectKind, rotation?: 0 | 90 | 180 | 270, scale = 1) => ({
  id: "o1",
  areaId: "a",
  x: 5,
  y: 7,
  width: 96,
  height: 70,
  kind,
  rotation,
  scale,
});
const asset: ResolvedAsset = {
  assetId: "any",
  kind: "svg",
  url: "x.svg",
} as unknown as ResolvedAsset;
const loader =
  (calls: string[]): TextureLoader =>
  async (url) => {
    calls.push(String(url));
    return Texture.EMPTY;
  };
const flush = () => new Promise((r) => setTimeout(r, 0));

describe("objetos vistos desde arriba", () => {
  it("las clases conocidas se dibujan como forma y no cargan el sprite lateral", async () => {
    const kinds: ObjectKind[] = [
      "truck",
      "conveyor",
      "machine",
      "desk",
      "shelf",
      "box",
    ];
    for (const kind of kinds) {
      const calls: string[] = [];
      const c = PixiEntityRenderer.renderEntity(
        entity,
        slot(kind),
        asset,
        loader(calls),
      );
      await flush();
      assert.equal(calls.length, 0, kind);
      assert.ok(!c.children.some((ch) => ch instanceof Sprite), kind);
    }
  });

  it("generic conserva el sprite del asset", async () => {
    const calls: string[] = [];
    PixiEntityRenderer.renderEntity(
      entity,
      slot("generic"),
      asset,
      loader(calls),
    );
    await flush();
    assert.equal(calls.length, 1);
  });

  it("aplica la escala del casillero al contenedor", () => {
    const c = PixiEntityRenderer.renderEntity(
      entity,
      slot("box", 0, 0.5),
      null,
      loader([]),
    );
    assert.equal(c.scale.x, 0.5);
  });
});
