"use client";

import { create } from "zustand";

export type Phase =
  | "boot"
  | "sky"
  | "transmission"
  | "choice"
  | "meteor"
  | "toMoon"
  | "moon";

export type ControlMode = "tap" | "tilt" | "keys";

type NavTarget = { x: number; z: number; stationId?: string } | null;

interface MissionState {
  phase: Phase;
  setPhase: (p: Phase) => void;
  /** Call once after mount to check sessionStorage for a return flag. */
  hydratePhase: () => void;
  visitedStations: Set<string>;
  markVisited: (id: string) => void;
  activeStation: string | null;
  setActiveStation: (id: string | null) => void;
  navTarget: NavTarget;
  navigateTo: (t: NavTarget) => void;
  controlMode: ControlMode;
  setControlMode: (m: ControlMode) => void;
  /** tilt permission granted at least once — tap-nav hands control back after arriving */
  hasTilt: boolean;
  setHasTilt: () => void;
  finaleReached: boolean;
  setFinaleReached: () => void;
  audioOn: boolean;
  toggleAudio: () => void;
}

export const useMission = create<MissionState>((set) => ({
  phase: "boot" as Phase,
  setPhase: (phase) => set({ phase }),
  hydratePhase: () => {
    try {
      if (typeof window !== "undefined" && sessionStorage.getItem("mj:return")) {
        sessionStorage.removeItem("mj:return");
        set({ phase: "choice" });
      }
    } catch {
      /* private mode */
    }
  },
  visitedStations: new Set<string>(),
  markVisited: (id) =>
    set((s) => {
      if (s.visitedStations.has(id)) return s;
      return { visitedStations: new Set(s.visitedStations).add(id) };
    }),
  activeStation: null,
  setActiveStation: (activeStation) => set({ activeStation }),
  navTarget: null,
  navigateTo: (navTarget) =>
    set((s) => ({
      navTarget,
      // tap takes over while driving; on arrival, tilt users get steering back
      controlMode: navTarget ? "tap" : s.hasTilt ? "tilt" : s.controlMode,
    })),
  controlMode: "tap",
  setControlMode: (controlMode) => set({ controlMode }),
  hasTilt: false,
  setHasTilt: () => set({ hasTilt: true }),
  finaleReached: false,
  setFinaleReached: () => set({ finaleReached: true }),
  audioOn: false,
  toggleAudio: () => set((s) => ({ audioOn: !s.audioOn })),
}));
