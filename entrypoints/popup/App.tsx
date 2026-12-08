import { useCallback, useEffect, useState } from "react";
import { type InspectResult, inspectActiveTab } from "@/lib/inspect";
import { logoFor } from "@/lib/logos";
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
  runtime: "Runtime",
} as const;

const CATEGORY_ORDER: Record<LibraryCategory, number> = {
  styling: 0,
  components: 1,
  animation: 2,
  graphics: 3,
  state: 4,
  build: 5,
  other: 6,
};

const RENDERING_LABEL: Record<Rendering["verdict"], { label: string; detail: string } | null> = {
  server: { label: "Server", detail: "SSR / SSG" },
  client: { label: "Client", detail: "CSR" },
  unknown: null,
};

function Logo({ id, name, className }: { id: string; name: string; className: string }) {
  const logo = logoFor(id);
  if (!logo) {
    return (
      <span className={`${className} logo-fallback`} aria-hidden="true">
        {name.charAt(0)}
      </span>
    );
  }
  return (
    <picture className={logo.invertOnDark ? `${className} logo-invert` : className}>
      <source srcSet={logo.dark} media="(prefers-color-scheme: dark)" />
      <img src={logo.light} alt="" />
    </picture>
  );
}

function LikelyBadge() {
  return (
    <span className="badge badge-likely" title="Detected by heuristics">
      Likely
    </span>
  );
}

function Layer({ finding, primary }: { finding: FrameworkFinding; primary: boolean }) {
  return (
    <li className={primary ? "layer layer-primary" : "layer"}>
      <span className="tile">
        <Logo id={finding.id} name={finding.name} className="logo" />
      </span>
      <div className="layer-body">
        <div className="layer-head">
          <span className="layer-name">{finding.name}</span>
          {finding.version && <span className="version">{finding.version}</span>}
          {finding.confidence === "likely" && <LikelyBadge />}
        </div>
        {finding.modes.length > 0 && (
          <div className="badges">
            {finding.modes.map((mode) => (
              <span key={mode} className="badge">
                {mode}
              </span>
            ))}
          </div>
        )}
      </div>
      <span className="layer-role">{ROLE_LABEL[finding.role]}</span>
    </li>
  );
}

function LibraryTag({ finding }: { finding: LibraryFinding }) {
  const likely = finding.confidence === "likely";
  return (
    <li
      className={likely ? "chip chip-likely" : "chip"}
      title={likely ? `${finding.name} (likely)` : finding.name}
    >
      <Logo id={finding.id} name={finding.name} className="chip-logo" />
      <span className="chip-name">{finding.name}</span>
      {finding.version && <span className="version">{finding.version}</span>}
      {finding.modes.length > 0 && <span className="chip-modes">{finding.modes.join(", ")}</span>}
    </li>
  );
}

function ReportView({ report }: { report: Report }) {
  const frameworks = [...report.frameworks].sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]);
  const libraries = [...report.libraries].sort(
    (a, b) => CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category],
  );
  const rendering = RENDERING_LABEL[report.rendering.verdict];

  return (
    <>
      <section className="section" aria-labelledby="frameworks-title">
        <h2 id="frameworks-title" className="section-title">
          Stack
        </h2>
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
      </section>

      {rendering && (
        <section className="section" aria-label="Rendering">
          <dl className="facts">
            <div className="fact">
              <dt>Rendering</dt>
              <dd>
                <span className={`dot dot-${report.rendering.verdict}`} />
                {rendering.label}
                <span className="fact-detail">{rendering.detail}</span>
              </dd>
            </div>
          </dl>
        </section>
      )}

      {libraries.length > 0 && (
        <section className="section" aria-labelledby="libraries-title">
          <h2 id="libraries-title" className="section-title">
            Libraries <span className="count">{libraries.length}</span>
          </h2>
          <ul className="chips">
            {libraries.map((finding) => (
              <LibraryTag key={finding.id} finding={finding} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Skeleton() {
  return (
    <div className="skeleton" role="status" aria-busy="true" aria-label="Inspecting page">
      <div className="skeleton-card">
        {[0, 1, 2].map((row) => (
          <div key={row} className="skeleton-row">
            <span className="skeleton-block skeleton-tile" />
            <span className="skeleton-block skeleton-line" />
          </div>
        ))}
      </div>
      <div className="skeleton-chips">
        {[64, 88, 52, 76].map((width) => (
          <span key={width} className="skeleton-block skeleton-chip" style={{ width }} />
        ))}
      </div>
    </div>
  );
}

function RescanIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v2.75h-2.75"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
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
        <button
          type="button"
          className="icon-button"
          onClick={inspect}
          disabled={!result}
          aria-label="Rescan"
          title="Rescan"
        >
          <RescanIcon />
        </button>
      </header>

      {!result && <Skeleton />}
      {result?.status === "error" && <p className="error">{result.message}</p>}
      {result?.status === "ok" && <ReportView report={result.report} />}
    </main>
  );
}
