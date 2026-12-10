import { execFile, execFileSync } from "node:child_process";
import { resolve } from "node:path";

export const ROOT = resolve(import.meta.dirname, "../../../..");
export const BUILD = resolve(ROOT, ".output/chrome-mv3");

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

export function build() {
  execFileSync("pnpm", ["build"], { cwd: ROOT, stdio: ["ignore", "ignore", "inherit"] });
}

export function fail(message) {
  console.error(message);
  process.exit(1);
}

export function browserSession(name) {
  const run = (args, input) =>
    new Promise((done, reject) => {
      const child = execFile(
        "agent-browser",
        ["--session", name, ...args.map(String)],
        { maxBuffer: 64 * 1024 * 1024, timeout: 90_000 },
        (error, stdout, stderr) =>
          error
            ? reject(new Error((stderr || stdout || error.message).trim().slice(0, 400)))
            : done(stdout),
      );
      child.stdin.on("error", () => {});
      child.stdin.end(input);
    });

  return {
    run,
    /** Evaluates an expression and returns its (awaited) JSON-serializable value */
    async evaluate(expression) {
      const output = await run(
        ["eval", "--stdin"],
        `Promise.resolve(${expression}).then((value) => JSON.stringify(value ?? null))`,
      );
      // agent-browser can append notes about the page after the result line
      return JSON.parse(JSON.parse(output.trim().split("\n", 1)[0]));
    },
    close: () => run(["close"]).catch(() => {}),
  };
}
