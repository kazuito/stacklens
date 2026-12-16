import type { Report } from "../types";
import { Collector } from "./collector";
import type { DetectContext } from "./definition";
import { definitions } from "./definitions";
import { runDefinitions } from "./engine";
import { metaContents, snapshotPage } from "./page";
import { readPreview } from "./preview";
import { readProtocol } from "./protocol";
import { walkReact } from "./react";
import { fetchInitialDocument } from "./rendering";
import { Stopwatch } from "./stopwatch";
import { readStyleSources } from "./styles";

function detectGenerator(collector: Collector) {
  const generator = metaContents("generator").find(
    (value) =>
      !/^(?:speculation-rules|(?:Powered by )?WPBakery|Site Kit by Google|Google Site Kit|Elementor|WooCommerce)\b/i.test(
        value,
      ),
  );
  if (!generator) return;
  // Every other generator tag on a WordPress page comes from a plugin or theme
  if (collector.has("wordpress")) return;
  const covered = [...collector.frameworks.values(), ...collector.libraries.values()].some(
    (finding) =>
      (generator.toLowerCase().startsWith(finding.name.toLowerCase()) &&
        !/^[a-z\d]/i.test(generator.slice(finding.name.length))) ||
      finding.evidence.some((item) => item.kind === "meta" && item.name === "generator"),
  );
  if (covered) return;
  const version = generator.match(/v?(\d+(\.\d+)+)/)?.[1];
  const name = generator.replace(/(?:\s+v?|-)(?:\d+(?:\.\d+)+.*|v\.TODO)$/, "");
  collector.library("generator", name, "other", {
    version,
    evidence: [
      { kind: "meta", name: "generator", content: generator, ...(version && { version }) },
    ],
  });
}

export async function detect(): Promise<Report> {
  const stopwatch = new Stopwatch();
  const pageLoading = document.readyState !== "complete";
  const [initial, styles] = await Promise.all([
    fetchInitialDocument(stopwatch),
    readStyleSources(stopwatch),
  ]);

  const snapshot = stopwatch.run("dom", snapshotPage);
  const collector = new Collector();
  const ctx: DetectContext = {
    snapshot,
    tree: stopwatch.run("react", () => walkReact(snapshot)),
    styles,
    headers: initial.headers,
    has: (id) => collector.has(id),
  };

  stopwatch.run("detectors", () => {
    runDefinitions(definitions, ctx, collector);
    detectGenerator(collector);
  });

  const preview = readPreview();
  const protocol = readProtocol();

  return {
    url: location.href,
    title: document.title,
    scannedAt: new Date().toISOString(),
    frameworks: [...collector.frameworks.values()],
    libraries: [...collector.libraries.values()],
    servers: [...collector.servers.values()],
    ...(protocol && { protocol }),
    rendering: initial.rendering,
    durationMs: Math.round(stopwatch.elapsed()),
    timings: stopwatch.timings,
    ...(pageLoading && { pageLoading }),
    ...(preview && { preview }),
  };
}
