import type { AreaType } from "../../domain/world/area";

// Único lugar con valores visuales (colores, tipografía, medidas). Los renderers solo
// consumen estos tokens; para cambiar la identidad del tablero se edita este archivo.

export const FONT = "Inter, 'Segoe UI', system-ui, Arial, sans-serif";

export const INK = {
  white: 0xffffff,
  light: 0xf5f7fa,
  dark: 0x1f2937,
  mutedLight: 0xb8c2d0,
  mutedDark: 0x5b6677,
  shadow: 0x000000,
  pill: 0x111827,
  select: 0x4cc9f0,
  night: 0x0b1020,
} as const;

export const BOARD = {
  background: 0x151b28,
  mat: 0x1f2839,
  matLine: 0x2c3750,
  margin: 56,
  dotStep: 40,
} as const;

// Edificio: muros, pasillos y huecos. Los muros se dibujan sobre las áreas.
export const BUILDING = {
  wall: 0x2b3446,
  wallThickness: 6,
  wallHeight: 8, // altura aparente: cuánto se ve la cara frontal del muro
  wallFace: 0x1a2130,
  wallHighlight: 0x4d5a75,
  doorLeaf: 0xb9874a,
  circulationFloor: 0xaab4c3,
  circulationLine: 0x8f9bb0,
  doorJamb: 0xe0a030,
  doorSill: 0xf5f7fa,
  shadowX: 3,
  shadowY: 7,
  shadowAlpha: 0.35,
} as const;

export const METRICS = {
  inset: BUILDING.wallThickness, // margen interior: el muro ocupa la mitad de su grosor dentro del área
  header: 36,
  chipHeight: 18,
  darkMix: 0.68, // cuánto se oscurece un área sin luz
} as const;

// Colores de los objetos vistos en planta (ver pixi/objectShapes.ts)
export const OBJECT = {
  arrow: 0xf2c94c,
  belt: 0x23272d,
  chair: 0x45505e,
  conveyorFrame: 0x56606c,
  coupling: 0x2b3038,
  drum: 0x8a94a1,
  glass: 0x15202c,
  hazard: 0xf1c40f,
  kraft: 0xc99a5b,
  kraftDark: 0xb78447,
  kraftLight: 0xd8b074,
  ledCritical: 0xe74c3c,
  ledOk: 0x2ecc71,
  machineBody: 0x7f8c8d,
  machineLid: 0xa3aeb0,
  monitor: 0x20262d,
  motor: 0x2f3b45,
  panel: 0x34495e,
  paper: 0xf4f1ea,
  plastic: 0xdfe3e7,
  roller: 0x4b5360,
  shelfDivider: 0x2f353c,
  shelfFrame: 0x59636e,
  spoke: 0x9aa7ad,
  tape: 0xe3c48a,
  truckCab: 0x2f6fb3,
  truckRib: 0x8b97a3,
  truckTrailer: 0xdde3e8,
  wood: 0xb08556,
} as const;

export type StatusTone =
  | "normal"
  | "active"
  | "warning"
  | "critical"
  | "closed"
  | "neutral";

export const TONES: Record<StatusTone, number> = {
  normal: 0x2f9e6b,
  active: 0x2f80d1,
  warning: 0xe0a030,
  critical: 0xd64545,
  closed: 0x6b7280,
  neutral: 0x64748b,
};

export type FloorMaterial =
  | "concrete"
  | "metal"
  | "asphalt"
  | "tile"
  | "wood"
  | "carpet";

export interface AreaPalette {
  floor: number;
  wall: number;
  accent: number;
  material: FloorMaterial; // textura del suelo (se tiñe con `floor`)
}

// Un estilo por tipo semántico (nunca por id ni por nombre). Record exhaustivo: si se agrega
// un AreaType, TypeScript obliga a darle paleta.
export const AREA_PALETTES: Record<AreaType, AreaPalette> = {
  office: {
    floor: 0xdfe7f1,
    wall: 0x8fa3bf,
    accent: 0x4f7cac,
    material: "carpet",
  },
  production_floor: {
    floor: 0xcfcac1,
    wall: 0x7a746a,
    accent: 0xe0a030,
    material: "metal",
  },
  warehouse: {
    floor: 0xd9c7a3,
    wall: 0x8a7550,
    accent: 0xb5651d,
    material: "concrete",
  },
  loading_dock: {
    floor: 0x9aa3ad,
    wall: 0x5f6b78,
    accent: 0xf2994a,
    material: "asphalt",
  },
  corridor: {
    floor: 0xcfd8dc,
    wall: 0x78909c,
    accent: 0x607d8b,
    material: "tile",
  },
  reception: {
    floor: 0xefe3d3,
    wall: 0xa58b6f,
    accent: 0xc77d5b,
    material: "wood",
  },
  laboratory: {
    floor: 0xe3f3ef,
    wall: 0x7fb3a8,
    accent: 0x2a9d8f,
    material: "tile",
  },
  custom: {
    floor: 0xd5dae3,
    wall: 0x8791a5,
    accent: 0x6c7a99,
    material: "concrete",
  },
};

// Colores de superposiciones ambientales
export const ENV = {
  hazardYellow: 0xf2c94c,
  hazardDark: 0x2b2b2b,
  crack: 0x3b3b3b,
  flood: 0x3b82c4,
} as const;

// Identidad por hash cuando el dato no trae color propio
export const ROLE_PALETTE: readonly number[] = [
  0x8e44ad, 0xe67e22, 0x2980b9, 0x16a085, 0xc0392b, 0xd35400, 0x27ae60,
  0x34495e,
];
export const ENTITY_PALETTE: readonly number[] = [
  0x6c7a99, 0x8d6e63, 0x5c8a8a, 0x9575cd, 0xa1887f, 0x4f8a6e,
];

/** Mezcla `a` hacia `b` (t = 0 → a, t = 1 → b). */
export function mix(a: number, b: number, t: number): number {
  const channel = (shift: number) => {
    const x = (a >> shift) & 0xff;
    const y = (b >> shift) & 0xff;
    return Math.round(x + (y - x) * t) & 0xff;
  };
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}
