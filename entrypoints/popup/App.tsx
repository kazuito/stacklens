import { InspectError } from "./components/InspectError";
import { MoreMenu } from "./components/MoreMenu";
import { ReportView } from "./components/ReportView";
import { LibrariesSkeleton, StageSkeleton } from "./components/Skeleton";
import { Stage } from "./components/Stage";
import { useInspection } from "./lib/useInspection";

export function App() {
  const { result, inspect } = useInspection();

  if (result?.status === "ok") return <ReportView report={result.report} onRescan={inspect} />;

  if (result) {
    return (
      <main className="relative isolate flex min-h-72 flex-col">
        <Stage onRescan={inspect} menu={<MoreMenu />} className="flex-1 border-b-0">
          <InspectError message={result.message} restricted={result.restricted} />
        </Stage>
      </main>
    );
  }

  return (
    <main className="pb-4">
      <Stage onRescan={inspect} busy menu={<MoreMenu />}>
        <StageSkeleton />
      </Stage>
      <LibrariesSkeleton />
    </main>
  );
}
