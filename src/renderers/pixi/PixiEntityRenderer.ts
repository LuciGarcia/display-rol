import { Container, Graphics } from "pixi.js";
import type { Entity } from "../../domain/world/entity";
import type { SlotLayout } from "../../engine/layout/types";
import type { ResolvedAsset } from "../../assets/types";
import { resolveEntityVisual } from "../visual/semantics";
import { INK, TONES, mix } from "../visual/theme";
import { FOOTPRINT, itemBox } from "../../engine/layout/objectKinds";
import { OBJECT_SHAPES } from "./objectShapes";
import { makeText } from "./PixiText";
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
    // Giro total: el de la orientación más la inclinación del desorden (el casillero ya la contempla)
    const angle = (slot.rotation ?? 0) + (slot.tilt ?? 0);
    // Medidas sin escalar: el layout ya reservó el casillero y, si la habitación está llena, un
    // factor de escala que se aplica a todo el objeto
    const box = itemBox(kind, angle);
    const container = new Container();
    container.x = slot.x;
    container.y = slot.y;
    container.scale.set(slot.scale ?? 1);

    // Sombra proyectada con luz fija (arriba a la izquierda): se desplaza sin girar su dirección
    const shadow = new Graphics();
    if (kind === "generic") {
      shadow.roundRect(2, 3, box.width, box.height, 4);
    } else {
      const { width, height } = FOOTPRINT[kind];
      shadow.roundRect(-width / 2, -height / 2, width, height, 4);
      shadow.position.set(box.width / 2 + 2, box.height / 2 + 3);
      shadow.rotation = (angle * Math.PI) / 180;
    }
    shadow.fill({ color: INK.shadow, alpha: 0.26 });
    container.addChild(shadow);

    // Los objetos conocidos se dibujan en planta; solo lo desconocido usa el marcador genérico
    // (color estable por tipo + inicial), que además puede ser reemplazado por un sprite
    const placeholder = new Container();
    if (kind === "generic") {
      const body = new Graphics();
      body.roundRect(0, 0, box.width, box.height, 6);
      body.fill({ color: visual.color });
      body.stroke({ color: mix(visual.color, INK.shadow, 0.35), width: 2 });
      placeholder.addChild(body);
      const initial = makeText(visual.initial, 16, INK.white, true);
      initial.anchor.set(0.5);
      initial.x = box.width / 2;
      initial.y = box.height / 2;
      placeholder.addChild(initial);
    } else {
      const { width, height } = FOOTPRINT[kind];
      const shape = new Graphics();
      OBJECT_SHAPES[kind](shape, width, height, visual.badge);
      shape.pivot.set(width / 2, height / 2);
      shape.position.set(box.width / 2, box.height / 2);
      shape.rotation = (angle * Math.PI) / 180;
      placeholder.addChild(shape);
    }
    container.addChild(placeholder);

    // Insignia de condición (dañado / roto) en la esquina del objeto
    if (visual.badge) {
      const bx = box.width - 3;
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
      applyAsset({
        container,
        placeholder,
        asset,
        box: { x: 0, y: 0, ...box },
        loadTexture,
      });
    }
    return container;
  }
}
