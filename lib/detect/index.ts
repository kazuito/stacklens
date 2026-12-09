import type { Report } from "../types";
import { Collector } from "./collector";
import type { DetectContext } from "./definition";
import { definitions } from "./definitions";
import { runDefinitions } from "./engine";
import { meta, snapshotPage } from "./page";
import { walkReact } from "./react";
import { fetchInitialDocument } from "./rendering";
import { readStyleSources } from "./styles";

function detectGenerator(collector: Collector) {
  const generator = meta("generator");
  if (!generator) return;
  const detected = [...collector.frameworks.values()].map((finding) => finding.name.toLowerCase());
  if (detected.some((name) => generator.toLowerCase().startsWith(name))) return;
  const version = generator.match(/v?(\d+(\.\d+)+)/)?.[1];
  collector.library("generator", generator.replace(/\s+v?[\d.]+.*$/, ""), "other", {
    version,
    evidence: [
      { kind: "meta", name: "generator", content: generator, ...(version && { version }) },
    ],
  });
}

export async function detect(): Promise<Report> {
  const started = performance.now();
  const pageLoading = document.readyState !== "complete";
  const [initial, styles] = await Promise.all([fetchInitialDocument(), readStyleSources()]);

  const snapshot = snapshotPage();
  const collector = new Collector();
  const ctx: DetectContext = {
    snapshot,
    tree: walkReact(snapshot),
    styles,
    headers: initial.headers,
    has: (id) => collector.has(id),
  };

  runDefinitions(definitions, ctx, collector);
  detectGenerator(collector);

  return {
    url: location.href,
    title: document.title,
    scannedAt: new Date().toISOString(),
    frameworks: [...collector.frameworks.values()],
    libraries: [...collector.libraries.values()],
    rendering: initial.rendering,
    durationMs: Math.round(performance.now() - started),
    ...(pageLoading && { pageLoading }),
  };
}
