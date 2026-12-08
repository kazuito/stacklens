import { Header } from "./components/Header";
import { ReportView } from "./components/ReportView";
import { Skeleton } from "./components/Skeleton";
import { useInspection } from "./useInspection";

export function App() {
  const { result, inspect } = useInspection();

  return (
    <main className="px-4 pb-4">
      <Header
        report={result?.status === "ok" ? result.report : null}
        onRescan={inspect}
        busy={!result}
      />
      {!result && <Skeleton />}
      {result?.status === "error" && (
        <p className="mt-4 rounded-lg border border-[color-mix(in_srgb,var(--color-danger)_35%,var(--color-line))] px-3 py-2.5 text-danger">
          {result.message}
        </p>
      )}
      {result?.status === "ok" && <ReportView report={result.report} />}
    </main>
  );
}
