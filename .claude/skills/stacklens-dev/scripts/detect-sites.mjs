#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { BUILD, browserSession, build, fail, ROOT, sleep } from "./shared.mjs";

const USAGE = `Run the built detector.js on real pages and print what it finds.

node detect-sites.mjs [options] <url>...

--evidence         print the evidence under each finding
--probe            also save raw page facts (globals, scripts, attributes, ...) to check against
--baseline <dir>   print only what changed from an earlier --out directory
--out <dir>        where <site>.json reports go (default: .output/reports)
--wait <ms>        time to let each page settle after load (default: 3000)
--jobs <n>         pages inspected in parallel (default: 4)
--no-build         reuse the current .output/chrome-mv3`;

const { values: options, positionals: urls } = parseArgs({
  allowPositionals: true,
  allowNegative: true,
  options: {
    evidence: { type: "boolean", default: false },
    probe: { type: "boolean", default: false },
    baseline: { type: "string" },
    out: { type: "string", default: join(ROOT, ".output/reports") },
    wait: { type: "string", default: "3000" },
    jobs: { type: "string", default: "4" },
    build: { type: "boolean", default: true },
    help: { type: "boolean", short: "h", default: false },
  },
});
if (options.help || !urls.length) {
  console.log(USAGE);
  process.exit(options.help ? 0 : 1);
}

const out = resolve(options.out);
const baseline = options.baseline && resolve(options.baseline);
if (baseline === out) fail("--baseline and --out must be different directories");
if (baseline && !existsSync(baseline)) fail(`No such baseline: ${baseline}`);

if (options.build) build();
const detector = readFileSync(join(BUILD, "detector.js"), "utf8").replace(/;\s*$/, "");
mkdirSync(out, { recursive: true });

const queue = urls.map((url) => (/^https?:/.test(url) ? url : `https://${url}`));
const workers = Math.min(Math.max(Number(options.jobs) || 1, 1), queue.length);
await Promise.all(Array.from({ length: workers }, (_, index) => work(index)));

async function work(index) {
  const browser = browserSession(`stacklens-detect-${process.pid}-${index}`);
  for (let url = queue.shift(); url; url = queue.shift()) {
    try {
      console.log(await inspect(browser, url));
    } catch (error) {
      process.exitCode = 1;
      console.log(`\n${url}\n  FAILED: ${error.message}`);
    }
  }
  await browser.close();
}

async function inspect(browser, url) {
  await browser.run(["open", url]);
  await sleep(Number(options.wait));
  const report = await browser.evaluate(detector);
  if (!report) throw new Error("The detector returned nothing");

  const name = fileName(url);
  writeFileSync(join(out, `${name}.json`), `${JSON.stringify(report, null, 2)}\n`);
  if (options.probe) {
    const facts = await browser.evaluate(`(${probe})()`);
    writeFileSync(join(out, `${name}.probe.json`), `${JSON.stringify(facts, null, 1)}\n`);
  }

  const { verdict, timing } = report.rendering;
  const heading = `\n${report.url}  "${report.title}"  ${[verdict, timing].filter(Boolean).join("/")}  ${report.durationMs}ms`;
  return [heading, ...(baseline ? changes(name, report) : summary(report))].join("\n  ");
}

function findings(report) {
  return [...report.frameworks, ...report.libraries, ...servers(report)];
}

/** Baselines saved before servers were detected lack the field */
function servers(report) {
  return (report.servers ?? []).map((server) => ({
    ...server,
    name: `${server.tier}: ${server.name}`,
  }));
}

function describe({ name, version, modes, confidence }) {
  return `${name}${version ? ` ${version}` : ""}${modes.length ? ` [${modes.join(", ")}]` : ""}${confidence === "likely" ? " (likely)" : ""}`;
}

function summary(report) {
  if (!findings(report).length) return ["nothing found"];
  if (!options.evidence) {
    return [report.frameworks, report.libraries, servers(report)]
      .filter((group) => group.length)
      .map((group) => group.map(describe).join(", "));
  }
  return findings(report).flatMap((finding) => [
    describe(finding),
    ...finding.evidence.map((evidence) => `    ${JSON.stringify(evidence)}`),
  ]);
}

function changes(name, report) {
  const file = join(baseline, `${name}.json`);
  if (!existsSync(file)) return ["not in the baseline", ...summary(report)];
  const previous = JSON.parse(readFileSync(file, "utf8"));
  const lines = ({ rendering, ...rest }) => [
    ...findings(rest).map(describe),
    `rendering: ${rendering.verdict}${rendering.timing ? `/${rendering.timing}` : ""}`,
  ];
  const before = lines(previous);
  const after = lines(report);
  const diff = [
    ...before.filter((line) => !after.includes(line)).map((line) => `- ${line}`),
    ...after.filter((line) => !before.includes(line)).map((line) => `+ ${line}`),
  ];
  return diff.length ? diff : ["no change"];
}

function fileName(url) {
  const { host, pathname } = new URL(url);
  return `${host}${pathname}`.replace(/[^a-z0-9.]+/gi, "_").replace(/_$/, "");
}

/** Collected without any StackLens code, so it can contradict the detector */
async function probe() {
  const headers = await fetch(location.href, { credentials: "include", cache: "force-cache" })
    .then((response) => Object.fromEntries(response.headers))
    .catch(() => null);

  const frame = document.createElement("iframe");
  frame.style.display = "none";
  document.documentElement.append(frame);
  const native = new Set(Object.getOwnPropertyNames(frame.contentWindow));
  frame.remove();

  const scripts = new Set([...document.scripts].map((script) => script.src).filter(Boolean));
  for (const entry of performance.getEntriesByType("resource")) {
    if (entry.initiatorType === "script") scripts.add(entry.name);
  }

  const attributes = {};
  const expandos = new Set();
  const classes = {};
  const customElements = new Set();
  for (const element of [...document.querySelectorAll("*")].slice(0, 6000)) {
    if (element.localName.includes("-")) customElements.add(element.localName);
    for (const name of element.getAttributeNames()) {
      if (/[-:@$_]/.test(name) && !name.startsWith("aria-")) {
        attributes[name] = (attributes[name] ?? 0) + 1;
      }
    }
    for (const key of Object.getOwnPropertyNames(element)) expandos.add(key.replace(/\$.*/, "$"));
    for (const token of element.classList) classes[token] = (classes[token] ?? 0) + 1;
  }
  const top = (counts, limit) =>
    Object.fromEntries(
      Object.entries(counts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, limit),
    );

  return {
    url: location.href,
    title: document.title,
    headers,
    generator: [...document.querySelectorAll("meta[name=generator]")].map((meta) => meta.content),
    globals: Object.getOwnPropertyNames(window)
      .filter((key) => !native.has(key) && !/^\d+$/.test(key))
      .slice(0, 300),
    scripts: [...scripts].map((url) => url.replace(/[?#].*/, "").slice(0, 160)).slice(0, 150),
    customElements: [...customElements].slice(0, 60),
    expandos: [...expandos].slice(0, 60),
    attributes: top(attributes, 80),
    classes: top(classes, 80),
  };
}
