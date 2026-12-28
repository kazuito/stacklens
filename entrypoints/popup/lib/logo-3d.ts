import { useSyncExternalStore } from "react";

/** The name v0.1.3 saved the choice under; renaming it would reset the setting */
const STORAGE_KEY = "icon-3d";
const listeners = new Set<() => void>();

function storedLogo3d() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

let enabled = storedLogo3d();

export function applyLogo3d() {
  document.documentElement.toggleAttribute("data-logo-3d", enabled);
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function setLogo3d(next: boolean) {
  enabled = next;
  applyLogo3d();
  try {
    localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
  } catch {}
  for (const notify of listeners) notify();
}

export function useLogo3d() {
  return useSyncExternalStore(subscribe, () => enabled);
}
