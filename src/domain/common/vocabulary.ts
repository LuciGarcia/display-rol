import type { DynamicValue } from "./state";

// Vocabulario de estados que el sistema entiende. Es la única lista: la IA la recibe en el prompt,
// la propuesta se valida contra ella y el layout/renderer solo leen estas claves. Una clave fuera de
// la lista no tiene efecto visual, así que se rechaza en lugar de aceptarla en silencio.

export type StateTarget = "WORLD" | "AREA" | "ENTITY";

export const ORDER_VALUES = ["ordenado", "desordenado", "caotico"] as const;
export type Order = (typeof ORDER_VALUES)[number];

type Rule = (value: DynamicValue) => boolean;
const oneOf =
  (...allowed: string[]): Rule =>
  (v) =>
    typeof v === "string" && allowed.includes(v);
const text: Rule = (v) => typeof v === "string" && v.length > 0;
const texts: Rule = (v) => Array.isArray(v) && v.length > 0;
const orientation: Rule = (v) =>
  typeof v === "number"
    ? Number.isFinite(v)
    : oneOf("vertical", "horizontal")(v) ||
      (typeof v === "string" && /^-?\d+$/.test(v));

const STATE_VOCABULARY: Record<
  StateTarget,
  Record<string, { rule: Rule; hint: string }>
> = {
  WORLD: {
    currentState: { rule: text, hint: "texto" },
  },
  AREA: {
    currentState: { rule: text, hint: "texto en MAYÚSCULAS" },
    allowedStates: { rule: texts, hint: "lista de textos" },
    lighting: { rule: oneOf("on", "off"), hint: "on | off" },
    orden: { rule: oneOf(...ORDER_VALUES), hint: ORDER_VALUES.join(" | ") },
  },
  ENTITY: {
    condition: {
      rule: oneOf("normal", "damaged", "broken"),
      hint: "normal | damaged | broken",
    },
    orientation: {
      rule: orientation,
      hint: '0, 90, 180, 270 o "vertical" | "horizontal"',
    },
  },
};

/** null si el par clave/valor es válido; si no, el motivo en una frase. */
export function checkState(
  target: StateTarget,
  key: string,
  value: DynamicValue,
): string | null {
  const entry = STATE_VOCABULARY[target][key];
  if (!entry) {
    return `la clave "${key}" no existe para ${target} (permitidas: ${Object.keys(STATE_VOCABULARY[target]).join(", ")})`;
  }
  return entry.rule(value)
    ? null
    : `valor inválido para "${key}" en ${target}: se espera ${entry.hint}`;
}

/** Texto para el prompt, generado desde la misma tabla. */
export function vocabularyPromptText(): string {
  return (Object.keys(STATE_VOCABULARY) as StateTarget[])
    .map(
      (t) =>
        `${t}: ${Object.entries(STATE_VOCABULARY[t])
          .map(([k, { hint }]) => `"${k}" (${hint})`)
          .join(", ")}`,
    )
    .join("; ");
}
