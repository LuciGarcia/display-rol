import type { WorldState } from "../../domain/common/state";
import { ORDER_VALUES, type Order } from "../../domain/common/vocabulary";

// Qué clase de objeto es cada entidad y cuánto espacio ocupa vista desde arriba.
// Es la única fuente de verdad: el layout lo usa para reservar lugar y el renderer para dibujar.
// Se decide por el tipo semántico (nunca por id ni nombre) y lo desconocido cae a "generic".

export type ObjectKind =
  "box" | "shelf" | "desk" | "conveyor" | "machine" | "truck" | "generic";

export type Rotation = 0 | 90 | 180 | 270;

// Tamaño en px con el eje largo en horizontal y el "frente" hacia +x
export const FOOTPRINT: Record<ObjectKind, { width: number; height: number }> =
  {
    box: { width: 40, height: 36 },
    shelf: { width: 72, height: 24 },
    desk: { width: 56, height: 36 },
    conveyor: { width: 96, height: 22 },
    machine: { width: 52, height: 40 },
    truck: { width: 96, height: 44 },
    generic: { width: 60, height: 40 },
  };

// Palabras clave (en español e inglés) por clase. El orden es la prioridad.
const KEYWORDS: ReadonlyArray<readonly [ObjectKind, readonly string[]]> = [
  ["truck", ["truck", "camion", "lorry", "trailer", "semi"]],
  ["conveyor", ["conveyor", "conveyer", "cinta", "belt", "transportadora"]],
  ["shelf", ["shelf", "shelve", "shelving", "estante", "estanteria", "rack"]],
  [
    "desk",
    ["desk", "table", "mesa", "escritorio", "workbench", "bench", "counter"],
  ],
  [
    "machine",
    ["machine", "maquina", "press", "lathe", "torno", "cnc", "equipment"],
  ],
  ["box", ["box", "caja", "crate", "carton", "pallet", "palet", "paquete"]],
];

const fold = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// El token tal cual o sin plural ("machines" → "machine", "boxes" → "box")
const singulars = (token: string) => [
  token,
  token.replace(/s$/, ""),
  token.replace(/es$/, ""),
];

/** Clase de objeto de un tipo de entidad (texto libre que escribe la IA). */
export function kindOf(type: string): ObjectKind {
  const tokens = fold(type)
    .split(/[^a-z]+/)
    .filter(Boolean);
  for (const [kind, words] of KEYWORDS) {
    if (tokens.some((t) => singulars(t).some((w) => words.includes(w))))
      return kind;
  }
  return "generic";
}

/** Orientación declarada en state.orientation (grados o "vertical"/"horizontal"). */
export function rotationOf(state: WorldState): Rotation {
  const value = state.orientation;
  let degrees = 0;
  if (typeof value === "number") degrees = value;
  else if (typeof value === "string") {
    const text = fold(value).trim();
    if (text === "vertical") degrees = 90;
    else if (text !== "horizontal" && Number.isFinite(Number(text)))
      degrees = Number(text);
  }
  return ((((Math.round(degrees / 90) % 4) + 4) % 4) * 90) as Rotation;
}

/** Casillero que ocupa un objeto girado `angle` grados: el rectángulo que lo contiene. */
export function itemBox(kind: ObjectKind, angle: number) {
  const { width, height } = FOOTPRINT[kind];
  const rad = (angle * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  return {
    width: Math.round(width * cos + height * sin),
    height: Math.round(width * sin + height * cos),
  };
}

// Desorden: inclinación máxima (grados) según el "orden" del área
const TILT_MAX: Record<Order, number> = {
  ordenado: 0,
  desordenado: 12,
  caotico: 45,
};

/** "orden" del área; lo desconocido cuenta como ordenado. */
export function orderOf(state: WorldState): Order {
  const value = state.orden;
  return ORDER_VALUES.find((o) => o === value) ?? "ordenado";
}

// Hash determinista de un texto a [0, 1): FNV-1a. Sin azar: recargar da la misma disposición.
function hash01(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  }
  return (h >>> 0) / 4294967296;
}

/** Inclinación extra (grados) de un objeto en un área con ese orden. Estable por id. */
export function tiltOf(order: Order, id: string, kind: ObjectKind): number {
  if (kind === "generic") return 0; // el marcador genérico no se gira
  return Math.round((hash01(id) * 2 - 1) * TILT_MAX[order]);
}

// Las personas (roles) ocupan siempre el mismo casillero
export const ROLE_BOX = { width: 80, height: 44 } as const;
