export function splitMode(mode: string): { label: string; detail: string | null } {
  const [, label, detail] = /^(.+?) \((.+)\)$/.exec(mode) ?? [];
  return label && detail ? { label, detail } : { label: mode, detail: null };
}
