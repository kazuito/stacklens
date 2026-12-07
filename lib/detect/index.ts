import type { Report } from "../types";
import { Collector } from "./collector";
import { detectLibraries } from "./libraries";
import { detectOtherFrameworks } from "./other-frameworks";
import { snapshotPage } from "./page";
import { detectReact, walkReact } from "./react";
import { detectReactFrameworks } from "./react-frameworks";
import { fetchInitialDocument } from "./rendering";
import { readStyleSources } from "./styles";

export async function detect(): Promise<Report> {
  const started = performance.now();
  const [initial, styles] = await Promise.all([fetchInitialDocument(), readStyleSources()]);

  const snapshot = snapshotPage();
  const tree = walkReact(snapshot);
  const collector = new Collector();

  detectReact(collector, snapshot, tree);
  detectReactFrameworks(collector, tree, initial.headers);
  detectOtherFrameworks(collector, snapshot);
  detectLibraries(collector, snapshot, tree, styles);

  return {
    url: location.href,
    frameworks: [...collector.frameworks.values()],
    libraries: [...collector.libraries.values()],
    rendering: initial.rendering,
    durationMs: Math.round(performance.now() - started),
  };
}
