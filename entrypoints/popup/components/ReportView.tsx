import type { Report } from "@/lib/types";
import { sortFrameworks, sortLibraries } from "../lib/sort";
import { EvidenceCard } from "./FindingLink";
import { LayerPlate } from "./LayerPlate";
import { Analytics, Libraries } from "./LibrarySection";
import { MoreMenu } from "./MoreMenu";
import { ScanTime } from "./ScanTime";
import { ServerRoute } from "./ServerRoute";
import { SharePreview } from "./SharePreview";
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
  const stageOnly = !rest.length && !sorted.length;

  return (
    <main className="flex min-h-72 flex-col">
      <Stage
        host={new URL(report.url).host}
        rendering={report.rendering}
        onRescan={onRescan}
        menu={<MoreMenu report={report} />}
      >
        {top ? <TopLayer finding={top} /> : <NoFramework />}
      </Stage>
      {rest.length > 0 && (
        <ol className="relative isolate before:absolute before:inset-y-0 before:left-0 before:w-1/2 before:-scale-x-100 after:absolute after:inset-y-0 after:right-0 after:w-1/2 before:-z-1 after:-z-1 before:bg-[repeating-linear-gradient(-45deg,var(--color-hatch)_0_1px,transparent_1px_5px)] after:bg-[repeating-linear-gradient(-45deg,var(--color-hatch)_0_1px,transparent_1px_5px)] before:mask-[linear-gradient(to_bottom,black,transparent)] after:mask-[linear-gradient(to_bottom,black,transparent)]">
          {rest.map((finding, index) => (
            <LayerPlate key={finding.id} finding={finding} depth={index} />
          ))}
        </ol>
      )}

      {libraries.length > 0 && <Libraries findings={libraries} />}
      {analytics.length > 0 && <Analytics findings={analytics} />}

      {report.preview && (
        <SharePreview
          key={report.preview.image}
          preview={report.preview}
          className={stageOnly ? "mt-0 border-t-0" : undefined}
        />
      )}
      {report.servers.length > 0 ? (
        <ServerRoute
          servers={report.servers}
          scanTime={<ScanTime report={report} />}
          className={stageOnly ? "border-t-0" : "mt-5"}
        />
      ) : (
        <div className="mt-auto flex justify-end p-4">
          <ScanTime report={report} />
        </div>
      )}
      <EvidenceCard />
    </main>
  );
}
