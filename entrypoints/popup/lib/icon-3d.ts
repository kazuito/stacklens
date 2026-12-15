import { useSyncExternalStore } from "react";

const STORAGE_KEY = "icon-3d";
const listeners = new Set<() => void>();

function storedIcon3d() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

let enabled = storedIcon3d();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function setIcon3d(next: boolean) {
  enabled = next;
  try {
    localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
  } catch {}
  for (const notify of listeners) notify();
}

export function useIcon3d() {
  return useSyncExternalStore(subscribe, () => enabled);
}
