import type {
  Confidence,
  FrameworkFinding,
  FrameworkRole,
  LibraryCategory,
  LibraryFinding,
} from "../types";

interface Signal {
  version?: string | null;
  modes?: (string | false | null | undefined)[];
  confidence?: Confidence;
}

function merge<T extends FrameworkFinding | LibraryFinding>(finding: T, signal: Signal): T {
  for (const mode of signal.modes ?? []) {
    if (mode && !finding.modes.includes(mode)) finding.modes.push(mode);
  }
  if (signal.version && !finding.version) finding.version = signal.version;
  if (signal.confidence === "certain" || signal.confidence === undefined)
    finding.confidence = "certain";
  return finding;
}

export class Collector {
  readonly frameworks = new Map<string, FrameworkFinding>();
  readonly libraries = new Map<string, LibraryFinding>();

  framework(id: string, name: string, role: FrameworkRole, signal: Signal = {}): FrameworkFinding {
    let finding = this.frameworks.get(id);
    if (!finding) {
      finding = { id, name, role, modes: [], confidence: "likely" };
      this.frameworks.set(id, finding);
    }
    return merge(finding, signal);
  }

  library(
    id: string,
    name: string,
    category: LibraryCategory,
    signal: Signal = {},
  ): LibraryFinding {
    let finding = this.libraries.get(id);
    if (!finding) {
      finding = { id, name, category, modes: [], confidence: "likely" };
      this.libraries.set(id, finding);
    }
    return merge(finding, signal);
  }

  has(id: string): boolean {
    return this.frameworks.has(id) || this.libraries.has(id);
  }
}
