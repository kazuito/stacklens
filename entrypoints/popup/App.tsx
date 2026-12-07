import { useCallback, useEffect, useState } from "react";
import { brandColor } from "@/lib/brands";
import { type InspectResult, inspectActiveTab } from "@/lib/inspect";
import type {
  FrameworkFinding,
  LibraryCategory,
  LibraryFinding,
  Rendering,
  Report,
} from "@/lib/types";

const ROLE_ORDER = { meta: 0, router: 1, runtime: 2 } as const;
const ROLE_LABEL = {
  meta: "Framework",
  router: "Router",
  runtime: "UI runtime",
} as const;

const CATEGORIES: { id: LibraryCategory; label: string }[] = [
  { id: "styling", label: "Styling" },
  { id: "components", label: "UI components" },
  { id: "animation", label: "Animation & graphics" },
  { id: "state", label: "State & data" },
  { id: "build", label: "Build" },
  { id: "other", label: "Other" },
];

const RENDERING_LABEL: Record<Rendering["verdict"], string | null> = {
  server: "Rendered on the server (SSR / SSG)",
  client: "Rendered in the browser (CSR)",
  unknown: null,
};

function Layer({ finding, primary }: { finding: FrameworkFinding; primary: boolean }) {
  return (
    <li
      className={primary ? "layer layer-primary" : "layer"}
      style={{ "--brand": brandColor(finding.id) } as React.CSSProperties}
    >
      <div className="layer-role">{ROLE_LABEL[finding.role]}</div>
      <div className="layer-head">
        <span className="layer-name">{finding.name}</span>
        {finding.version && <span className="layer-version">{finding.version}</span>}
        {finding.confidence === "likely" && <span className="tag">Likely</span>}
      </div>
      {finding.modes.length > 0 && (
        <div className="modes">
          {finding.modes.map((mode) => (
            <span key={mode} className="mode">
              {mode}
            </span>
          ))}
        </div>
      )}
    </li>
  );
}

function Library({ finding }: { finding: LibraryFinding }) {
  return (
    <li className="library">
      <div className="library-head">
        <span className="library-name">{finding.name}</span>
        {finding.version && <span className="library-version">{finding.version}</span>}
        {finding.modes.map((mode) => (
          <span key={mode} className="mode mode-small">
            {mode}
          </span>
        ))}
        {finding.confidence === "likely" && <span className="tag">Likely</span>}
      </div>
    </li>
  );
}

function ReportView({ report }: { report: Report }) {
  const frameworks = [...report.frameworks].sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]);
  const rendering = RENDERING_LABEL[report.rendering.verdict];

  return (
    <>
      <section aria-label="Frameworks">
        {frameworks.length > 0 ? (
          <ol className="stack">
            {frameworks.map((finding, index) => (
              <Layer key={finding.id} finding={finding} primary={index === 0} />
            ))}
          </ol>
        ) : (
          <p className="empty">
            No framework found. The page is static HTML or uses a stack that isn't supported yet.
          </p>
        )}
        {rendering && (
          <div className="rendering">
            <span className={`dot dot-${report.rendering.verdict}`} />
            <span>{rendering}</span>
          </div>
        )}
      </section>

      {CATEGORIES.map(({ id, label }) => {
        const items = report.libraries.filter((library) => library.category === id);
        if (items.length === 0) return null;
        return (
          <section key={id} className="group" aria-label={label}>
            <h2>{label}</h2>
            <ul>
              {items.map((finding) => (
                <Library key={finding.id} finding={finding} />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

export function App() {
  const [result, setResult] = useState<InspectResult | null>(null);

  const inspect = useCallback(async () => {
    setResult(null);
    setResult(await inspectActiveTab());
  }, []);

  useEffect(() => {
    inspect();
  }, [inspect]);

  const host = result?.status === "ok" ? new URL(result.report.url).host : null;

  return (
    <main>
      <header className="bar">
        <span className="host" title={result?.status === "ok" ? result.report.url : undefined}>
          {host ?? "Stack Lens"}
        </span>
        {result?.status === "ok" && <span className="took">{result.report.durationMs}ms</span>}
        <button type="button" className="rescan" onClick={inspect} disabled={!result}>
          Rescan
        </button>
      </header>

      {!result && <p className="loading">Inspecting page…</p>}
      {result?.status === "error" && <p className="error">{result.message}</p>}
      {result?.status === "ok" && <ReportView report={result.report} />}
    </main>
  );
}
