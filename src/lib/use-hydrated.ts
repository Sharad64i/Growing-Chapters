"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * True only after React has hydrated on the client. Server-rendered markup gets
 * `false`, which keeps interactive controls disabled until their event handlers
 * are attached (and prevents a native form submission before hydration).
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
