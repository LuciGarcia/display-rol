import { Container, Graphics } from "pixi.js";
import type {
  CirculationLayout,
  OpeningLayout,
  Rect,
  WallLayout,
} from "../../engine/layout/types";
import { BUILDING, INK } from "../visual/theme";
import { hashString } from "../visual/semantics";
import { createFloorSprite } from "./floorMaterials";

// Dibuja la construcción física que el LayoutEngine ya calculó: no decide ninguna posición.
export class PixiBuildingRenderer {
  // Debajo de las áreas: sombra proyectada del conjunto + suelo de circulación.
  public static renderFloor(
    areas: readonly Rect[],
    circulation: readonly CirculationLayout[],
  ): Container {
    const container = new Container();
    container.label = "building-floor";
    const g = new Graphics();

    for (const r of [...areas, ...circulation]) {
      g.rect(r.x + BUILDING.shadowX, r.y + BUILDING.shadowY, r.width, r.height);
    }
    g.fill({ color: INK.shadow, alpha: BUILDING.shadowAlpha });
    container.addChild(g);

    // Suelo de circulación con textura (o color plano si no hay lienzo)
    const flat = new Graphics();
    for (const c of circulation) {
      const sprite = createFloorSprite(
        "concrete",
        false,
        BUILDING.circulationFloor,
        c.width,
        c.height,
        hashString(`${c.x}:${c.y}`),
      );
      if (sprite) {
        sprite.position.set(c.x, c.y);
        container.addChild(sprite);
      } else {
        flat.rect(c.x, c.y, c.width, c.height);
      }
    }
    flat.fill({ color: BUILDING.circulationFloor });
    container.addChild(flat);

    const guides = new Graphics();

    // Línea guía discontinua a lo largo del eje mayor de cada pasillo
    for (const c of circulation) {
      if (c.width >= c.height) {
        const y = c.y + c.height / 2;
        for (let x = c.x + 14; x < c.x + c.width - 24; x += 28)
          guides.moveTo(x, y).lineTo(x + 14, y);
      } else {
        const x = c.x + c.width / 2;
        for (let y = c.y + 14; y < c.y + c.height - 24; y += 28)
          guides.moveTo(x, y).lineTo(x, y + 14);
      }
    }
    guides.stroke({ color: BUILDING.circulationLine, width: 2, alpha: 0.8 });

    container.addChild(guides);
    return container;
  }

  // Encima de las áreas: muros con altura aparente y puertas abiertas hacia su habitación.
  public static renderWalls(
    walls: readonly WallLayout[],
    openings: readonly OpeningLayout[],
    areas: readonly (Rect & { id: string })[] = [],
  ): Container {
    const container = new Container();
    container.label = "building-walls";
    const t = BUILDING.wallThickness;
    const h = BUILDING.wallHeight;
    const g = new Graphics();

    // Cada muro es un bloque visto desde arriba: cara superior + cara frontal (la del sur).
    // Se prolonga medio grosor en cada extremo: las esquinas y las jambas quedan cerradas.
    const tops: Rect[] = [];
    const faces: Rect[] = [];
    for (const w of walls) {
      if (w.y1 === w.y2) {
        const top = {
          x: w.x1 - t / 2,
          y: w.y1 - t / 2,
          width: w.x2 - w.x1 + t,
          height: t,
        };
        tops.push(top);
        faces.push({ ...top, y: top.y + t, height: h });
      } else {
        const top = {
          x: w.x1 - t / 2,
          y: w.y1 - t / 2,
          width: t,
          height: w.y2 - w.y1 + t,
        };
        tops.push(top);
        faces.push({ ...top, y: top.y + top.height, height: h }); // remate inferior
      }
    }

    for (const r of [...tops, ...faces]) {
      g.rect(r.x + BUILDING.shadowX, r.y + h, r.width, r.height);
    }
    g.fill({ color: INK.shadow, alpha: BUILDING.shadowAlpha });
    for (const r of faces) g.rect(r.x, r.y, r.width, r.height);
    g.fill({ color: BUILDING.wallFace });
    for (const r of tops) g.rect(r.x, r.y, r.width, r.height);
    g.fill({ color: BUILDING.wall });
    for (const r of tops) g.rect(r.x, r.y, r.width, 1); // luz en el canto superior
    g.fill({ color: BUILDING.wallHighlight, alpha: 0.8 });

    for (const o of openings) {
      const horizontal = o.orientation === "h";
      const x2 = horizontal ? o.x + o.length : o.x;
      const y2 = horizontal ? o.y : o.y + o.length;
      g.rect(o.x - t / 2, o.y - t / 2, t, t);
      g.rect(x2 - t / 2, y2 - t / 2, t, t);
    }
    g.fill({ color: BUILDING.doorJamb });

    // Umbral
    for (const o of openings) {
      g.moveTo(o.x, o.y).lineTo(
        o.orientation === "h" ? o.x + o.length : o.x,
        o.orientation === "h" ? o.y : o.y + o.length,
      );
    }
    g.stroke({ color: BUILDING.doorSill, width: 2, alpha: 0.9 });

    // Hoja abierta 90° hacia adentro de su habitación + arco de giro
    const areaBy = new Map(areas.map((a) => [a.id, a]));
    for (const o of openings) {
      const swing = doorSwing(o, areaBy.get(o.areaId));
      // arc() se une al punto anterior: se parte del inicio del arco para no trazar líneas sueltas
      g.moveTo(
        o.x + Math.cos(swing.arcFrom) * o.length,
        o.y + Math.sin(swing.arcFrom) * o.length,
      );
      g.arc(o.x, o.y, o.length, swing.arcFrom, swing.arcTo);
      g.stroke({ color: BUILDING.doorSill, width: 1, alpha: 0.35 });
      g.moveTo(o.x, o.y).lineTo(swing.leafX, swing.leafY);
      g.stroke({ color: BUILDING.doorLeaf, width: 3 });
    }

    container.addChild(g);
    return container;
  }
}

export interface DoorSwing {
  leafX: number;
  leafY: number;
  arcFrom: number;
  arcTo: number;
}

/** Geometría de la hoja de una puerta: bisagra en (x, y), abre hacia el interior del área. */
export function doorSwing(o: OpeningLayout, area: Rect | undefined): DoorSwing {
  const horizontal = o.orientation === "h";
  const inward = area
    ? (
        horizontal
          ? area.y + area.height / 2 > o.y
          : area.x + area.width / 2 > o.x
      )
      ? 1
      : -1
    : 1;
  const leafAngle = horizontal
    ? (inward * Math.PI) / 2
    : inward > 0
      ? 0
      : Math.PI;
  const jambAngle = horizontal ? 0 : Math.PI / 2;
  return {
    leafX: Math.round(o.x + Math.cos(leafAngle) * o.length),
    leafY: Math.round(o.y + Math.sin(leafAngle) * o.length),
    arcFrom: Math.min(leafAngle, jambAngle),
    arcTo: Math.max(leafAngle, jambAngle),
  };
}
