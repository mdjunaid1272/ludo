// The tumbling die: a cube worked out in 3D and drawn flat, in the colours of the face pictures (white faces, gold edges, red pips).
// Axes: x to the right, y down, z towards the viewer.

const CAMERA = 5; // the viewer's distance, in half-edges: nearer parts of the cube look a little bigger
const LIGHT = [-0.35, -0.55, 0.76]; // from the upper left

// Each face: its number, the direction it faces (n), and the directions that are "right" (u) and "down" (v) on it. Opposite faces add to 7.
export const FACES = [
  { value: 1, n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { value: 6, n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
  { value: 2, n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { value: 5, n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { value: 3, n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { value: 4, n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
];

// Where the pips sit on a face, in half-edges from its middle (laid out as in the face pictures).
const P = 0.48;
export const PIP_SPOTS = {
  1: [[0, 0]],
  2: [[-P, -P], [P, P]],
  3: [[P, -P], [0, 0], [-P, P]],
  4: [[-P, -P], [P, -P], [-P, P], [P, P]],
  5: [[-P, -P], [P, -P], [0, 0], [-P, P], [P, P]],
  6: [[-P, -0.54], [P, -0.54], [-P, 0], [P, 0], [-P, 0.54], [P, 0.54]],
};

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Turns `point` by `angle` about the unit vector `axis`.
function turn(point, axis, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = dot(axis, point) * (1 - c);
  const [ax, ay, az] = axis;
  const [x, y, z] = point;
  return [x * c + (ay * z - az * y) * s + ax * k, y * c + (az * x - ax * z) * s + ay * k, z * c + (ax * y - ay * x) * s + az * k];
}

// How the cube is turned at progress t (0 to 1) of a roll that ends showing `value` flat to the viewer: first the turn that brings
// that face to the front, then what is left of the spin, which runs out as the die settles. Returns point -> turned point.
export function orientation(value, t, axis, turns = 2.25) {
  const front = FACES.find((f) => f.value === value);
  const left = (1 - t) ** 2.4 * turns * Math.PI * 2;
  const length = Math.hypot(...axis);
  const unit = axis.map((a) => a / length);
  return (point) => turn([dot(front.u, point), dot(front.v, point), dot(front.n, point)], unit, left);
}

// The height of the die above its spot at progress t: one high hop and two small bounces, in units of the die's size.
export function hopHeight(t) {
  const arc = (from, to, height) => (t > from && t < to ? Math.sin((Math.PI * (t - from)) / (to - from)) * height : 0);
  return arc(0, 0.56, 0.75) + arc(0.56, 0.82, 0.24) + arc(0.82, 0.96, 0.08);
}

// The smallest convex outline round the points.
function hull(points) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

// The outline of a square with rounded corners, `half` wide each way, as [right, down] pairs.
function roundedSquare(half, radius) {
  const points = [];
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], corner) => {
    for (let i = 0; i <= 4; i++) {
      const a = ((corner + i / 4) * Math.PI) / 2;
      points.push([sx * (half - radius) + Math.cos(a) * radius, sy * (half - radius) + Math.sin(a) * radius]);
    }
  });
  return points;
}

const shade = (color, light) => {
  const part = (shift) => Math.round(((color >> shift) & 255) * light);
  return (part(16) << 16) | (part(8) << 8) | part(0);
};

// Draws the cube, `half` its half-edge, centred `lift` above (0, 0) of the graphics, turned by `rotate`.
export function drawCube(g, rotate, half, lift = 0) {
  const project = (point) => {
    const [x, y, z] = rotate(point);
    const k = (CAMERA * half) / (CAMERA * half - z);
    return { x: x * k, y: y * k - lift };
  };
  const onFace = (face, right, down) => [0, 1, 2].map((i) => face.n[i] * half + face.u[i] * right + face.v[i] * down);
  const outline = roundedSquare(half * 0.88, half * 0.3);

  // the gold body: the outline round all six faces, which leaves the edges rounded
  const body = hull(FACES.flatMap((face) => outline.map(([r, d]) => project(onFace(face, r, d)))));
  g.fillStyle(0xe9a51c, 1).fillPoints(body, true);
  g.lineStyle(2, 0x9c6200, 1).strokePoints(body, true);

  // then the faces that look towards the viewer, the most side-on first
  FACES.map((face) => ({ face, normal: rotate(face.n) }))
    .filter(({ normal }) => normal[2] > 1 / CAMERA)
    .sort((a, b) => a.normal[2] - b.normal[2])
    .forEach(({ face, normal }) => {
      const light = 0.7 + 0.3 * Math.max(0, dot(normal, LIGHT));
      g.fillStyle(shade(0xfffaf2, Math.min(1, light + 0.04)), 1).fillPoints(outline.map(([r, d]) => project(onFace(face, r, d))), true);
      for (const [px, py] of PIP_SPOTS[face.value]) {
        const pip = Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2;
          return project(onFace(face, (px + Math.cos(a) * 0.2) * half, (py + Math.sin(a) * 0.2) * half));
        });
        g.fillStyle(shade(0xd61a10, Math.min(1, light + 0.08)), 1).fillPoints(pip, true);
      }
    });
}
