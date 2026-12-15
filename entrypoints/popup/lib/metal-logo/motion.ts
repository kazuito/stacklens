type Vector = [number, number, number];
type Quaternion = [number, number, number, number];

const STEP = 0.004;
const RADIANS_PER_PIXEL = 0.014;
const MAX_SPIN = 28;
const CLICK_SPIN = 13;
const HOLD_SECONDS = 0.07;

function multiply(a: Quaternion, b: Quaternion): Quaternion {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}

function fromRotation([x, y, z]: Vector): Quaternion {
  const angle = Math.hypot(x, y, z);
  if (angle < 1e-7) return [0, 0, 0, 1];
  const scale = Math.sin(angle / 2) / angle;
  return [x * scale, y * scale, z * scale, Math.cos(angle / 2)];
}

/** The shortest rotation the quaternion stands for, as axis times angle */
function toRotation([x, y, z, w]: Quaternion): Vector {
  const length = Math.hypot(x, y, z);
  if (length < 1e-6) return [0, 0, 0];
  const scale = ((w < 0 ? -2 : 2) * Math.atan2(length, Math.abs(w))) / length;
  return [x * scale, y * scale, z * scale];
}

function normalize([x, y, z, w]: Quaternion): Quaternion {
  const length = Math.hypot(x, y, z, w);
  return [x / length, y / length, z / length, w / length];
}

const clampSpin = (speed: number) => Math.min(MAX_SPIN, Math.max(-MAX_SPIN, speed));

/** Turns with the pointer, keeps spinning when thrown and is drawn back to the front as it slows */
export class LogoMotion {
  private orientation: Quaternion = [0, 0, 0, 1];
  private spin: Vector = [0, 0, 0];
  private tilt = { x: 0, y: 0 };
  private held = false;
  private thrown = { x: 0, y: 0 };
  private distance = 0;

  /** Pointer position over the logo, from -1 to 1 with y pointing up */
  hover(x: number, y: number) {
    this.tilt = { x, y };
  }

  grab() {
    this.held = true;
    this.spin = [0, 0, 0];
    this.thrown = { x: 0, y: 0 };
  }

  /** Follows the pointer by this many CSS pixels, with y pointing down */
  drag(dx: number, dy: number, seconds: number) {
    this.turn([dy * RADIANS_PER_PIXEL, dx * RADIANS_PER_PIXEL, 0]);
    const elapsed = Math.max(seconds, 0.001);
    const weight = Math.min(1, elapsed * 28);
    this.thrown.x += (dx / elapsed - this.thrown.x) * weight;
    this.thrown.y += (dy / elapsed - this.thrown.y) * weight;
  }

  /** Throws the logo unless the pointer rested before letting go */
  release(secondsSinceDrag: number) {
    if (!this.held) return;
    this.held = false;
    if (secondsSinceDrag > HOLD_SECONDS) return;
    this.spin = [
      clampSpin(this.thrown.y * RADIANS_PER_PIXEL),
      clampSpin(this.thrown.x * RADIANS_PER_PIXEL),
      0,
    ];
  }

  flick() {
    this.spin = [this.spin[0], clampSpin(this.spin[1] + CLICK_SPIN), this.spin[2]];
  }

  advance(seconds: number) {
    const steps = Math.ceil(seconds / STEP);
    for (let i = 0; i < steps; i++) this.step(seconds / steps);
  }

  private step(seconds: number) {
    if (this.held) return;
    const [x, y, z, w] = this.orientation;
    const error = toRotation(multiply(this.rest, [-x, -y, -z, w]));
    const calm = 1 / (1 + Math.hypot(...this.spin) ** 2 * 0.12);
    const pull = 26 * calm;
    const drag = 0.75 + 5.6 * calm;
    const accelerate = (axis: 0 | 1 | 2) =>
      this.spin[axis] + (error[axis] * pull - this.spin[axis] * drag) * seconds;
    this.spin = [accelerate(0), accelerate(1), accelerate(2)];
    this.turn([this.spin[0] * seconds, this.spin[1] * seconds, this.spin[2] * seconds]);
    this.distance = Math.hypot(...error);
  }

  private turn(rotation: Vector) {
    this.orientation = normalize(multiply(fromRotation(rotation), this.orientation));
  }

  private get rest() {
    const { x, y } = this.tilt;
    return multiply(fromRotation([-y * 0.26, 0, 0]), fromRotation([0, x * 0.32, 0]));
  }

  get moving() {
    return !this.held && (Math.hypot(...this.spin) > 0.01 || this.distance > 0.003);
  }

  /** Column-major rotation matrix */
  get rotation() {
    const [x, y, z, w] = this.orientation;
    return [
      1 - 2 * (y * y + z * z),
      2 * (x * y + z * w),
      2 * (x * z - y * w),
      2 * (x * y - z * w),
      1 - 2 * (x * x + z * z),
      2 * (y * z + x * w),
      2 * (x * z + y * w),
      2 * (y * z - x * w),
      1 - 2 * (x * x + y * y),
    ] as const;
  }
}
