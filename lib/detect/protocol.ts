import type { HttpVersion } from "../types";

/** ALPN ids; drafts of HTTP/3 carry a suffix (`h3-29`), Google QUIC (`http/2+quic/46`) is left out */
export function httpVersion(protocol: string): HttpVersion | undefined {
  if (/^h3(?:-[\w.]+)?$/i.test(protocol)) return "HTTP/3";
  if (/^h2c?$/i.test(protocol)) return "HTTP/2";
  if (/^http\/1\.1$/i.test(protocol)) return "HTTP/1.1";
  if (/^http\/1\.0$/i.test(protocol)) return "HTTP/1.0";
}

/** Empty when the document came from the HTTP cache or a service worker answered without the network */
export function readProtocol(): HttpVersion | undefined {
  try {
    const [navigation] = performance.getEntriesByType(
      "navigation",
    ) as PerformanceNavigationTiming[];
    return httpVersion(navigation?.nextHopProtocol ?? "");
  } catch {
    return undefined;
  }
}
