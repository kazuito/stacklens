import { type PointerEvent, useEffect, useRef, useState } from "react";
import { logoFor } from "@/lib/logos";
import { cn } from "../lib/cn";
import { LogoMotion } from "../lib/metal-logo/motion";
import { LogoRenderer } from "../lib/metal-logo/renderer";
import { useIsDark } from "../lib/theme";
import { Logo } from "./Logo";

const CLICK_DISTANCE = 5;
const SLOW_FRAME_MS = 28;
const SLOW_FRAMES = 8;

type Status = "loading" | "ready" | "unavailable";

interface MetalLogoProps {
  id: string;
  name: string;
}

/** The logo cut from matte metal that can be grabbed and spun, or a flat tile where that can't be drawn */
export function MetalLogo({ id, name }: MetalLogoProps) {
  const dark = useIsDark();
  const logo = logoFor(id);
  const src = logo && (dark ? logo.dark : logo.light);
  const invert = dark && logo?.invertOnDark === true;
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [scene, setScene] = useState<LogoScene | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const pointer = useRef<{ x: number; y: number; time: number; travel: number } | null>(null);
  const dragged = useRef(false);

  useEffect(() => {
    if (!canvas) return;
    const created = LogoScene.create(canvas);
    if (!created) {
      setStatus("unavailable");
      return;
    }
    setScene(created);
    const fail = () => setStatus("unavailable");
    canvas.addEventListener("webglcontextlost", fail);
    return () => {
      canvas.removeEventListener("webglcontextlost", fail);
      created.dispose();
    };
  }, [canvas]);

  useEffect(() => {
    if (!scene || !src) return;
    const controller = new AbortController();
    scene.show({ src, invert }, dark, controller.signal).then(
      (shown) => {
        if (!controller.signal.aborted) setStatus(shown ? "ready" : "unavailable");
      },
      () => {
        if (!controller.signal.aborted) setStatus("unavailable");
      },
    );
    return () => controller.abort();
  }, [scene, src, invert, dark]);

  if (!src || status === "unavailable") {
    return (
      <div className="grid h-24 place-items-center">
        <span className="grid size-15 place-items-center rounded-2xl border border-line bg-bg shadow-[0_2px_8px_-2px_rgb(0_0_0/0.1)]">
          <Logo id={id} name={name} size="stage" />
        </span>
      </div>
    );
  }

  const letGo = (event: PointerEvent) => {
    if (pointer.current) scene?.release((event.timeStamp - pointer.current.time) / 1000);
    pointer.current = null;
  };

  return (
    <div className="relative h-24">
      <canvas
        ref={setCanvas}
        className={cn(
          "pointer-events-none absolute top-1/2 left-1/2 size-40 -translate-1/2",
          status === "loading" && "opacity-0",
        )}
      />
      <button
        type="button"
        aria-label={`Spin the ${name} logo`}
        className="absolute inset-y-0 left-1/2 w-36 -translate-x-1/2 cursor-grab touch-none rounded-2xl outline-none select-none focus-visible:outline-2 focus-visible:outline-fg active:cursor-grabbing"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          pointer.current = {
            x: event.clientX,
            y: event.clientY,
            time: event.timeStamp,
            travel: 0,
          };
          dragged.current = false;
          scene?.grab();
        }}
        onPointerMove={(event) => {
          const held = pointer.current;
          if (!held) {
            scene?.hover(...hoverPosition(event));
            return;
          }
          const dx = event.clientX - held.x;
          const dy = event.clientY - held.y;
          const travel = held.travel + Math.hypot(dx, dy);
          pointer.current = { x: event.clientX, y: event.clientY, time: event.timeStamp, travel };
          dragged.current = travel > CLICK_DISTANCE;
          scene?.drag(dx, dy, (event.timeStamp - held.time) / 1000);
        }}
        onPointerLeave={() => scene?.hover(0, 0)}
        onLostPointerCapture={letGo}
        onClick={(event) => {
          if (event.detail === 0 || !dragged.current) scene?.flick();
        }}
      />
    </div>
  );
}

function hoverPosition(event: PointerEvent<HTMLElement>): [number, number] {
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
  return [((event.clientX - left) / width) * 2 - 1, 1 - ((event.clientY - top) / height) * 2];
}

/** Draws only while something moves */
class LogoScene {
  private readonly motion = new LogoMotion();
  private frame = 0;
  private previous = 0;
  private slowFrames = 0;
  private supersample = 2;
  private loaded = false;

  private constructor(private readonly renderer: LogoRenderer) {}

  static create(canvas: HTMLCanvasElement) {
    const renderer = LogoRenderer.create(canvas);
    return renderer && new LogoScene(renderer);
  }

  async show(...args: Parameters<LogoRenderer["load"]>) {
    if (!(await this.renderer.load(...args))) return false;
    this.loaded = true;
    this.draw();
    return true;
  }

  hover(x: number, y: number) {
    this.motion.hover(x, y);
    this.wake();
  }

  grab() {
    this.motion.grab();
    this.wake();
  }

  drag(dx: number, dy: number, seconds: number) {
    this.motion.drag(dx, dy, seconds);
    this.wake();
  }

  release(secondsSinceDrag: number) {
    this.motion.release(secondsSinceDrag);
    this.wake();
  }

  flick() {
    this.motion.flick();
    this.wake();
  }

  dispose() {
    cancelAnimationFrame(this.frame);
  }

  private draw() {
    this.renderer.draw(this.motion, Math.min(2, devicePixelRatio) * this.supersample);
  }

  private wake() {
    if (this.frame || !this.loaded) return;
    this.previous = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    const elapsed = this.previous ? now - this.previous : 16;
    this.previous = now;
    this.slowFrames = elapsed > SLOW_FRAME_MS ? this.slowFrames + 1 : 0;
    if (this.slowFrames > SLOW_FRAMES) this.supersample = 1;
    this.motion.advance(Math.min(elapsed, 40) / 1000);
    this.draw();
    this.frame = this.motion.moving ? requestAnimationFrame(this.tick) : 0;
  };
}
