import type { FrameworkFinding, LibraryCategory, LibraryFinding } from "@/lib/types";

const ROLE_ORDER = { meta: 0, router: 1, runtime: 2 } as const;

const CATEGORY_ORDER: Record<LibraryCategory, number> = {
  styling: 0,
  components: 1,
  animation: 2,
  graphics: 3,
  state: 4,
  build: 5,
  analytics: 6,
  other: 7,
};

export function sortFrameworks(frameworks: FrameworkFinding[]) {
  return frameworks.toSorted((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]);
}

export function sortLibraries(libraries: LibraryFinding[]) {
  return libraries.toSorted((a, b) => CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category]);
}
