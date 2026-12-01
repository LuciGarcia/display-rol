import { Container, Graphics } from "pixi.js";
import type { Entity } from "../../domain/world/entity";
import type { SlotLayout } from "../../engine/layout/types";
import type { ResolvedAsset } from "../../assets/types";
import {
  estimateTextWidth,
  fitText,
  resolveEntityVisual,
} from "../visual/semantics";
import { INK, TONES, mix } from "../visual/theme";
import { FOOTPRINT, itemBox } from "../../engine/layout/objectKinds";
import { OBJECT_SHAPES } from "./objectShapes";
import { drawPill, makeText } from "./PixiText";
import {
  applyAsset,
  defaultTextureLoader,
  type TextureLoader,
} from "./spriteAsset";

export class PixiEntityRenderer {
  public static renderEntity(
    entity: Entity,
    slot: SlotLayout,
    asset: ResolvedAsset | null = null,
    loadTexture: TextureLoader = defaultTextureLoader,
  ): Container {
    const visual = resolveEntityVisual(entity);
    const kind = slot.kind ?? "generic";
    const rotation = slot.rotation ?? 0;
    // Medidas sin escalar: el layout ya reservó el casillero y, si la habitación está llena, un
    // factor de escala que se aplica a todo el objeto
    const box = itemBox(kind, rotation);
    const left = (box.width - box.objectWidth) / 2; // el objeto va centrado sobre su etiqueta
    const container = new Container();
    container.x = slot.x;
    container.y = slot.y;
    container.scale.set(slot.scale ?? 1);

    // Sombra proyectada con luz fija (arriba a la izquierda), sin girar con el objeto
    const shadow = new Graphics();
    shadow.roundRect(left + 2, 3, box.objectWidth, box.objectHeight, 4);
    shadow.fill({ color: INK.shadow, alpha: 0.26 });
    container.addChild(shadow);

    // Los objetos conocidos se dibujan en planta; solo lo desconocido usa el marcador genérico
    // (color estable por tipo + inicial), que además puede ser reemplazado por un sprite
    const placeholder = new Container();
    if (kind === "generic") {
      const body = new Graphics();
      body.roundRect(left, 0, box.objectWidth, box.objectHeight - 4, 6);
      body.fill({ color: visual.color });
      body.stroke({ color: mix(visual.color, INK.shadow, 0.35), width: 2 });
      placeholder.addChild(body);
      const initial = makeText(visual.initial, 16, INK.white, true);
      initial.anchor.set(0.5);
      initial.x = left + box.objectWidth / 2;
      initial.y = (box.objectHeight - 4) / 2;
      placeholder.addChild(initial);
    } else {
      const { width, height } = FOOTPRINT[kind];
      const shape = new Graphics();
      OBJECT_SHAPES[kind](shape, width, height, visual.badge);
      shape.pivot.set(width / 2, height / 2);
      shape.position.set(left + box.objectWidth / 2, box.objectHeight / 2);
      shape.rotation = (rotation * Math.PI) / 180;
      placeholder.addChild(shape);
    }
    container.addChild(placeholder);

    // Etiqueta con fondo, centrada bajo el objeto: legible sobre cualquier suelo
    const text = fitText(entity.name, box.width - 4, 10);
    const labelWidth = estimateTextWidth(text, 10) + 12;
    const labelX = (box.width - labelWidth) / 2;
    const pill = new Graphics();
    drawPill(pill, labelX, box.objectHeight + 3, labelWidth, 16, INK.pill, 0.78);
    container.addChild(pill);
    const label = makeText(text, 10, INK.white);
    label.x = labelX + 6;
    label.y = box.objectHeight + 6;
    container.addChild(label);

    // Insignia de condición (dañado / roto) en la esquina del objeto
    if (visual.badge) {
      const bx = left + box.objectWidth - 3;
      const badge = new Graphics();
      badge.circle(bx, 3, 8);
      badge.fill({ color: TONES[visual.badge] });
      badge.stroke({ color: INK.white, width: 1.5 });
      container.addChild(badge);
      const mark = makeText("!", 11, INK.white, true);
      mark.anchor.set(0.5);
      mark.x = bx;
      mark.y = 3;
      container.addChild(mark);
    }

    if (asset && kind === "generic") {
      const sprite = { x: left, y: 0, width: box.objectWidth, height: box.objectHeight };
      applyAsset({ container, placeholder, asset, box: sprite, loadTexture });
    }
    return container;
  }
}
