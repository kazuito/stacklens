import { MoreMenu } from "./components/MoreMenu";
import { ReportView } from "./components/ReportView";
import { LibrariesSkeleton, StageSkeleton } from "./components/Skeleton";
import { Stage } from "./components/Stage";
import { useInspection } from "./useInspection";

export function App() {
  const { result, inspect } = useInspection();

  if (result?.status === "ok") return <ReportView report={result.report} onRescan={inspect} />;

  return (
    <main className="pb-4">
      <Stage onRescan={inspect} busy={!result} menu={<MoreMenu />}>
        {!result && <StageSkeleton />}
      </Stage>
      {result ? (
        <p className="mx-4 mt-4 rounded-lg border border-[color-mix(in_srgb,var(--color-danger)_35%,var(--color-line))] px-3 py-2.5 text-danger">
          {result.message}
        </p>
      ) : (
        <LibrariesSkeleton />
      )}
    </main>
  );
}
