/** Half of the side of the square the logo texture covers; the logo itself spans about -1 to 1 */
export const DOMAIN = 1.4;

export const VERTEX_SHADER = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0, 1);
}`;

/** Marches rays through the logo cut from a thick sheet of matte metal and lit by wide, soft lights */
export const FRAGMENT_SHADER = `#version 300 es
precision highp float;
const float DOMAIN = ${DOMAIN};
const float BOUNDS = 1.8;
const float HALF_THICKNESS = .17;
const float BEVEL = .04;
const float MIN_SHADOW_WIDTH = .22;

out vec4 outColor;
uniform sampler2D uDistance, uColor;
uniform vec2 uCenter;
uniform float uScale, uDark;
uniform mat3 uRotation;

vec2 toUv(vec2 p) {
  return clamp(p, -DOMAIN + .02, DOMAIN - .02) / (2. * DOMAIN) + .5;
}

float outline(vec2 p) {
  return texture(uDistance, toUv(p)).r + length(p - clamp(p, -DOMAIN + .02, DOMAIN - .02));
}

float map(vec3 p) {
  vec2 edge = vec2(outline(p.xy), abs(p.z) - HALF_THICKNESS) + BEVEL;
  return (min(max(edge.x, edge.y), 0.) + length(max(edge, 0.)) - BEVEL) * .95;
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(.012, -.012);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float lobe(vec3 direction, vec3 light, float sharpness) {
  return exp((dot(direction, normalize(light)) - 1.) * sharpness);
}

vec3 softLight(vec3 d) {
  vec3 c = mix(vec3(.2, .19, .19), vec3(.46, .48, .52), smoothstep(-.8, .9, d.y));
  c += vec3(1.9, 1.87, 1.82) * lobe(d, vec3(-.45, .8, .45), 8.);
  c += vec3(.75, .8, .92) * lobe(d, vec3(.95, .2, .3), 9.);
  c += vec3(.3) * lobe(d, vec3(-.5, -.3, .8), 3.);
  return c + (1. - uDark) * .12;
}

float occlusion(vec3 p, vec3 n) {
  float sum = 0.;
  for (int i = 1; i < 4; i++) {
    float h = .055 * float(i);
    sum += max(0., h - map(p + n * h)) / float(i);
  }
  return clamp(1. - sum * 2., 0., 1.);
}

vec3 shade(vec3 p, vec3 rayWorld) {
  vec3 n = normalAt(p), nWorld = uRotation * n, pWorld = uRotation * p;
  vec3 base = max(pow(texture(uColor, toUv(p.xy)).rgb, vec3(2.2)), .018);
  vec3 reflected = normalize(reflect(rayWorld, nWorld) + pWorld * vec3(.45, .45, 0.));
  float face = smoothstep(.9, 1., abs(n.z));
  float grain = (noise(vec2(p.x * .9, p.y * 55.)) - .5 + .6 * (noise(vec2(p.x * 2., p.y * 100.)) - .5)) * face;
  float sweep = (dot(reflected.xy, vec2(.8, .6)) + .05 + grain * .12) / .2;
  float facing = clamp(-dot(nWorld, rayWorld), 0., 1.);
  vec3 tint = base + (1. - base) * .25 * pow(1. - facing, 5.);
  vec3 color = tint * (softLight(reflected) + .9 * face * exp(-sweep * sweep)) * (1. + grain * .26);
  color += .018 * softLight(nWorld);
  color *= .66 * mix(.45, 1., occlusion(p, n));
  color = color * (2.51 * color + .03) / (color * (2.43 * color + .59) + .14);
  return pow(clamp(color, 0., 1.), vec3(1. / 2.2));
}

/* Turning foreshortens the logo only along its normal's direction on screen, so only that axis is
   unprojected and kept from getting thinner than the sheet. The two faces blend while edge-on. */
float shadow(vec2 p) {
  vec2 q = p + vec2(0, .2);
  vec3 normal = uRotation[2];
  float lean = max(length(normal.xy), 1e-4);
  vec2 axis = normal.xy / lean;
  float along = dot(axis, q);
  vec2 across = (q - axis * along) * mat2(uRotation[0].xy, uRotation[1].xy);
  vec2 thin = vec2(uRotation[0].z, uRotation[1].z) / lean * along / max(abs(normal.z), MIN_SHADOW_WIDTH);
  float front = smoothstep(-MIN_SHADOW_WIDTH, MIN_SHADOW_WIDTH, normal.z);
  float d = mix(outline(across + thin), outline(across - thin), front);
  return smoothstep(.34, -.16, d) * mix(.16, .4, uDark);
}

void main() {
  vec2 p = (gl_FragCoord.xy - uCenter) / uScale;
  vec3 eye = vec3(0, 0, 8), rayWorld = normalize(vec3(p, 0) - eye);
  vec3 origin = eye * uRotation, ray = rayWorld * uRotation;
  float b = dot(origin, ray), discriminant = b * b - dot(origin, origin) + BOUNDS * BOUNDS;
  float alpha = 0.;
  vec3 color = vec3(0);
  if (discriminant > 0.) {
    float t = -b - sqrt(discriminant), end = -b + sqrt(discriminant), closest = 9., closestT = t;
    for (int i = 0; i < 80 && t < end; i++) {
      float d = map(origin + ray * t);
      if (d < closest) {
        closest = d;
        closestT = t;
      }
      if (d < .0012) break;
      t += d;
    }
    alpha = closest < .0012 ? 1. : clamp(1. - closest * uScale / 1.1, 0., 1.);
    if (alpha > .01) color = shade(origin + ray * closestT, rayWorld);
  }
  outColor = vec4(color * alpha, alpha + (1. - alpha) * shadow(p));
}`;
