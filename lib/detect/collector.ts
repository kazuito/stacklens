import type {
  Confidence,
  Evidence,
  Finding,
  FrameworkFinding,
  FrameworkRole,
  LibraryCategory,
  LibraryFinding,
  ServerFinding,
  ServerTier,
} from "../types";

interface Signal {
  version?: string | null;
  modes?: (string | false | null | undefined)[];
  confidence?: Confidence;
  evidence?: Evidence[];
}

function sameEvidence(a: Evidence, b: Evidence): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function merge<T extends Finding>(finding: T, signal: Signal): T {
  for (const mode of signal.modes ?? []) {
    if (mode && !finding.modes.includes(mode)) finding.modes.push(mode);
  }
  for (const item of signal.evidence ?? []) {
    if (!finding.evidence.some((known) => sameEvidence(known, item))) finding.evidence.push(item);
  }
  if (signal.version && !finding.version) finding.version = signal.version;
  if (signal.confidence === "certain" || signal.confidence === undefined)
    finding.confidence = "certain";
  return finding;
}

export class Collector {
  readonly frameworks = new Map<string, FrameworkFinding>();
  readonly libraries = new Map<string, LibraryFinding>();
  readonly servers = new Map<string, ServerFinding>();

  framework(id: string, name: string, role: FrameworkRole, signal: Signal = {}): FrameworkFinding {
    let finding = this.frameworks.get(id);
    if (!finding) {
      finding = { id, name, role, modes: [], confidence: "likely", evidence: [] };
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
      finding = { id, name, category, modes: [], confidence: "likely", evidence: [] };
      this.libraries.set(id, finding);
    }
    return merge(finding, signal);
  }

  server(id: string, name: string, tier: ServerTier, signal: Signal = {}): ServerFinding {
    let finding = this.servers.get(id);
    if (!finding) {
      finding = { id, name, tier, modes: [], confidence: "likely", evidence: [] };
      this.servers.set(id, finding);
    }
    return merge(finding, signal);
  }

  has(id: string): boolean {
    return this.frameworks.has(id) || this.libraries.has(id) || this.servers.has(id);
  }
}
