import { Application, Container } from "pixi.js";
import { World } from "../../domain/world/world";
import type { Entity } from "../../domain/world/entity";
import type { RoleInstance } from "../../domain/roles/role";
import type {
  AreaLayout,
  LayoutResult,
  OverflowLayout,
  SlotLayout,
} from "../../engine/layout/types";
import { PixiAreaRenderer } from "./PixiAreaRenderer";
import { PixiEntityRenderer } from "./PixiEntityRenderer";
import { PixiRoleRenderer } from "./PixiRoleRenderer";
import { PixiOverflowRenderer } from "./PixiOverflowRenderer";
import { Transitions } from "./transitions";
import { PixiCamera } from "./PixiCamera";
import {
  EMPTY_RESOLVED_ASSETS,
  type ResolvedWorldAssets,
} from "../../assets/types";
import { PixiBoardRenderer } from "./PixiBoardRenderer";
import { PixiBuildingRenderer } from "./PixiBuildingRenderer";
import { BOARD } from "../visual/theme";

function destroyChildren(layer: Container): void {
  layer.removeChildren().forEach((child) => child.destroy({ children: true }));
}

function need<T>(map: Map<string, T>, id: string, label: string): T {
  const value = map.get(id);
  if (!value) {
    throw new Error(
      `PixiWorldRenderer: el layout no contiene ${label} "${id}"`,
    );
  }
  return value;
}

export class PixiWorldRenderer {
  private app: Application | null = null;
  private worldContainer = new Container();
  // Capa estática (tablero, suelo, áreas, muros): solo se redibuja si cambia su contenido.
  private staticLayer = new Container();
  private staticKey = "";
  // Capa de entidades y roles: se reconcilia por id, solo se reconstruye lo que cambió.
  private actorLayer = new Container();
  private actors = new Map<string, { key: string; view: Container }>();
  private transitions = new Transitions(null);
  private camera: PixiCamera | null = null;
  private selectedAreaId: string | null = null;
  private onAreaSelectedCallback?: (areaId: string) => void;

  constructor() {
    this.worldContainer.addChild(this.staticLayer, this.actorLayer);
  }

  public async init(containerElement: HTMLElement): Promise<void> {
    this.app = new Application();
    await this.app.init({
      resizeTo: containerElement,
      backgroundColor: BOARD.background,
      antialias: true,
    });

    containerElement.appendChild(this.app.canvas);
    this.app.stage.addChild(this.worldContainer);
    this.transitions = new Transitions(this.app.ticker);
    this.camera = new PixiCamera(this.worldContainer);
  }

  public getCamera(): PixiCamera | null {
    return this.camera;
  }

  public setSelectedArea(areaId: string | null): void {
    this.selectedAreaId = areaId;
  }

  public setOnAreaSelectedListener(callback?: (areaId: string) => void): void {
    this.onAreaSelectedCallback = callback;
    this.staticKey = ""; // las áreas capturan el callback al dibujarse
  }

  public render(
    world: World,
    layout: LayoutResult,
    assets: ResolvedWorldAssets = EMPTY_RESOLVED_ASSETS,
  ): void {
    const areaBy = new Map(layout.areas.map((l) => [l.id, l]));
    const entityBy = new Map(layout.entities.map((l) => [l.id, l]));
    const roleBy = new Map(layout.roles.map((l) => [l.id, l]));

    const areas = world.areas.map((area) => ({
      area,
      bounds: need(areaBy, area.id, "el área"),
    }));
    // Las entidades agrupadas en un "+N" no tienen casillero y no se dibujan
    const entities = world.entities.flatMap((entity) => {
      const slot = entityBy.get(entity.id);
      return slot ? [{ entity, slot }] : [];
    });
    const roles = world.roleInstances.map((role) => ({
      role,
      slot: need(roleBy, role.id, "el rol"),
    }));

    this.renderStatic(areas, layout);
    this.renderActors(entities, roles, layout.overflows ?? [], assets);
  }

  private renderStatic(
    areas: { area: World["areas"][number]; bounds: AreaLayout }[],
    layout: LayoutResult,
  ): void {
    const circulation = layout.circulation ?? [];
    const key = JSON.stringify([
      areas,
      circulation,
      layout.walls,
      layout.openings,
      this.selectedAreaId,
    ]);
    if (key === this.staticKey) return;
    this.staticKey = key;
    destroyChildren(this.staticLayer);

    this.staticLayer.addChild(
      PixiBoardRenderer.renderBoard([...layout.areas, ...circulation]),
    );
    this.staticLayer.addChild(
      PixiBuildingRenderer.renderFloor(layout.areas, circulation),
    );
    for (const { area, bounds } of areas) {
      this.staticLayer.addChild(
        PixiAreaRenderer.renderArea(
          area,
          bounds,
          this.selectedAreaId === area.id,
          this.onAreaSelectedCallback,
        ),
      );
    }
    this.staticLayer.addChild(
      PixiBuildingRenderer.renderWalls(
        layout.walls ?? [],
        layout.openings ?? [],
        layout.areas,
      ),
    );
  }

  private renderActors(
    entities: { entity: Entity; slot: SlotLayout }[],
    roles: { role: RoleInstance; slot: SlotLayout }[],
    overflows: OverflowLayout[],
    assets: ResolvedWorldAssets,
  ): void {
    const next = new Map<string, { key: string; view: Container }>();
    const views: Container[] = [];
    // La primera pasada dibuja todo de golpe; las siguientes animan lo que cambió
    const animate = this.actors.size > 0;
    // Reutiliza la vista si su contenido no cambió; si cambió, la reconstruye
    const sync = (id: string, key: string, build: () => Container) => {
      const prev = this.actors.get(id);
      const entry = prev?.key === key ? prev : { key, view: build() };
      if (prev && prev !== entry) {
        if (animate) {
          this.transitions.glide(entry.view, prev.view);
        }
        prev.view.destroy({ children: true });
      } else if (!prev && animate) {
        this.transitions.fadeIn(entry.view);
      }
      next.set(id, entry);
      views.push(entry.view);
    };
    for (const { entity, slot } of entities) {
      const asset = assets.entities.get(entity.id) ?? null;
      sync(`entity:${entity.id}`, JSON.stringify([entity, slot, asset]), () =>
        PixiEntityRenderer.renderEntity(entity, slot, asset),
      );
    }
    for (const { role, slot } of roles) {
      const asset = assets.roles.get(role.id) ?? null;
      sync(`role:${role.id}`, JSON.stringify([role, slot, asset]), () =>
        PixiRoleRenderer.renderRole(role, slot, asset),
      );
    }
    for (const overflow of overflows) {
      sync(`overflow:${overflow.areaId}`, JSON.stringify(overflow), () =>
        PixiOverflowRenderer.renderOverflow(overflow),
      );
    }
    for (const [id, old] of this.actors) {
      if (next.has(id)) continue;
      // Lo que desaparece se desvanece y recién entonces se destruye
      if (animate) {
        this.transitions.fadeOut(old.view, () =>
          old.view.destroy({ children: true }),
        );
      } else {
        old.view.destroy({ children: true });
      }
    }
    this.actors = next;
    // Volver a agregar en el orden del World mantiene estable quién tapa a quién
    this.actorLayer.addChild(...views);
  }

  public destroy(): void {
    this.transitions.dispose();
    if (this.app) {
      this.app.destroy(true, { children: true, texture: true });
      this.app = null;
    }
  }
}
