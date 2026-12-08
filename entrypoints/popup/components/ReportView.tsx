import type { Report } from "@/lib/types";
import { sortFrameworks, sortLibraries } from "../sort";
import { LayerPlate } from "./LayerPlate";
import { LibraryChip } from "./LibraryChip";
import { MoreMenu } from "./MoreMenu";
import { Stage } from "./Stage";
import { NoFramework, TopLayer } from "./TopLayer";

interface ReportViewProps {
  report: Report;
  onRescan: () => void;
}

export function ReportView({ report, onRescan }: ReportViewProps) {
  const [top, ...rest] = sortFrameworks(report.frameworks);
  const libraries = sortLibraries(report.libraries);

  return (
    <main className="pb-4">
      <Stage
        host={new URL(report.url).host}
        rendering={report.rendering}
        onRescan={onRescan}
        menu={<MoreMenu report={report} />}
      >
        {top ? <TopLayer finding={top} /> : <NoFramework />}
      </Stage>
      {rest.length > 0 && (
        <ol>
          {rest.map((finding, index) => (
            <LayerPlate key={finding.id} finding={finding} depth={index} />
          ))}
        </ol>
      )}

      {libraries.length > 0 && (
        <section className="mt-5 px-4" aria-labelledby="libraries-title">
          <h2
            id="libraries-title"
            className="mb-2 flex items-center gap-1.5 text-label font-medium text-fg-muted"
          >
            Libraries
            <span className="font-mono text-meta font-normal text-fg-faint">
              {libraries.length}
            </span>
          </h2>
          <ul className="flex flex-wrap gap-1.5">
            {libraries.map((finding) => (
              <LibraryChip key={finding.id} finding={finding} />
            ))}
          </ul>
        </section>
      )}

      <p className="mt-4 px-4 text-right font-mono text-meta text-fg-faint" title="Scan time">
        {report.durationMs}ms
      </p>
    </main>
  );
}
