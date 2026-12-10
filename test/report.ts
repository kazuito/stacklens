import type { FrameworkFinding, LibraryFinding, Report, ServerFinding } from "@/lib/types";

export function framework(finding: Partial<FrameworkFinding> & Pick<FrameworkFinding, "id">) {
  return {
    name: finding.id,
    role: "runtime",
    modes: [],
    confidence: "certain",
    evidence: [],
    ...finding,
  } satisfies FrameworkFinding;
}

export function library(finding: Partial<LibraryFinding> & Pick<LibraryFinding, "id">) {
  return {
    name: finding.id,
    category: "other",
    modes: [],
    confidence: "certain",
    evidence: [],
    ...finding,
  } satisfies LibraryFinding;
}

export function server(finding: Partial<ServerFinding> & Pick<ServerFinding, "id">) {
  return {
    name: finding.id,
    tier: "platform",
    modes: [],
    confidence: "certain",
    evidence: [],
    ...finding,
  } satisfies ServerFinding;
}

export function report(overrides: Partial<Report> = {}): Report {
  return {
    url: "https://example.com/docs",
    title: "Example Docs",
    scannedAt: "2026-01-01T00:00:00.000Z",
    frameworks: [],
    libraries: [],
    servers: [],
    rendering: {
      verdict: "server",
      signals: [{ type: "content", matched: 1150, visible: 1200 }],
    },
    durationMs: 42,
    timings: [],
    ...overrides,
  };
}
