import { expect, it, vi } from "vitest";
import { Stopwatch } from "./stopwatch";

it("records overlapping phases from the start of the scan", async () => {
  let now = 1000;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const stopwatch = new Stopwatch();

  let respond = () => {};
  const response = stopwatch.wait(
    "html-response",
    () => new Promise<void>((resolve) => (respond = resolve)),
  );
  now = 1002.04;
  stopwatch.run("css-rules", () => {
    now = 1005.06;
  });
  now = 1020;
  respond();
  await response;

  expect(stopwatch.timings).toEqual([
    { phase: "css-rules", start: 2, end: 5.1 },
    { phase: "html-response", start: 0, end: 20 },
  ]);
});

it("records phases that fail", async () => {
  const stopwatch = new Stopwatch();
  const fail = () => {
    throw new Error("broken");
  };

  expect(() => stopwatch.run("dom", fail)).toThrow("broken");
  await expect(stopwatch.wait("stylesheets", async () => fail())).rejects.toThrow("broken");

  expect(stopwatch.timings.map(({ phase }) => phase)).toEqual(["dom", "stylesheets"]);
});
