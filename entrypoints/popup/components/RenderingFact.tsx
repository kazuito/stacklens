import type { Rendering } from "@/lib/types";
import { Section } from "./Section";

const VERDICT = {
  server: { label: "Server", detail: "SSR / SSG", dot: "bg-ok" },
  client: { label: "Client", detail: "CSR", dot: "bg-warn" },
} as const;

export function RenderingFact({ rendering }: { rendering: Rendering }) {
  if (rendering.verdict === "unknown") return null;
  const { label, detail, dot } = VERDICT[rendering.verdict];

  return (
    <Section label="Rendering">
      <dl className="rounded-lg border border-line">
        <div className="flex items-center justify-between gap-3 px-3 py-2">
          <dt className="text-fg-muted">Rendering</dt>
          <dd className="flex items-center gap-1.5 font-medium">
            <span className={`size-2 rounded-full ${dot}`} />
            {label}
            <span className="font-mono text-meta font-normal text-fg-faint">{detail}</span>
          </dd>
        </div>
      </dl>
    </Section>
  );
}
