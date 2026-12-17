const EXACT = /^(\d+\.\d+)(?:\.\d+)*(?:-([^+\s]+)|([a-z][^+\s]*))?(?:[+\s].*)?$/i;

function shortPrerelease(tag: string): string {
  if (/^alpha(?![a-z])/i.test(tag)) return "α";
  if (/^beta(?![a-z])/i.test(tag)) return "β";
  return tag;
}

/** Cuts an exact version to major.minor and its prerelease; inferred ones (`4.x`, `19+`) stay whole */
export function minorVersion(version: string): string {
  const [, minor, dashed, attached] = EXACT.exec(version) ?? [];
  if (!minor) return version;
  const tag = dashed ?? attached;
  return tag ? `${minor}-${shortPrerelease(tag)}` : minor;
}

export function versionLabel(version: string): string {
  return /^\d/.test(version) ? `v${version}` : version;
}
