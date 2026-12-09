import type { ScanPhase, ScanTiming } from "../types";

const tenths = (ms: number) => Math.round(ms * 10) / 10;

/** Records when each phase of a scan ran; phases can overlap */
export class Stopwatch {
  readonly timings: ScanTiming[] = [];
  private readonly started = performance.now();

  elapsed(): number {
    return tenths(performance.now() - this.started);
  }

  run<T>(phase: ScanPhase, work: () => T): T {
    const start = this.elapsed();
    try {
      return work();
    } finally {
      this.timings.push({ phase, start, end: this.elapsed() });
    }
  }

  async wait<T>(phase: ScanPhase, work: () => Promise<T>): Promise<T> {
    const start = this.elapsed();
    try {
      return await work();
    } finally {
      this.timings.push({ phase, start, end: this.elapsed() });
    }
  }
}
