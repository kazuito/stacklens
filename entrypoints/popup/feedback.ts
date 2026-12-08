import type { Report } from "@/lib/types";
import { reportToMarkdown } from "./markdown";

const ISSUES_URL = "https://github.com/kazuito/stack-lens/issues/new";
const MAX_URL_LENGTH = 7000;

function issueUrl(title: string | undefined, sections: string[]) {
  const params = new URLSearchParams({ body: sections.join("\n") });
  if (title) params.set("title", title);
  return `${ISSUES_URL}?${params}`;
}

export function feedbackUrl(report?: Report) {
  const { version } = browser.runtime.getManifest();
  const sections = [
    "## What happened",
    "",
    "<!-- A wrong or missing detection, a UI problem, an idea... -->",
    "",
    "## What did you expect",
    "",
    "",
    "## Environment",
    "",
    `- Stack Lens ${version}`,
    `- ${navigator.userAgent}`,
  ];
  if (!report) return issueUrl(undefined, sections);

  const title = `Detection on ${new URL(report.url).host}: `;
  const full = issueUrl(title, [
    ...sections,
    "",
    "<details><summary>Scan result</summary>",
    "",
    reportToMarkdown(report),
    "</details>",
  ]);
  if (full.length <= MAX_URL_LENGTH) return full;
  return issueUrl(title, [
    ...sections,
    `- Page: ${report.url}`,
    "",
    "<!-- The scan result was too long to prefill. Paste it here with Copy as Markdown. -->",
  ]);
}
