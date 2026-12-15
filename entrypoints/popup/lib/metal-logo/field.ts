/** Distances and source indices come from Felzenszwalb & Huttenlocher's exact euclidean transform */
interface Transform {
  squared: Float64Array;
  nearest: Uint32Array;
}

const FAR = 1e20;

function transform(squared: Float64Array, size: number): Transform {
  const nearest = Uint32Array.from(squared, (_, index) => index);
  const values = new Float64Array(size);
  const sources = new Uint32Array(size);
  const vertices = new Uint16Array(size);
  const bounds = new Float64Array(size + 1);

  const pass = (offset: number, stride: number) => {
    for (let i = 0; i < size; i++) {
      values[i] = squared[offset + i * stride] as number;
      sources[i] = nearest[offset + i * stride] as number;
    }
    let last = 0;
    vertices[0] = 0;
    bounds[0] = -FAR;
    bounds[1] = FAR;
    for (let i = 1; i < size; i++) {
      let start: number;
      do {
        const vertex = vertices[last] as number;
        start =
          ((values[i] as number) - (values[vertex] as number) + i * i - vertex * vertex) /
          (i - vertex) /
          2;
      } while (start <= (bounds[last] as number) && --last > -1);
      last++;
      vertices[last] = i;
      bounds[last] = start;
      bounds[last + 1] = FAR;
    }
    for (let i = 0, current = 0; i < size; i++) {
      while ((bounds[current + 1] as number) < i) current++;
      const vertex = vertices[current] as number;
      squared[offset + i * stride] = (values[vertex] as number) + (i - vertex) ** 2;
      nearest[offset + i * stride] = sources[vertex] as number;
    }
  };

  for (let x = 0; x < size; x++) pass(x, size);
  for (let y = 0; y < size; y++) pass(y * size, 1);
  return { squared, nearest };
}

export interface LogoField {
  /** Signed distance to the outline in pixels, negative inside the logo */
  distance: Float32Array;
  /** The logo's colors, continued past its outline so that edges never sample the empty background */
  color: Uint8ClampedArray;
}

export function logoField(pixels: Uint8ClampedArray, size: number): LogoField {
  const outside = new Float64Array(size * size);
  const inside = new Float64Array(size * size);
  const solid = new Float64Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const alpha = (pixels[i * 4 + 3] as number) / 255;
    outside[i] = alpha === 0 ? FAR : Math.max(0, 0.5 - alpha) ** 2;
    inside[i] = alpha === 1 ? FAR : Math.max(0, alpha - 0.5) ** 2;
    solid[i] = alpha > 0.9 ? 0 : FAR;
  }
  transform(outside, size);
  transform(inside, size);
  const { nearest } = transform(solid, size);

  const distance = new Float32Array(size * size);
  const color = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    distance[i] = Math.sqrt(outside[i] as number) - Math.sqrt(inside[i] as number);
    const source = (nearest[i] as number) * 4;
    color.set(pixels.subarray(source, source + 3), i * 4);
    color[i * 4 + 3] = 255;
  }
  return { distance, color };
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The part of the image that isn't transparent, or null when nothing is visible */
export function opaqueBox(pixels: Uint8ClampedArray, size: number): Box | null {
  let left = size;
  let top = size;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if ((pixels[(y * size + x) * 4 + 3] as number) < 128) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) return null;
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}
