import type { Report } from "@/lib/types";
import { sortFrameworks, sortLibraries } from "../lib/sort";
import { EvidenceCard } from "./FindingLink";
import { LayerPlate } from "./LayerPlate";
import { Analytics, Libraries } from "./LibrarySection";
import { MoreMenu } from "./MoreMenu";
import { ScanTime } from "./ScanTime";
import { Stage } from "./Stage";
import { NoFramework, TopLayer } from "./TopLayer";

interface ReportViewProps {
  report: Report;
  onRescan: () => void;
}

export function ReportView({ report, onRescan }: ReportViewProps) {
  const [top, ...rest] = sortFrameworks(report.frameworks);
  const sorted = sortLibraries(report.libraries);
  const libraries = sorted.filter((finding) => finding.category !== "analytics");
  const analytics = sorted.filter((finding) => finding.category === "analytics");

  return (
    <main className="flex min-h-72 flex-col pb-4">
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

      {libraries.length > 0 && <Libraries findings={libraries} />}
      {analytics.length > 0 && <Analytics findings={analytics} />}

      <div className="mt-auto flex justify-end px-4 pt-4">
        <ScanTime report={report} />
      </div>
      <EvidenceCard />
    </main>
  );
}
