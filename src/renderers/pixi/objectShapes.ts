import { Graphics } from "pixi.js";
import type { ObjectKind } from "../../engine/layout/objectKinds";
import { INK, OBJECT, mix, type StatusTone } from "../visual/theme";

// Dibujo de cada clase de objeto VISTO DESDE ARRIBA (planta), con el eje largo en horizontal y el
// frente hacia +x. Se dibuja siempre en su caja (0, 0, width, height); el renderer lo gira.
// Cada forma es una función pura de (tamaño, estado): no conoce escenarios ni rubros.

type Shape = (
  g: Graphics,
  w: number,
  h: number,
  tone: StatusTone | null,
) => void;

const edge = (color: number) => mix(color, INK.shadow, 0.45);

function slab(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  color: number,
  radius = 2,
) {
  g.roundRect(x, y, w, h, radius);
  g.fill({ color });
  g.stroke({ color: edge(color), width: 1 });
}

// Luz de estado de la máquina: verde normal, amarilla dañada, roja rota
const ledColor = (tone: StatusTone | null) =>
  tone === "critical"
    ? OBJECT.ledCritical
    : tone === "warning"
      ? OBJECT.hazard
      : OBJECT.ledOk;

const truck: Shape = (g, w, h) => {
  const cabW = w * 0.31;
  const trailerW = w - cabW - 3;
  const bodyTop = 4;
  const bodyH = h - 8;
  // Ruedas: asoman por los costados (se dibujan primero, el cuerpo las tapa en parte)
  for (const x of [8, 22, trailerW + 8]) {
    g.rect(x, 0, 12, h);
    g.fill({ color: INK.shadow, alpha: 0.9 });
  }
  // Acoplamiento entre acoplado y cabina
  g.rect(trailerW - 1, h / 2 - 3, 6, 6);
  g.fill({ color: OBJECT.coupling });
  // Acoplado: techo con nervaduras
  slab(g, 0, bodyTop, trailerW, bodyH, OBJECT.truckTrailer, 3);
  for (let x = 8; x < trailerW - 4; x += 8) {
    g.moveTo(x, bodyTop + 2).lineTo(x, bodyTop + bodyH - 2);
  }
  g.stroke({ color: OBJECT.truckRib, width: 1, alpha: 0.7 });
  // Cabina: techo, parabrisas al frente y luneta atrás
  const cabX = trailerW + 3;
  slab(g, cabX, bodyTop + 3, cabW, bodyH - 6, OBJECT.truckCab, 4);
  g.rect(cabX + cabW - 7, bodyTop + 6, 4, bodyH - 12);
  g.fill({ color: OBJECT.glass });
  g.rect(cabX + 3, bodyTop + 7, 2, bodyH - 14);
  g.fill({ color: OBJECT.glass, alpha: 0.8 });
  // Espejos
  g.rect(cabX + cabW - 12, bodyTop + 1, 4, 3);
  g.rect(cabX + cabW - 12, bodyTop + bodyH - 4, 4, 3);
  g.fill({ color: OBJECT.glass });
};

const conveyor: Shape = (g, w, h) => {
  slab(g, 0, 0, w, h, OBJECT.conveyorFrame, 3); // bastidor
  g.roundRect(3, 3, w - 6, h - 6, 2);
  g.fill({ color: OBJECT.belt }); // cinta
  for (let x = 12; x < w - 8; x += 8) {
    g.moveTo(x, 4).lineTo(x, h - 4);
  }
  g.stroke({ color: OBJECT.roller, width: 1, alpha: 0.8 }); // rodillos
  for (const x of [2, w - 8]) {
    g.rect(x, 2, 6, h - 4);
    g.fill({ color: OBJECT.drum }); // tambores de los extremos
  }
  // Flechas del sentido de avance
  for (const cx of [w * 0.3, w * 0.5, w * 0.7]) {
    g.moveTo(cx - 3, h / 2 - 4)
      .lineTo(cx + 2, h / 2)
      .lineTo(cx - 3, h / 2 + 4);
  }
  g.stroke({ color: OBJECT.arrow, width: 2, alpha: 0.9 });
};

