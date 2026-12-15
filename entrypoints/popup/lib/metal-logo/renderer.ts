import { logoField, opaqueBox } from "./field";
import type { LogoMotion } from "./motion";
import { DOMAIN, FRAGMENT_SHADER, VERTEX_SHADER } from "./shader";

const TEXTURE_SIZE = 512;
const MIN_SIZE_TEXELS = 24;

export interface LogoImage {
  src: string;
  invert: boolean;
}

/** CSS pixels per logo unit; a square logo is two units wide */
const UNIT = 40;

async function logoPixels({ src, invert }: LogoImage) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEXTURE_SIZE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  const ratio = image.naturalWidth / image.naturalHeight || 1;
  const width = TEXTURE_SIZE * Math.min(1, ratio);
  const height = TEXTURE_SIZE * Math.min(1, 1 / ratio);
  const draw = (x: number, y: number, scale: number) => {
    context.clearRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
    context.drawImage(image, x, y, width * scale, height * scale);
    return context.getImageData(0, 0, TEXTURE_SIZE, TEXTURE_SIZE).data;
  };

  const box = opaqueBox(draw(0, 0, 1), TEXTURE_SIZE);
  if (!box || Math.min(box.width, box.height) < MIN_SIZE_TEXELS) return null;
  const aspect = box.width / box.height;
  const halfSize = aspect > 1.3 ? 1.22 : 1;
  const scale = (halfSize * TEXTURE_SIZE) / DOMAIN / Math.max(box.width, box.height);
  if (invert) context.filter = "invert(1) hue-rotate(180deg)";
  return draw(
    TEXTURE_SIZE / 2 - (box.x + box.width / 2) * scale,
    TEXTURE_SIZE / 2 - (box.y + box.height / 2) * scale,
    scale,
  );
}

function compile(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "position");
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

function bindTexture(gl: WebGL2RenderingContext, unit: number) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

export class LogoRenderer {
  private dark = false;

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly gl: WebGL2RenderingContext,
    private readonly program: WebGLProgram,
  ) {}

  /** Null without hardware WebGL 2: software rendering is too slow to animate */
  static create(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", {
      antialias: false,
      failIfMajorPerformanceCaveat: true,
      preserveDrawingBuffer: true,
    });
    const program = gl && compile(gl);
    if (!program) return null;
    // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    bindTexture(gl, 0);
    bindTexture(gl, 1);
    gl.uniform1i(gl.getUniformLocation(program, "uDistance"), 0);
    gl.uniform1i(gl.getUniformLocation(program, "uColor"), 1);
    return new LogoRenderer(canvas, gl, program);
  }

  /** False when the logo has no shape to extrude or a newer load has replaced this one */
  async load(logo: LogoImage, dark: boolean, signal: AbortSignal) {
    const pixels = await logoPixels(logo);
    if (!pixels || signal.aborted) return false;
    const { distance, color } = logoField(pixels, TEXTURE_SIZE);
    const unitsPerTexel = (2 * DOMAIN) / TEXTURE_SIZE;
    const { gl } = this;
    const size = TEXTURE_SIZE;
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R16F,
      size,
      size,
      0,
      gl.RED,
      gl.FLOAT,
      distance.map((texels) => texels * unitsPerTexel),
    );
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      size,
      size,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array(color.buffer),
    );
    this.dark = dark;
    return true;
  }

  draw(motion: LogoMotion, pixelRatio: number) {
    const { canvas, gl, program } = this;
    const width = Math.round(canvas.clientWidth * pixelRatio);
    const height = Math.round(canvas.clientHeight * pixelRatio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    gl.viewport(0, 0, width, height);
    gl.uniform2f(uniform("uCenter"), width / 2, height / 2);
    gl.uniform1f(uniform("uScale"), UNIT * pixelRatio);
    gl.uniform1f(uniform("uDark"), this.dark ? 1 : 0);
    gl.uniformMatrix3fv(uniform("uRotation"), false, motion.rotation);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
