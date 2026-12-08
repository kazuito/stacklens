import type { Report } from "@/lib/types";
import { sortFrameworks, sortLibraries } from "../sort";
import { LibraryChip } from "./LibraryChip";
import { RenderingFact } from "./RenderingFact";
import { Section } from "./Section";
import { StackLayer } from "./StackLayer";

export function ReportView({ report }: { report: Report }) {
  const frameworks = sortFrameworks(report.frameworks);
  const libraries = sortLibraries(report.libraries);

  return (
    <>
      <Section title="Stack">
        {frameworks.length > 0 ? (
          <ol className="rounded-lg border border-line bg-bg">
            {frameworks.map((finding, index) => (
              <StackLayer key={finding.id} finding={finding} primary={index === 0} />
            ))}
          </ol>
        ) : (
          <p className="rounded-lg border border-dashed border-line-strong px-3 py-3.5 text-fg-muted">
            No framework found. The page is static HTML or uses a stack that isn't supported yet.
          </p>
        )}
      </Section>

      <RenderingFact rendering={report.rendering} />

      {libraries.length > 0 && (
        <Section title="Libraries" count={libraries.length}>
          <ul className="flex flex-wrap gap-1.5">
            {libraries.map((finding) => (
              <LibraryChip key={finding.id} finding={finding} />
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
