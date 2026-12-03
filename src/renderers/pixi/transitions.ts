import type { Container } from "pixi.js";

const FADE_MS = 250;
const GLIDE_MS = 300;

// Lo mínimo que se necesita del ticker de Pixi (permite probar con un reloj falso)
export interface Clock {
  add(fn: (ticker: { deltaMS: number }) => void): unknown;
  remove(fn: (ticker: { deltaMS: number }) => void): unknown;
}

type View = Pick<Container, "alpha" | "x" | "y" | "destroyed">;

// Transiciones cortas del reconciliador: aparecer, desplazarse y desaparecer. Sin reloj
// (render sin ventana) el cambio es inmediato.
export class Transitions {
  private running = new Set<(t: { deltaMS: number }) => void>();
  constructor(private readonly clock: Clock | null) {}

  private run(ms: number, step: (progress: number) => void, done?: () => void) {
    if (!this.clock) {
      step(1);
      done?.();
      return;
    }
    let elapsed = 0;
    step(0);
    const tick = (t: { deltaMS: number }) => {
      elapsed += t.deltaMS;
      const progress = Math.min(1, elapsed / ms);
      step(progress);
      if (progress >= 1) {
        this.stop(tick);
        done?.();
      }
    };
    this.running.add(tick);
    this.clock.add(tick);
  }

  private stop(tick: (t: { deltaMS: number }) => void) {
    this.running.delete(tick);
    this.clock?.remove(tick);
  }

  fadeIn(view: View, ms = FADE_MS): void {
    this.run(ms, (p) => {
      if (!view.destroyed) view.alpha = p;
    });
  }

  fadeOut(view: View, onDone: () => void, ms = FADE_MS): void {
    this.run(
      ms,
      (p) => {
        if (!view.destroyed) view.alpha = 1 - p;
      },
      onDone,
    );
  }

  /** Lleva la vista desde `from` hasta donde está ahora. */
  glide(view: View, from: { x: number; y: number }, ms = GLIDE_MS): void {
    const to = { x: view.x, y: view.y };
    this.run(ms, (p) => {
      if (view.destroyed) return;
      const k = 1 - (1 - p) ** 3; // se frena al llegar
      view.x = from.x + (to.x - from.x) * k;
      view.y = from.y + (to.y - from.y) * k;
    });
  }

  /** Corta todo lo pendiente (al destruir el renderer). */
  dispose(): void {
    for (const tick of this.running) this.clock?.remove(tick);
    this.running.clear();
  }
}