const machine: Shape = (g, w, h, tone) => {
  slab(g, 0, 0, w, h, OBJECT.machineBody, 4);
  slab(g, 4, 6, w - 8, h - 18, OBJECT.machineLid, 3); // tapa superior
  // Motor o ventilador
  g.circle(w * 0.3, h * 0.38, 9);
  g.fill({ color: OBJECT.motor });
  g.moveTo(w * 0.3 - 7, h * 0.38).lineTo(w * 0.3 + 7, h * 0.38);
  g.moveTo(w * 0.3, h * 0.38 - 7).lineTo(w * 0.3, h * 0.38 + 7);
  g.stroke({ color: OBJECT.spoke, width: 1.5 });
  // Franja de peligro en el borde trasero
  for (let x = 2; x < w - 2; x += 8) {
    g.rect(x, 1.5, 4, 3);
  }
  g.fill({ color: OBJECT.hazard });
  // Tablero de control con luz de estado
  g.rect(6, h - 11, w - 12, 7);
  g.fill({ color: OBJECT.panel });
  g.circle(w - 11, h - 7.5, 2.5);
  g.fill({ color: ledColor(tone) });
  g.circle(w - 19, h - 7.5, 2);
  g.fill({ color: OBJECT.machineBody });
};

const desk: Shape = (g, w, h) => {
  const topH = h - 10;
  // Silla debajo del borde delantero del escritorio
  g.ellipse(w / 2, h - 6, 9, 6);
  g.fill({ color: OBJECT.chair });
  slab(g, 0, 0, w, topH, OBJECT.wood, 3); // tablero
  slab(g, w / 2 - 9, 3, 18, 4, OBJECT.monitor, 1); // monitor (de canto)
  slab(g, w / 2 - 10, topH - 11, 20, 7, OBJECT.plastic, 1); // teclado
  g.ellipse(w / 2 + 17, topH - 7, 3, 4);
  g.fill({ color: OBJECT.plastic }); // mouse
};

const shelf: Shape = (g, w, h) => {
  slab(g, 0, 0, w, h, OBJECT.shelfFrame, 2); // estructura
  const bay = w / 3;
  g.moveTo(bay, 0).lineTo(bay, h);
  g.moveTo(bay * 2, 0).lineTo(bay * 2, h);
  g.stroke({ color: OBJECT.shelfDivider, width: 2 });
  // Cajas apiladas en cada módulo (posiciones fijas: el dibujo es estable)
  const boxes: ReadonlyArray<
    readonly [number, number, number, number, number]
  > = [
    [3, 3, 11, 8, OBJECT.kraft],
    [15, 12, 7, 9, OBJECT.kraftDark],
    [bay + 4, 4, 9, 14, OBJECT.kraft],
    [bay + 14, 5, 6, 8, OBJECT.kraftLight],
    [bay * 2 + 3, 12, 13, 8, OBJECT.kraftDark],
    [bay * 2 + 5, 3, 8, 7, OBJECT.kraft],
  ];
  for (const [x, y, bw, bh, color] of boxes) slab(g, x, y, bw, bh, color, 1);
};

const box: Shape = (g, w, h) => {
  slab(g, 0, 0, w, h, OBJECT.kraft, 2);
  g.rect(w / 2 - 3, 0, 6, h); // cinta de embalar
  g.fill({ color: OBJECT.tape });
  g.rect(w - 14, h - 11, 9, 6); // etiqueta
  g.fill({ color: OBJECT.paper });
};

// "generic" no tiene forma propia: el renderer usa el marcador neutro (color por tipo + inicial)
export const OBJECT_SHAPES: Record<Exclude<ObjectKind, "generic">, Shape> = {
  truck,
  conveyor,
  machine,
  desk,
  shelf,
  box,
};
