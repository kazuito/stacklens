import type { Finding, FrameworkRole, LibraryCategory, Report, ServerTier } from "@/lib/types";
import { evidenceText } from "./evidence";
import { renderingBadge, renderingTitle, signalText } from "./rendering";
import { sortFrameworks, sortLibraries } from "./sort";

const ROLE_LABEL: Record<FrameworkRole, string> = {
  meta: "meta-framework",
  router: "router",
  runtime: "runtime",
};

const CATEGORY_LABEL: Record<LibraryCategory, string> = {
  styling: "Styling",
  components: "Components",
  animation: "Animation",
  graphics: "Graphics",
  state: "State",
  build: "Build",
  analytics: "Analytics",
  other: "Other",
};

const TIER_LABEL: Record<ServerTier, string> = {
  cdn: "CDN",
  proxy: "proxy",
  platform: "hosting",
  server: "web server",
  app: "application",
};

function findingLines({ name, version, modes, confidence, evidence }: Finding, kind?: string) {
  const facts = [kind, ...modes, confidence === "likely" && "likely"].filter(Boolean);
  return [
    `- **${name}**${version ? ` ${version}` : ""}${facts.length ? ` (${facts.join(", ")})` : ""}`,
    ...evidence.map((item) => `  - ${evidenceText(item)}`),
  ];
}

export function reportToMarkdown(report: Report) {
  const { rendering } = report;
  const lines = [
    `# Frontend stack of ${new URL(report.url).host}`,
    "",
    `- URL: ${report.url}`,
    ...(report.title ? [`- Title: ${report.title}`] : []),
    `- Rendering: ${renderingTitle(rendering)}${
      rendering.verdict === "unknown" ? "" : ` (${renderingBadge(rendering)})`
    }`,
    ...rendering.signals.map((signal) => `  - ${signalText(signal)}`),
    ...(report.protocol ? [`- HTTP version: ${report.protocol}`] : []),
    `- Scanned: ${report.scannedAt} by StackLens`,
    "",
    "## Frameworks",
    "",
  ];

  const frameworks = sortFrameworks(report.frameworks);
  if (frameworks.length === 0) lines.push("None detected");
  for (const finding of frameworks) lines.push(...findingLines(finding, ROLE_LABEL[finding.role]));

  const libraries = sortLibraries(report.libraries);
  if (libraries.length > 0) lines.push("", "## Libraries");
  let category: LibraryCategory | undefined;
  for (const finding of libraries) {
    if (finding.category !== category) {
      category = finding.category;
      lines.push("", `### ${CATEGORY_LABEL[category]}`, "");
    }
    lines.push(...findingLines(finding));
  }

  if (report.servers.length > 0) lines.push("", "## Served by", "");
  for (const finding of report.servers)
    lines.push(...findingLines(finding, TIER_LABEL[finding.tier]));

  lines.push(
    "",
    "Versions shown as ranges (e.g. `19+`, `5.x`) are inferred. Items marked likely come from heuristics.",
  );
  return `${lines.join("\n")}\n`;
}
