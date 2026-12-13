import { describe, expect, it, vi } from "vitest";
import { httpVersion, readProtocol } from "./protocol";

describe("httpVersion", () => {
  it.each([
    ["h3", "HTTP/3"],
    ["h3-29", "HTTP/3"],
    ["h3-Q050", "HTTP/3"],
    ["h2", "HTTP/2"],
    ["h2c", "HTTP/2"],
    ["http/1.1", "HTTP/1.1"],
    ["http/1.0", "HTTP/1.0"],
  ])("reads %s as %s", (protocol, version) => {
    expect(httpVersion(protocol)).toBe(version);
  });

  it.each([[""], ["http/0.9"], ["unknown"], ["hq"], ["http/2+quic/46"], ["h20"]])(
    "leaves out %j",
    (protocol) => {
      expect(httpVersion(protocol)).toBeUndefined();
    },
  );
});

describe("readProtocol", () => {
  it("reads the navigation entry", () => {
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([
      { nextHopProtocol: "h3" } as PerformanceNavigationTiming,
    ]);
    expect(readProtocol()).toBe("HTTP/3");
  });

  it("returns nothing for a document from the cache or without timing entries", () => {
    const entries = vi.spyOn(performance, "getEntriesByType");
    entries.mockReturnValue([{ nextHopProtocol: "" } as PerformanceNavigationTiming]);
    expect(readProtocol()).toBeUndefined();
    entries.mockReturnValue([]);
    expect(readProtocol()).toBeUndefined();
    entries.mockImplementation(() => {
      throw new Error("unsupported");
    });
    expect(readProtocol()).toBeUndefined();
  });
});
