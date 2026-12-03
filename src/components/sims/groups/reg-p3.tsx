// Simulations added by group p3: activity id → lazily loaded component.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { SimProps } from "../shell";

export const pick = <M,>(load: () => Promise<M>, key: keyof M) => lazy(async () => ({ default: (await load())[key] as ComponentType<SimProps> }));

export const SIMS_P3: Record<string, LazyExoticComponent<ComponentType<SimProps>>> = {};
