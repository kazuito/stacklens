import type { Report } from "@/lib/types";
import { cn } from "../lib/cn";
import { sortFrameworks, sortLibraries } from "../lib/sort";
import { EvidenceCard } from "./FindingLink";
import { LayerPlate } from "./LayerPlate";
import { LibrarySections } from "./LibrarySection";
import { MoreMenu } from "./MoreMenu";
import { ScanTime } from "./ScanTime";
import { ServerRoute } from "./ServerRoute";
import { SharePreview } from "./SharePreview";
import { Stage } from "./Stage";
import { StaleContent } from "./StaleContent";
import { NoFramework, TopLayer } from "./TopLayer";

interface ReportViewProps {
  report: Report;
  onRescan: () => void;
  rescanning: boolean;
}

export function ReportView({ report, onRescan, rescanning }: ReportViewProps) {
  const [top, ...rest] = sortFrameworks(report.frameworks);
  const sorted = sortLibraries(report.libraries);
  const libraries = sorted.filter((finding) => finding.category !== "analytics");
  const analytics = sorted.filter((finding) => finding.category === "analytics");
  const stageOnly = !rest.length && !sorted.length;
  const url = new URL(report.url);

  return (
    <main className="isolate flex min-h-72 flex-col">
      <Stage
        host={url.host}
        rendering={report.rendering}
        onRescan={onRescan}
        rescanning={rescanning}
        menu={<MoreMenu report={report} />}
        className={cn("z-1", stageOnly && "rounded-b-none")}
      >
        {top ? <TopLayer finding={top} /> : <NoFramework />}
      </Stage>
      <StaleContent stale={rescanning} className="flex mt-px flex-auto flex-col">
        {rest.length > 0 && (
          <ol className="isolate">
            {rest.map((finding, index) => (
              <LayerPlate key={finding.id} finding={finding} depth={index} />
            ))}
          </ol>
        )}

        {sorted.length > 0 && <LibrarySections libraries={libraries} analytics={analytics} />}

        {/^https?:$/.test(url.protocol) ? (
          <ServerRoute
            servers={report.servers}
            protocol={report.protocol}
            scanTime={<ScanTime report={report} />}
            className={stageOnly ? undefined : "mt-5"}
          />
        ) : (
          <div className="mt-auto flex justify-end p-4">
            <ScanTime report={report} />
          </div>
        )}
        {report.preview && (
          <SharePreview key={report.preview.image} preview={report.preview} report={report} />
        )}
      </StaleContent>
      <EvidenceCard />
    </main>
  );
}
