import { MONO_FONT, type ThemePalette } from './canvas';

/**
 * Lightweight 3D vector math and wireframe projection helpers shared by the
 * three HeroStage scenes (Biotech, Robotics, Software).
 */

export type Vec3 = [number, number, number];

export interface Camera3D {
  yaw: number;
  pitch: number;
  cx: number;
  cy: number;
  scale: number;
  w: number;
  h: number;
}

export const rotY = (v: Vec3, a: number): Vec3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c];
};

export const rotZ = (v: Vec3, a: number): Vec3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
};

export const rotX = (v: Vec3, a: number): Vec3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
};

export const addV = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const subV = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scaleV = (v: Vec3, s: number): Vec3 => [v[0] * s, v[1] * s, v[2] * s];

export const crossV = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export const normV = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

export function proj(p: Vec3, cam: Camera3D) {
  const cyaw = Math.cos(cam.yaw), syaw = Math.sin(cam.yaw);
  const x1 = p[0] * cyaw - p[2] * syaw;
  const z1 = p[0] * syaw + p[2] * cyaw;
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const y2 = p[1] * cp - z1 * sp;
  const z2 = p[1] * sp + z1 * cp;
  const fov = 5.4;
  const k = fov / (fov + z2 + 2.0);
  return { x: cam.cx + x1 * cam.scale * k, y: cam.cy + y2 * cam.scale * k, z: z2, k };
}

export function seg3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  a: Vec3,
  b: Vec3,
  stroke: string,
  lw = 1.2,
  alpha = 1,
) {
  const p1 = proj(a, cam);
  const p2 = proj(b, cam);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function poly3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pts: Vec3[],
  fill: string | null,
  fillAlpha: number,
  stroke: string | null,
  lw = 1,
) {
  const ps = pts.map((pt) => proj(pt, cam));
  ctx.beginPath();
  ps.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.globalAlpha = fillAlpha;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export function dot3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pt: Vec3,
  color: string,
  r = 3,
  alpha = 1,
) {
  const p = proj(pt, cam);
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  return p;
}

/** Depth-cued horizontal ring (back segments dimmer, front segments crisp). */
export function drawDepthRing(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  yLvl: number,
  rad: number,
  segs: number,
  stroke: string,
  lw = 1.2,
  dash: number[] | null = null,
) {
  if (dash) ctx.setLineDash(dash);
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const p0 = proj([Math.cos(a0) * rad, yLvl, Math.sin(a0) * rad], cam);
    const p1 = proj([Math.cos(a1) * rad, yLvl, Math.sin(a1) * rad], cam);
    const midZ = (p0.z + p1.z) * 0.5;
    ctx.strokeStyle = stroke;
    ctx.globalAlpha = Math.max(0.14, Math.min(0.95, 0.58 - midZ * 0.52));
    ctx.lineWidth = lw * (midZ < 0 ? 1.15 : 0.72);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (dash) ctx.setLineDash([]);
}

export function drawBox3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  x: number,
  yCenter: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  accent: string,
  fillAlpha = 0.14,
) {
  const top: Vec3[] = [
    [x - sx, yCenter - sy, z - sz],
    [x + sx, yCenter - sy, z - sz],
    [x + sx, yCenter - sy, z + sz],
    [x - sx, yCenter - sy, z + sz],
  ];
  const bot: Vec3[] = top.map(([px, py, pz]) => [px, py + sy * 2, pz]);
  poly3D(ctx, cam, top, accent, fillAlpha, pal.ink, 1.15);
  poly3D(ctx, cam, bot, null, 0, pal.rule, 0.85);
  for (let i = 0; i < 4; i++) seg3D(ctx, cam, top[i], bot[i], pal.ink, 0.95, 0.65);
}

/** Spaced elbow callout pinned cleanly to the outer left/right canvas margin. */
export function drawMarginCallout(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  anchor3D: Vec3,
  side: 'left' | 'right',
  targetYFrac: number,
  label: string,
  sublabel: string,
  accent: string,
) {
  if (cam.w < 450) return;
  const p = proj(anchor3D, cam);
  const targetY = Math.round(cam.h * targetYFrac);
  const marginX = side === 'left' ? 12 : cam.w - 12;
  const elbowSpan = Math.min(168, cam.w * 0.27);
  const elbowX = side === 'left' ? elbowSpan : cam.w - elbowSpan;

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = pal.rule;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(elbowX, targetY);
  ctx.lineTo(marginX, targetY);
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.fillRect(side === 'left' ? marginX : marginX - 6, targetY - 1.5, 6, 3);

  ctx.textAlign = side === 'left' ? 'left' : 'right';
  ctx.font = `600 11px ${MONO_FONT}`;
  ctx.fillStyle = pal.ink;
  ctx.fillText(label, marginX, targetY - 7);
  if (sublabel) {
    ctx.font = `11px ${MONO_FONT}`;
    ctx.fillStyle = pal.ink3;
    ctx.fillText(sublabel, marginX, targetY + 14);
  }
}

/** Draw a 90° orthogonal 3D bus path with animated data packets marching along it. */
export function drawOrthogonalBus(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  points: Vec3[],
  t: number,
  stroke: string,
  lw: number,
  alpha: number,
  packetColor: string,
  packetCount: number,
  speed: number,
  phaseOffset: number,
) {
  const segLens: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const d = Math.hypot(
      points[i + 1][0] - points[i][0],
      points[i + 1][1] - points[i][1],
      points[i + 1][2] - points[i][2],
    );
    segLens.push(d);
    totalLen += d;
    seg3D(ctx, cam, points[i], points[i + 1], stroke, lw, alpha);
  }
  for (let i = 1; i < points.length - 1; i++) {
    dot3D(ctx, cam, points[i], stroke, 1.9, 0.8);
  }
  for (let pk = 0; pk < packetCount; pk++) {
    const distTarget = ((((t * speed + phaseOffset + pk / packetCount) % 1) + 1) % 1) * totalLen;
    let acc = 0;
    for (let i = 0; i < segLens.length; i++) {
      if (acc + segLens[i] >= distTarget || i === segLens.length - 1) {
        const u = segLens[i] > 0 ? (distTarget - acc) / segLens[i] : 0;
        const a = points[i], b = points[i + 1];
        dot3D(ctx, cam, [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], packetColor, 2.8, 0.98);
        break;
      }
      acc += segLens[i];
    }
  }
}
