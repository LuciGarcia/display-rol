import { Container, Graphics } from "pixi.js";
import type { OverflowLayout } from "../../engine/layout/types";
import { INK } from "../visual/theme";
import { drawPill, makeText } from "./PixiText";

// "+N": objetos de un área que no entraron legibles. Una sola pastilla por área.
export class PixiOverflowRenderer {
  public static renderOverflow(overflow: OverflowLayout): Container {
    const container = new Container();
    container.x = overflow.x;
    container.y = overflow.y;
    container.scale.set(overflow.scale);
    const pill = new Graphics();
    drawPill(
      pill,
      0,
      0,
      overflow.width / overflow.scale,
      overflow.height / overflow.scale,
      INK.pill,
      0.85,
    );
    container.addChild(pill);
    const label = makeText(`+${overflow.count}`, 12, INK.white, true);
    label.anchor.set(0.5);
    label.x = overflow.width / overflow.scale / 2;
    label.y = overflow.height / overflow.scale / 2;
    container.addChild(label);
    return container;
  }
}
