import type { AreaType } from "../../domain/world/area";

// Dotación mínima para que un ambiente se vea completo, por tipo de área (tipo de entidad → cantidad).
// Es guía semántica para la IA (la IA decide qué existe) y la medida que el layout debe poder alojar
// sin superposiciones ni reducción de escala (ver tests).
export const AREA_KIT: Record<AreaType, Readonly<Record<string, number>>> = {
  production_floor: { machine: 4, conveyor: 2, box: 3, table: 1 },
  warehouse: { shelf: 6, box: 6 },
  loading_dock: { truck: 2, box: 4, conveyor: 1 },
  office: { desk: 4 },
  reception: { desk: 2 },
  laboratory: { table: 3, machine: 2, box: 1 },
  corridor: {},
  custom: {},
};

/** Texto para el prompt: qué debe contener cada tipo de área para estar completa. */
export function kitPromptText(): string {
  return Object.entries(AREA_KIT)
    .filter(([, kit]) => Object.keys(kit).length > 0)
    .map(
      ([area, kit]) =>
        `${area}: ${Object.entries(kit)
          .map(([type, n]) => `${n} ${type}`)
          .join(", ")}`,
    )
    .join("; ");
}
