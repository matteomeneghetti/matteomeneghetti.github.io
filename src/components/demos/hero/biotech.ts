import type { ThemePalette } from '../../../lib/canvas';
import {
  type Camera3D,
  type Vec3,
  dot3D,
  drawDepthRing,
  drawMarginCallout,
  poly3D,
  proj,
  seg3D,
} from '../../../lib/math3d';

/**
 * 3D Stirred-Tank Bioreactor scene (Piccolo):
 * - Pure flat-bottomed borosilicate glass cylinder with machined top/bottom flanges & baffles
 * - Top-mounted brushless agitator motor mechanically coupled through an open lantern
 *   with a live rotating jaw coupling synced to the dual Rushton impellers
 * - Two spaced oversized 3D Hamilton Arc probes: pH/Temp (red) & VisiFerm DO (blue)
 * - Bottom-entry sterile air line feeding a sintered micro-sparging stone and dispersed bubble plume
 */

interface LocalRingOpts {
  stroke?: string | null;
  lw?: number;
  strokeAlpha?: number;
  fill?: string | null;
  fillAlpha?: number;
  segs?: number;
}

/** Draw a horizontal 3D circle centered at (x0, y, z0) with optional fill and stroke. */
function drawLocalRing3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  x0: number,
  y: number,
  z0: number,
  r: number,
  opts: LocalRingOpts,
) {
  const segs = opts.segs ?? 20;
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const p = proj([x0 + Math.cos(a) * r, y, z0 + Math.sin(a) * r], cam);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  if (opts.fill && (opts.fillAlpha ?? 0) > 0) {
    ctx.fillStyle = opts.fill;
    ctx.globalAlpha = opts.fillAlpha ?? 1;
    ctx.fill();
  }
  if (opts.stroke && (opts.lw ?? 1) > 0) {
    ctx.strokeStyle = opts.stroke;
    ctx.lineWidth = opts.lw ?? 1;
    ctx.globalAlpha = opts.strokeAlpha ?? 1;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

interface CylinderOpts {
  bodyFill: string;
  bodyAlpha: number;
  surfaceTint?: string;
  surfaceAlpha?: number;
  stroke: string;
  lw?: number;
  strokeAlpha?: number;
  topCapFill?: string | null;
  topCapAlpha?: number;
  drawTopCap?: boolean;
  drawBotRing?: boolean;
  sheenColor?: string | null;
  sheenAlpha?: number;
}

/**
 * Draw a solid 3D vertical cylinder (or tapered frustum) with view-aligned
 * silhouette walls, cylindrical shading, and true 3D top/bottom ellipse caps.
 */
function drawVerticalCylinder(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  x0: number,
  z0: number,
  yTop: number,
  yBot: number,
  rTop: number,
  rBot: number,
  opts: CylinderOpts,
) {
  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  const tDx = rTop * cy, tDz = -rTop * sy;
  const bDx = rBot * cy, bDz = -rBot * sy;

  const pTL = proj([x0 - tDx, yTop, z0 - tDz], cam);
  const pTR = proj([x0 + tDx, yTop, z0 + tDz], cam);
  const pBR = proj([x0 + bDx, yBot, z0 + bDz], cam);
  const pBL = proj([x0 - bDx, yBot, z0 - bDz], cam);

  if (opts.drawBotRing !== false) {
    drawLocalRing3D(ctx, cam, x0, yBot, z0, rBot, {
      fill: opts.surfaceTint ?? opts.bodyFill,
      fillAlpha: opts.surfaceAlpha ?? opts.bodyAlpha * 0.85,
      stroke: opts.stroke,
      lw: (opts.lw ?? 1.15) * 0.88,
      strokeAlpha: (opts.strokeAlpha ?? 0.9) * 0.78,
      segs: 18,
    });
  }

  if (opts.surfaceTint && (opts.surfaceAlpha ?? 0) > 0) {
    ctx.save();
    ctx.fillStyle = opts.surfaceTint;
    ctx.globalAlpha = opts.surfaceAlpha ?? 0.75;
    ctx.beginPath();
    ctx.moveTo(pTL.x, pTL.y);
    ctx.lineTo(pTR.x, pTR.y);
    ctx.lineTo(pBR.x, pBR.y);
    ctx.lineTo(pBL.x, pBL.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (opts.bodyAlpha > 0) {
    ctx.save();
    ctx.fillStyle = opts.bodyFill;
    ctx.globalAlpha = opts.bodyAlpha;
    ctx.beginPath();
    ctx.moveTo(pTL.x, pTL.y);
    ctx.lineTo(pTR.x, pTR.y);
    ctx.lineTo(pBR.x, pBR.y);
    ctx.lineTo(pBL.x, pBL.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (opts.sheenColor && (opts.sheenAlpha ?? 0) > 0) {
    const sTopL = proj([x0 - tDx * 0.56, yTop, z0 - tDz * 0.56], cam);
    const sTopR = proj([x0 - tDx * 0.24, yTop, z0 - tDz * 0.24], cam);
    const sBotR = proj([x0 - bDx * 0.24, yBot, z0 - bDz * 0.24], cam);
    const sBotL = proj([x0 - bDx * 0.56, yBot, z0 - bDz * 0.56], cam);
    ctx.save();
    ctx.fillStyle = opts.sheenColor;
    ctx.globalAlpha = opts.sheenAlpha ?? 0.25;
    ctx.beginPath();
    ctx.moveTo(sTopL.x, sTopL.y);
    ctx.lineTo(sTopR.x, sTopR.y);
    ctx.lineTo(sBotR.x, sBotR.y);
    ctx.lineTo(sBotL.x, sBotL.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const lw = opts.lw ?? 1.15;
  const sAlpha = opts.strokeAlpha ?? 0.92;
  ctx.save();
  ctx.strokeStyle = opts.stroke;
  ctx.lineWidth = lw;
  ctx.globalAlpha = sAlpha;
  ctx.beginPath();
  ctx.moveTo(pTL.x, pTL.y);
  ctx.lineTo(pBL.x, pBL.y);
  ctx.moveTo(pTR.x, pTR.y);
  ctx.lineTo(pBR.x, pBR.y);
  ctx.stroke();
  ctx.restore();

  if (opts.drawTopCap !== false) {
    drawLocalRing3D(ctx, cam, x0, yTop, z0, rTop, {
      fill: opts.topCapFill ?? opts.surfaceTint ?? opts.bodyFill,
      fillAlpha: opts.topCapAlpha ?? Math.min(0.95, (opts.surfaceAlpha ?? opts.bodyAlpha) + 0.08),
      stroke: opts.stroke,
      lw,
      strokeAlpha: sAlpha,
      segs: 18,
    });
  }
}

/**
 * Draw the top-mounted electric agitator motor mechanically coupled to the
 * bioreactor's central shaft via an open coupling lantern and rotating jaw coupling.
 */
function drawAgitatorMotorAssembly(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  yHeadTop: number,
  spin: number,
) {
  const ySealTop = yHeadTop - 0.065;
  const yLanternTop = ySealTop - 0.19;
  const yFlangeTop = yLanternTop - 0.045;
  const yMotorTop = yFlangeTop - 0.34;
  const yCapTop = yMotorTop - 0.075;

  // 1. Headplate mechanical shaft seal & bearing housing seated directly on headplate
  drawVerticalCylinder(ctx, cam, 0, 0, ySealTop, yHeadTop + 0.005, 0.135, 0.158, {
    bodyFill: pal.gold,
    bodyAlpha: 0.24,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.85,
    stroke: pal.gold,
    lw: 1.35,
    strokeAlpha: 0.94,
    drawTopCap: true,
    drawBotRing: true,
    sheenColor: pal.surface,
    sheenAlpha: 0.42,
  });
  for (let b = 0; b < 4; b++) {
    const ba = (b * Math.PI) / 2 + 0.4;
    dot3D(ctx, cam, [Math.cos(ba) * 0.145, yHeadTop - 0.006, Math.sin(ba) * 0.145], pal.gold, 1.9, 0.88);
  }

  // 2. Open coupling lantern: 3 standoff pillars + visible rotating shaft & jaw coupling
  const pillars: { x: number; z: number; depth: number }[] = [];
  for (let p = 0; p < 3; p++) {
    const pa = (p * Math.PI * 2) / 3 + 0.55;
    const px = Math.cos(pa) * 0.122;
    const pz = Math.sin(pa) * 0.122;
    pillars.push({ x: px, z: pz, depth: proj([px, ySealTop - 0.09, pz], cam).z });
  }
  const centerZ = proj([0, ySealTop - 0.09, 0], cam).z;

  // Back lantern pillars
  pillars
    .filter((p) => p.depth >= centerZ)
    .forEach((p) => {
      drawVerticalCylinder(ctx, cam, p.x, p.z, yLanternTop, ySealTop, 0.015, 0.015, {
        bodyFill: pal.ink,
        bodyAlpha: 0.25,
        surfaceTint: pal.surface,
        surfaceAlpha: 0.72,
        stroke: pal.ink2,
        lw: 1.0,
        strokeAlpha: 0.8,
        drawTopCap: false,
        drawBotRing: false,
      });
    });

  // Lower shaft stub emerging from mechanical seal -> coupling -> upper motor output shaft
  drawVerticalCylinder(ctx, cam, 0, 0, yLanternTop, ySealTop + 0.01, 0.028, 0.028, {
    bodyFill: pal.gold,
    bodyAlpha: 0.5,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.72,
    stroke: pal.gold,
    lw: 1.3,
    strokeAlpha: 0.96,
    drawTopCap: false,
    drawBotRing: false,
  });

  // Visible rotating mechanical jaw/spider coupling (synced with impeller spin!)
  const yCoupMid = (ySealTop + yLanternTop) * 0.5;
  const rCoup = 0.072;
  // Lower jaw hub
  drawVerticalCylinder(ctx, cam, 0, 0, yCoupMid + 0.014, yCoupMid + 0.056, rCoup, rCoup, {
    bodyFill: pal.ink,
    bodyAlpha: 0.24,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.84,
    stroke: pal.ink,
    lw: 1.25,
    strokeAlpha: 0.94,
    drawTopCap: true,
    drawBotRing: true,
  });
  // Gold/amber elastomer spider torsion insert
  drawVerticalCylinder(ctx, cam, 0, 0, yCoupMid - 0.016, yCoupMid + 0.016, rCoup + 0.004, rCoup + 0.004, {
    bodyFill: pal.gold,
    bodyAlpha: 0.62,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.45,
    stroke: pal.gold,
    lw: 1.25,
    strokeAlpha: 0.96,
    drawTopCap: true,
    drawBotRing: true,
  });
  // Upper jaw hub
  drawVerticalCylinder(ctx, cam, 0, 0, yCoupMid - 0.056, yCoupMid - 0.014, rCoup, rCoup, {
    bodyFill: pal.ink,
    bodyAlpha: 0.24,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.84,
    stroke: pal.ink,
    lw: 1.25,
    strokeAlpha: 0.94,
    drawTopCap: true,
    drawBotRing: true,
  });

  // Rotating jaw-lug keyway bars on the coupling perimeter (visually locks motor RPM to impellers)
  for (let l = 0; l < 4; l++) {
    const la = spin + (l * Math.PI) / 2;
    const lx = Math.cos(la) * (rCoup + 0.004);
    const lz = Math.sin(la) * (rCoup + 0.004);
    if (proj([lx, yCoupMid, lz], cam).z < centerZ + 0.015) {
      seg3D(ctx, cam, [lx, yCoupMid - 0.048, lz], [lx, yCoupMid + 0.048, lz], pal.gold, 1.5, 0.92);
    }
  }

  // Front lantern pillars
  pillars
    .filter((p) => p.depth < centerZ)
    .forEach((p) => {
      drawVerticalCylinder(ctx, cam, p.x, p.z, yLanternTop, ySealTop, 0.016, 0.016, {
        bodyFill: pal.ink,
        bodyAlpha: 0.25,
        surfaceTint: pal.surface,
        surfaceAlpha: 0.82,
        stroke: pal.ink,
        lw: 1.15,
        strokeAlpha: 0.9,
        drawTopCap: false,
        drawBotRing: false,
      });
    });

  // 3. Motor mounting bellhousing flange bolted onto lantern pillars
  drawVerticalCylinder(ctx, cam, 0, 0, yFlangeTop, yLanternTop, 0.172, 0.172, {
    bodyFill: pal.gold,
    bodyAlpha: 0.24,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.86,
    stroke: pal.gold,
    lw: 1.4,
    strokeAlpha: 0.96,
    drawTopCap: true,
    drawBotRing: true,
    sheenColor: pal.surface,
    sheenAlpha: 0.42,
  });

  // Side electrical terminal / encoder junction box (depth-tested behind or in front of motor barrel)
  const termA = -0.78;
  const tx = Math.cos(termA), tz = Math.sin(termA);
  const perpX = -tz, perpZ = tx;
  const termZ = proj([tx * 0.21, yFlangeTop - 0.20, tz * 0.21], cam).z;
  const motorZ = proj([0, yFlangeTop - 0.20, 0], cam).z;

  const drawTerminalBox = () => {
    const r0 = 0.155, r1 = 0.235, hw = 0.052;
    const yT0 = yFlangeTop - 0.27, yT1 = yFlangeTop - 0.12;
    const topPts: Vec3[] = [
      [tx * r0 - perpX * hw, yT0, tz * r0 - perpZ * hw],
      [tx * r1 - perpX * hw, yT0, tz * r1 - perpZ * hw],
      [tx * r1 + perpX * hw, yT0, tz * r1 + perpZ * hw],
      [tx * r0 + perpX * hw, yT0, tz * r0 + perpZ * hw],
    ];
    const botPts: Vec3[] = topPts.map(([px, , pz]) => [px, yT1, pz]);
    // Outer side faces + top cap
    poly3D(ctx, cam, [topPts[1], topPts[2], botPts[2], botPts[1]], pal.surface, 0.85, null, 0);
    poly3D(ctx, cam, [topPts[1], topPts[2], botPts[2], botPts[1]], pal.ink, 0.2, pal.ink, 1.15);
    poly3D(ctx, cam, [topPts[0], topPts[1], botPts[1], botPts[0]], pal.surface, 0.82, null, 0);
    poly3D(ctx, cam, [topPts[0], topPts[1], botPts[1], botPts[0]], pal.ink, 0.14, pal.ink, 1.05);
    poly3D(ctx, cam, [topPts[2], topPts[3], botPts[3], botPts[2]], pal.surface, 0.82, null, 0);
    poly3D(ctx, cam, [topPts[2], topPts[3], botPts[3], botPts[2]], pal.ink, 0.14, pal.ink, 1.05);
    poly3D(ctx, cam, topPts, pal.surface, 0.88, null, 0);
    poly3D(ctx, cam, topPts, pal.gold, 0.16, pal.ink, 1.15);
    // Cable gland stub exiting bottom of terminal box
    seg3D(
      ctx,
      cam,
      [tx * (r1 - 0.025), yT1, tz * (r1 - 0.025)],
      [tx * (r1 - 0.025), yT1 + 0.045, tz * (r1 - 0.025)],
      pal.gold,
      2.2,
      0.92,
    );
  };

  if (termZ >= motorZ) drawTerminalBox();

  // 4. Main finned brushless / servo agitator motor body
  const rMotor = 0.162;
  drawVerticalCylinder(ctx, cam, 0, 0, yMotorTop, yFlangeTop, rMotor, rMotor, {
    bodyFill: pal.ink,
    bodyAlpha: 0.18,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.88,
    stroke: pal.ink,
    lw: 1.55,
    strokeAlpha: 0.96,
    drawTopCap: true,
    drawBotRing: true,
    sheenColor: pal.surface,
    sheenAlpha: 0.56,
  });

  // Axial vertical heatsink cooling flutes around the front half of the motor barrel
  for (let f = 0; f < 10; f++) {
    const fa = (f / 10) * Math.PI * 2 + 0.15;
    const fx = Math.cos(fa) * (rMotor + 0.002);
    const fz = Math.sin(fa) * (rMotor + 0.002);
    if (proj([fx, yFlangeTop - 0.16, fz], cam).z < motorZ - 0.02) {
      seg3D(ctx, cam, [fx, yMotorTop + 0.055, fz], [fx, yFlangeTop - 0.025, fz], pal.ink2, 0.85, 0.52);
    }
  }

  // Horizontal circumferential cooling fin rings
  [0.08, 0.16, 0.24].forEach((offset) => {
    drawLocalRing3D(ctx, cam, 0, yFlangeTop - offset, 0, rMotor + 0.006, {
      stroke: pal.ink2,
      lw: 0.95,
      strokeAlpha: 0.55,
      segs: 24,
    });
  });

  // Signature brushed-gold motor identification collar band near top of housing
  drawVerticalCylinder(ctx, cam, 0, 0, yMotorTop + 0.018, yMotorTop + 0.058, rMotor + 0.004, rMotor + 0.004, {
    bodyFill: pal.gold,
    bodyAlpha: 0.34,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.5,
    stroke: pal.gold,
    lw: 1.3,
    strokeAlpha: 0.94,
    drawTopCap: true,
    drawBotRing: true,
  });

  if (termZ < motorZ) drawTerminalBox();

  // 5. Rear encoder / cooling fan cowl cap on top of motor
  drawVerticalCylinder(ctx, cam, 0, 0, yCapTop, yMotorTop, 0.122, 0.148, {
    bodyFill: pal.ink,
    bodyAlpha: 0.24,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.86,
    stroke: pal.ink,
    lw: 1.4,
    strokeAlpha: 0.95,
    topCapFill: pal.surface,
    topCapAlpha: 0.9,
    drawTopCap: true,
    drawBotRing: false,
    sheenColor: pal.surface,
    sheenAlpha: 0.48,
  });
  drawLocalRing3D(ctx, cam, 0, yCapTop, 0, 0.078, {
    stroke: pal.gold,
    lw: 1.0,
    strokeAlpha: 0.78,
    segs: 18,
  });
  dot3D(ctx, cam, [0, yCapTop, 0], pal.gold, 2.2, 0.9);
}

/**
 * Draw the oversized immersed lower shaft & sensor tip of a Hamilton Arc probe:
 * - `'ph'`: Hamilton pH/Temp borosilicate glass body, Ag/AgCl reference core, glass sensing bulb
 * - `'do'`: Hamilton VisiFerm DO brushed stainless shaft, Viton O-ring, optical sensor cap (ODC)
 */
function drawHamiltonShaft(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  kind: 'ph' | 'do',
  x0: number,
  z0: number,
  yHeadBot: number,
  yLiq: number,
  yTip: number,
  t: number,
) {
  const rShaft = 0.068;
  const accent = kind === 'ph' ? pal.red : pal.arc;

  if (kind === 'ph') {
    const yBulbStart = yTip - 0.135;

    // Translucent borosilicate glass shaft
    drawVerticalCylinder(ctx, cam, x0, z0, yHeadBot, yBulbStart, rShaft, rShaft, {
      bodyFill: pal.ink,
      bodyAlpha: 0.075,
      surfaceTint: pal.surface,
      surfaceAlpha: 0.34,
      stroke: pal.ink,
      lw: 1.4,
      strokeAlpha: 0.94,
      drawTopCap: false,
      drawBotRing: true,
      sheenColor: pal.surface,
      sheenAlpha: 0.48,
    });

    // Internal Ag/AgCl reference & integrated temperature element core inside the glass shaft
    drawVerticalCylinder(ctx, cam, x0, z0, yHeadBot + 0.04, yBulbStart - 0.025, 0.023, 0.023, {
      bodyFill: pal.gold,
      bodyAlpha: 0.42,
      stroke: pal.gold,
      lw: 0.9,
      strokeAlpha: 0.72,
      drawTopCap: false,
      drawBotRing: true,
    });

    // Liquid meniscus collar ring
    drawLocalRing3D(ctx, cam, x0, yLiq, z0, rShaft + 0.006, {
      stroke: pal.arc,
      lw: 1.1,
      strokeAlpha: 0.7,
      segs: 18,
    });

    // Ceramic diaphragm reference junction dot
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
    dot3D(ctx, cam, [x0 + rShaft * 0.62 * cy, yBulbStart - 0.07, z0 - rShaft * 0.62 * sy], pal.gold, 2.4, 0.94);

    // Hemispherical glass pH sensing membrane bulb
    drawLocalRing3D(ctx, cam, x0, yBulbStart, z0, rShaft, {
      stroke: accent,
      lw: 1.4,
      strokeAlpha: 0.94,
      segs: 18,
    });
    const bulbRings: [number, number][] = [
      [yBulbStart, rShaft],
      [yBulbStart + 0.048, rShaft * 0.98],
      [yBulbStart + 0.095, rShaft * 0.80],
      [yBulbStart + 0.132, rShaft * 0.44],
    ];
    for (let i = 0; i < bulbRings.length - 1; i++) {
      const [y0, r0] = bulbRings[i];
      const [y1, r1] = bulbRings[i + 1];
      drawVerticalCylinder(ctx, cam, x0, z0, y0, y1, r0, r1, {
        bodyFill: accent,
        bodyAlpha: 0.32,
        surfaceTint: pal.surface,
        surfaceAlpha: 0.28,
        stroke: accent,
        lw: 1.35,
        strokeAlpha: 0.95,
        drawTopCap: false,
        drawBotRing: i === bulbRings.length - 2,
        sheenColor: pal.surface,
        sheenAlpha: 0.42,
      });
    }
    dot3D(ctx, cam, [x0, yBulbStart + 0.138, z0], accent, 3.1, 0.96);
    dot3D(ctx, cam, [x0 - rShaft * 0.32 * cy, yBulbStart + 0.065, z0 + rShaft * 0.32 * sy], pal.surface, 1.6, 0.88);
  } else {
    const yCapStart = yTip - 0.175;

    // Brushed stainless-steel 12mm VisiFerm DO shaft
    drawVerticalCylinder(ctx, cam, x0, z0, yHeadBot, yCapStart, rShaft, rShaft, {
      bodyFill: pal.ink,
      bodyAlpha: 0.16,
      surfaceTint: pal.surface,
      surfaceAlpha: 0.68,
      stroke: pal.ink,
      lw: 1.4,
      strokeAlpha: 0.94,
      drawTopCap: false,
      drawBotRing: true,
      sheenColor: pal.surface,
      sheenAlpha: 0.58,
    });

    // Liquid meniscus collar ring
    drawLocalRing3D(ctx, cam, x0, yLiq, z0, rShaft + 0.006, {
      stroke: pal.arc,
      lw: 1.1,
      strokeAlpha: 0.7,
      segs: 18,
    });

    // Machined shaft groove above ODC cap
    drawLocalRing3D(ctx, cam, x0, yCapStart - 0.065, z0, rShaft, {
      stroke: pal.ink2,
      lw: 1.0,
      strokeAlpha: 0.68,
      segs: 18,
    });

    // Viton O-ring seal collar
    drawVerticalCylinder(ctx, cam, x0, z0, yCapStart - 0.015, yCapStart + 0.016, rShaft + 0.006, rShaft + 0.006, {
      bodyFill: pal.gold,
      bodyAlpha: 0.58,
      surfaceTint: pal.surface,
      surfaceAlpha: 0.56,
      stroke: pal.gold,
      lw: 1.25,
      strokeAlpha: 0.96,
      drawTopCap: true,
      drawBotRing: true,
    });

    // VisiFerm ODC optical sensor cap sleeve
    drawVerticalCylinder(ctx, cam, x0, z0, yCapStart + 0.016, yTip - 0.036, rShaft + 0.005, rShaft + 0.005, {
      bodyFill: pal.ink,
      bodyAlpha: 0.34,
      surfaceTint: pal.surface,
      surfaceAlpha: 0.54,
      stroke: pal.ink,
      lw: 1.4,
      strokeAlpha: 0.96,
      drawTopCap: false,
      drawBotRing: true,
      sheenColor: accent,
      sheenAlpha: 0.28,
    });

    // Chamfered optical nose + pulsing blue luminophore window
    drawVerticalCylinder(ctx, cam, x0, z0, yTip - 0.036, yTip + 0.006, rShaft + 0.004, rShaft * 0.78, {
      bodyFill: accent,
      bodyAlpha: 0.44,
      surfaceTint: pal.surface,
      surfaceAlpha: 0.34,
      stroke: accent,
      lw: 1.4,
      strokeAlpha: 0.96,
      drawTopCap: false,
      drawBotRing: true,
    });

    const pulse = 0.55 + 0.45 * Math.sin(t * 3.4);
    drawLocalRing3D(ctx, cam, x0, yTip + 0.01, z0, rShaft * 0.74, {
      fill: accent,
      fillAlpha: 0.40 + 0.28 * pulse,
      stroke: accent,
      lw: 1.3,
      strokeAlpha: 0.96,
      segs: 18,
    });
    dot3D(ctx, cam, [x0, yTip + 0.014, z0], accent, 2.8 + pulse * 1.2, 0.8 + pulse * 0.2);
  }
}

/**
 * Draw the prominent above-headplate Hamilton Arc transmitter head,
 * PG13.5 hex compression gland, colored status collar ring, and VP8 top connector.
 */
function drawHamiltonArcHead(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  kind: 'ph' | 'do',
  x0: number,
  z0: number,
  yHeadTop: number,
  headHeight: number,
  t: number,
) {
  const accent = kind === 'ph' ? pal.red : pal.arc;
  const rGland = 0.112;
  const rBody = 0.104;
  const rConn = 0.058;

  const yGlandTop = yHeadTop - 0.078;
  const yNeckTop = yGlandTop - 0.038;
  const yBodyTop = yNeckTop - headHeight;
  const yBevelTop = yBodyTop - 0.04;
  const yConnTop = yBevelTop - 0.092;

  // 1. PG13.5 threaded hex gland seated on headplate
  drawVerticalCylinder(ctx, cam, x0, z0, yGlandTop, yHeadTop + 0.005, rGland, rGland, {
    bodyFill: pal.gold,
    bodyAlpha: 0.28,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.82,
    stroke: pal.gold,
    lw: 1.4,
    strokeAlpha: 0.96,
    drawTopCap: true,
    drawBotRing: true,
    sheenColor: pal.surface,
    sheenAlpha: 0.36,
  });
  for (let h = 0; h < 6; h++) {
    const ha = (h / 6) * Math.PI * 2 + 0.25;
    const fx = x0 + Math.cos(ha) * rGland;
    const fz = z0 + Math.sin(ha) * rGland;
    if (proj([fx, yGlandTop, fz], cam).z < proj([x0, yGlandTop, z0], cam).z + 0.02) {
      seg3D(ctx, cam, [fx, yGlandTop, fz], [fx, yHeadTop, fz], pal.gold, 0.95, 0.68);
    }
  }

  // 2. Knurled lock collar
  drawVerticalCylinder(ctx, cam, x0, z0, yNeckTop, yGlandTop, rBody * 0.90, rBody * 0.94, {
    bodyFill: pal.ink,
    bodyAlpha: 0.22,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.78,
    stroke: pal.ink,
    lw: 1.25,
    strokeAlpha: 0.9,
    drawTopCap: true,
    drawBotRing: false,
  });

  // 3. Main Hamilton Arc transmitter cylindrical barrel
  drawVerticalCylinder(ctx, cam, x0, z0, yBodyTop, yNeckTop, rBody, rBody, {
    bodyFill: pal.ink,
    bodyAlpha: 0.18,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.86,
    stroke: pal.ink,
    lw: 1.5,
    strokeAlpha: 0.96,
    drawTopCap: true,
    drawBotRing: true,
    sheenColor: pal.surface,
    sheenAlpha: 0.56,
  });

  // Signature Hamilton colored status/LED collar band
  const yBandTop = yBodyTop + headHeight * 0.21;
  const yBandBot = yBandTop + 0.05;
  const ledPulse = 0.65 + 0.35 * Math.sin(t * 2.6 + (kind === 'ph' ? 0 : 1.8));
  drawVerticalCylinder(ctx, cam, x0, z0, yBandTop, yBandBot, rBody + 0.004, rBody + 0.004, {
    bodyFill: accent,
    bodyAlpha: 0.44 + 0.22 * ledPulse,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.34,
    stroke: accent,
    lw: 1.4,
    strokeAlpha: 0.96,
    drawTopCap: true,
    drawBotRing: true,
  });

  drawLocalRing3D(ctx, cam, x0, yNeckTop - headHeight * 0.24, z0, rBody, {
    stroke: pal.ink2,
    lw: 0.9,
    strokeAlpha: 0.56,
    segs: 20,
  });

  // 4. Top bevel shoulder
  drawVerticalCylinder(ctx, cam, x0, z0, yBevelTop, yBodyTop, rBody * 0.72, rBody, {
    bodyFill: pal.ink,
    bodyAlpha: 0.24,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.84,
    stroke: pal.ink,
    lw: 1.35,
    strokeAlpha: 0.94,
    drawTopCap: true,
    drawBotRing: false,
  });

  // 5. VP8 / M12 top cable connector cap
  drawVerticalCylinder(ctx, cam, x0, z0, yConnTop, yBevelTop, rConn, rConn, {
    bodyFill: pal.ink,
    bodyAlpha: 0.26,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.84,
    stroke: pal.ink,
    lw: 1.35,
    strokeAlpha: 0.95,
    topCapFill: accent,
    topCapAlpha: 0.34,
    drawTopCap: true,
    drawBotRing: false,
    sheenColor: pal.surface,
    sheenAlpha: 0.45,
  });
  dot3D(ctx, cam, [x0, yConnTop, z0], accent, 2.2, 0.94);
}

/**
 * Draw the under-vessel bottom air sparging feed pipe, sterile inline 0.2µm gas filter,
 * directional flow chevron, animated incoming air/O2 pulses, and sanitary bottom flange.
 */
function drawBottomSpargeInlet(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  yBot: number,
  t: number,
) {
  const yPipe = yBot + 0.34;
  // Incoming horizontal sterile air/O2 line clearly visible below the flat cylindrical baseplate
  const xFeedStart = -0.78;
  const zFeed = 0.46;

  const feedPath: Vec3[] = [
    [xFeedStart, yPipe, zFeed],
    [0, yPipe, 0],
    [0, yBot, 0],
  ];

  for (let i = 0; i < feedPath.length - 1; i++) {
    seg3D(ctx, cam, feedPath[i], feedPath[i + 1], pal.ink, 4.0, 0.22);
    seg3D(ctx, cam, feedPath[i], feedPath[i + 1], pal.arc, 1.7, 0.9);
  }
  dot3D(ctx, cam, [0, yPipe, 0], pal.arc, 3.0, 0.94);

  // Flow direction chevron entering the bottom sterile filter
  const alongPipe = (u: number): Vec3 => [
    xFeedStart * (1 - u),
    yPipe,
    zFeed * (1 - u),
  ];
  const pArrowTip = proj(alongPipe(0.22), cam);
  const pArrowBase = proj(alongPipe(0.06), cam);
  const adx = pArrowTip.x - pArrowBase.x, ady = pArrowTip.y - pArrowBase.y;
  const alen = Math.hypot(adx, ady) || 1;
  const ux = adx / alen, uy = ady / alen;
  ctx.save();
  ctx.strokeStyle = pal.arc;
  ctx.lineWidth = 1.45;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(pArrowTip.x - ux * 5.5 - uy * 3.8, pArrowTip.y - uy * 5.5 + ux * 3.8);
  ctx.lineTo(pArrowTip.x, pArrowTip.y);
  ctx.lineTo(pArrowTip.x - ux * 5.5 + uy * 3.8, pArrowTip.y - uy * 5.5 - ux * 3.8);
  ctx.stroke();
  ctx.restore();

  // Inline 0.2µm sterile gas filter capsule along the exposed lower horizontal line
  const pF0 = proj(alongPipe(0.32), cam);
  const pF1 = proj(alongPipe(0.60), cam);
  const dx = pF1.x - pF0.x, dy = pF1.y - pF0.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * 5.8, ny = (dx / len) * 5.8;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pF0.x + nx, pF0.y + ny);
  ctx.lineTo(pF1.x + nx, pF1.y + ny);
  ctx.lineTo(pF1.x - nx, pF1.y - ny);
  ctx.lineTo(pF0.x - nx, pF0.y - ny);
  ctx.closePath();
  ctx.fillStyle = pal.surface;
  ctx.globalAlpha = 0.88;
  ctx.fill();
  ctx.fillStyle = pal.arc;
  ctx.globalAlpha = 0.18;
  ctx.fill();
  ctx.strokeStyle = pal.arc;
  ctx.lineWidth = 1.35;
  ctx.globalAlpha = 0.94;
  ctx.stroke();
  ctx.restore();

  // Animated incoming sparge air pulses marching along bottom feed -> UP into vessel
  const segLens: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < feedPath.length - 1; i++) {
    const a = feedPath[i], b = feedPath[i + 1];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    segLens.push(d);
    totalLen += d;
  }
  for (let pk = 0; pk < 5; pk++) {
    const target = ((t * 0.62 + pk / 5) % 1) * totalLen;
    let acc = 0;
    for (let i = 0; i < segLens.length; i++) {
      if (acc + segLens[i] >= target || i === segLens.length - 1) {
        const u = segLens[i] > 0 ? (target - acc) / segLens[i] : 0;
        const a = feedPath[i], b = feedPath[i + 1];
        const pt: Vec3 = [
          a[0] + (b[0] - a[0]) * u,
          a[1] + (b[1] - a[1]) * u,
          a[2] + (b[2] - a[2]) * u,
        ];
        dot3D(ctx, cam, pt, pal.arc, 3.2, 0.96);
        dot3D(ctx, cam, pt, pal.surface, 1.25, 0.92);
        break;
      }
      acc += segLens[i];
    }
  }

  // Sanitary bottom tri-clamp entry flange sealing into the flat bottom baseplate
  drawVerticalCylinder(ctx, cam, 0, 0, yBot - 0.02, yBot + 0.04, 0.125, 0.125, {
    bodyFill: pal.gold,
    bodyAlpha: 0.3,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.8,
    stroke: pal.gold,
    lw: 1.35,
    strokeAlpha: 0.94,
    drawTopCap: true,
    drawBotRing: true,
  });
}

/**
 * Draw the internal bottom-fed sintered micro-sparging stone (porous frit diffuser),
 * short bottom gas riser + compression ferrule, sintered surface pores, and narrow rising plume.
 */
function drawSpargingStone(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  yBotTop: number,
  yStoneCenter: number,
  t: number,
) {
  const rStone = 0.072;
  const yStoneBot = yStoneCenter + 0.036;
  const yStoneTop = yStoneCenter - 0.036;
  const yDomeTop = yStoneTop - 0.015;

  // Short stainless gas riser stem emerging straight from the flat baseplate bottom port
  drawVerticalCylinder(ctx, cam, 0, 0, yStoneBot + 0.012, yBotTop, 0.026, 0.028, {
    bodyFill: pal.arc,
    bodyAlpha: 0.30,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.72,
    stroke: pal.arc,
    lw: 1.25,
    strokeAlpha: 0.94,
    drawTopCap: false,
    drawBotRing: false,
  });

  // Machined gold/stainless ferrule collar seating the porous stone onto the riser
  drawVerticalCylinder(ctx, cam, 0, 0, yStoneBot - 0.008, yStoneBot + 0.018, 0.052, 0.054, {
    bodyFill: pal.gold,
    bodyAlpha: 0.36,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.80,
    stroke: pal.gold,
    lw: 1.2,
    strokeAlpha: 0.95,
    drawTopCap: true,
    drawBotRing: true,
  });

  // Soft upward aeration plume starting tight at the small stone and flaring into the lower impeller
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
  const pBL = proj([-rStone * 1.05 * cy, yStoneTop, rStone * 1.05 * sy], cam);
  const pBR = proj([rStone * 1.05 * cy, yStoneTop, -rStone * 1.05 * sy], cam);
  const pTL = proj([-0.29 * cy, yStoneTop - 0.24, 0.29 * sy], cam);
  const pTR = proj([0.29 * cy, yStoneTop - 0.24, -0.29 * sy], cam);
  const plumeGrad = ctx.createLinearGradient(0, pBL.y, 0, pTL.y);
  plumeGrad.addColorStop(0, pal.arc);
  plumeGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.fillStyle = plumeGrad;
  ctx.globalAlpha = 0.20;
  ctx.beginPath();
  ctx.moveTo(pBL.x, pBL.y);
  ctx.lineTo(pBR.x, pBR.y);
  ctx.lineTo(pTR.x, pTR.y);
  ctx.lineTo(pTL.x, pTL.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Compact sintered porous cylindrical sparging stone body
  drawVerticalCylinder(ctx, cam, 0, 0, yStoneTop, yStoneBot - 0.006, rStone, rStone, {
    bodyFill: pal.arc,
    bodyAlpha: 0.22,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.78,
    stroke: pal.ink,
    lw: 1.35,
    strokeAlpha: 0.94,
    drawTopCap: false,
    drawBotRing: true,
    sheenColor: pal.surface,
    sheenAlpha: 0.42,
  });

  // Slightly chamfered porous sintered frit cap on top of the stone
  drawVerticalCylinder(ctx, cam, 0, 0, yDomeTop, yStoneTop, rStone * 0.76, rStone, {
    bodyFill: pal.arc,
    bodyAlpha: 0.28,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.76,
    stroke: pal.arc,
    lw: 1.3,
    strokeAlpha: 0.95,
    topCapFill: pal.arc,
    topCapAlpha: 0.34,
    drawTopCap: true,
    drawBotRing: false,
  });

  // Sintered porous grain / micro-orifice pores shimmering across the stone surface
  const centerZ = proj([0, yStoneCenter, 0], cam).z;
  for (let p = 0; p < 16; p++) {
    const row = p % 3;
    const pa = (p / 16) * Math.PI * 2 + row * 0.7;
    const py = yStoneTop + 0.012 + row * 0.022;
    const px = Math.cos(pa) * (rStone * 0.96);
    const pz = Math.sin(pa) * (rStone * 0.96);
    if (proj([px, py, pz], cam).z <= centerZ + 0.02) {
      const pulse = 0.55 + 0.45 * Math.sin(t * 6.4 + p * 1.4);
      dot3D(ctx, cam, [px, py, pz], p % 2 === 0 ? pal.arc : pal.ink2, 1.05 + pulse * 0.45, 0.52 + pulse * 0.36);
    }
  }

  // Fine effervescent micro-streams jetting straight off the top of the sparging stone
  for (let j = 0; j < 7; j++) {
    const ja = (j / 7) * Math.PI * 2 + 0.2;
    const jr = j === 0 ? 0 : rStone * 0.58;
    const jx = Math.cos(ja) * jr;
    const jz = Math.sin(ja) * jr;
    const pulse = 0.5 + 0.5 * Math.sin(t * 7.0 + j * 1.7);
    seg3D(
      ctx,
      cam,
      [jx, yDomeTop - 0.004, jz],
      [jx * 1.18, yDomeTop - 0.045 - pulse * 0.032, jz * 1.18],
      pal.arc,
      0.9,
      0.28 + pulse * 0.28,
    );
  }
}

/** Draw a single crisp glassy rising sparged air bubble (scales cleanly from large primary to fine sheared micro-bubbles). */
function drawBubble(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  pos: Vec3,
  radiusPx: number,
  alpha: number,
) {
  const p = proj(pos, cam);
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, radiusPx, 0, Math.PI * 2);
  if (radiusPx < 1.35) {
    // Crisp fine micro-bubble after impeller blade breakup
    ctx.fillStyle = pal.arc;
    ctx.globalAlpha = alpha * 0.78;
    ctx.fill();
  } else {
    ctx.fillStyle = pal.arc;
    ctx.globalAlpha = alpha * 0.28;
    ctx.fill();
    ctx.strokeStyle = pal.arc;
    ctx.lineWidth = radiusPx >= 2.4 ? 1.2 : 1.0;
    ctx.globalAlpha = alpha * 0.92;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(p.x - radiusPx * 0.30, p.y - radiusPx * 0.30, radiusPx * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = pal.surface;
    ctx.globalAlpha = alpha * 0.9;
    ctx.fill();
  }
  ctx.restore();
}

export function drawBiotechScene(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  t: number,
) {
  // Balanced framing so the top-mounted agitator motor, cylindrical vessel & bottom sparger all breathe cleanly
  const bioCam: Camera3D = {
    ...cam,
    scale: cam.scale * 1.02,
    cy: cam.cy + 12,
  };

  const R = 0.58;
  const rFlange = R + 0.06;
  const rBotFlange = R + 0.05;
  const yHeadTop = -0.56;
  const yHeadBot = -0.48;
  const yLiq = -0.04;
  const yBotTop = 0.72;
  const yBot = 0.78;
  const ySparger = 0.62;

  // Base reference ring on stage floor
  drawDepthRing(ctx, bioCam, yBot + 0.38, 1.04, 48, pal.rule, 0.8);

  // Two generously spaced hero Hamilton probes (180° opposite at r = 0.44):
  // - Blue Hamilton DO sits wide left and Red Hamilton pH/Temp sits wide right at default yaw (0.52 rad),
  //   leaving the central mechanically coupled agitator motor & open spinning coupling unobstructed.
  const rProbe = 0.44;
  const aPH = -0.52;           // screen right (+0.44, 0) at default yaw
  const aDO = Math.PI - 0.52;  // screen left  (-0.44, 0) at default yaw
  const pHPos: [number, number] = [Math.cos(aPH) * rProbe, Math.sin(aPH) * rProbe];
  const doPos: [number, number] = [Math.cos(aDO) * rProbe, Math.sin(aDO) * rProbe];

  const cy = Math.cos(bioCam.yaw), sy = Math.sin(bioCam.yaw);
  const tx = R * cy, tz = -R * sy;

  // Live telemetry signals (computed up front so motion integrates cleanly with zero phase jitter)
  const temp = 32 + Math.sin(t * 0.42) * 0.15;
  const ph = 5.5 + Math.sin(t * 0.55 + 1.3) * 0.05;
  const doPct = 30 + Math.sin(t * 0.35 + 2.7) * 3;
  const rpm = 543 + Math.sin(t * 0.48 + 0.7) * 5;
  const airVvm = 1.2 + Math.sin(t * 0.38 + 2.1) * 0.1;

  // Exact time-integrals of normalized RPM and air flow so animation speed tracks readouts smoothly
  const spinT = t - (5 / (543 * 0.48)) * (Math.cos(t * 0.48 + 0.7) - Math.cos(0.7));
  const airT = t - (0.1 / (1.2 * 0.38)) * (Math.cos(t * 0.38 + 2.1) - Math.cos(2.1));
  const spin = spinT * 3.6;

  // --- 1. Under-vessel bottom air sparging inlet & sterile 0.2µm gas filter ---
  drawBottomSpargeInlet(ctx, bioCam, pal, yBot, airT);

  // --- 2. Machined flat bottom baseplate + cylindrical glass back tint & culture medium fill ---
  // Flat cylindrical stainless bottom flange closing the bottom of the glass cylinder
  drawVerticalCylinder(ctx, bioCam, 0, 0, yBotTop, yBot, rBotFlange, rBotFlange, {
    bodyFill: pal.gold,
    bodyAlpha: 0.16,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.78,
    stroke: pal.gold,
    lw: 1.45,
    strokeAlpha: 0.92,
    topCapFill: pal.surface,
    topCapAlpha: 0.52,
    drawTopCap: true,
    drawBotRing: true,
  });
  drawDepthRing(ctx, bioCam, yBot, rBotFlange, 48, pal.gold, 1.55);

  const pTopL = proj([-tx, yHeadBot, -tz], bioCam);
  const pTopR = proj([tx, yHeadBot, tz], bioCam);
  const pLiqL = proj([-tx, yLiq, -tz], bioCam);
  const pLiqR = proj([tx, yLiq, tz], bioCam);

  // Front half-ellipse arc at cylinder base (yBotTop) so glass & liquid fills hug the flat cylinder bottom
  const botArcPts: { x: number; y: number }[] = [];
  const arcSegs = 24;
  for (let i = 0; i <= arcSegs; i++) {
    const a = -bioCam.yaw - (i / arcSegs) * Math.PI;
    botArcPts.push(proj([Math.cos(a) * R, yBotTop, Math.sin(a) * R], bioCam));
  }

  const glassGrad = ctx.createLinearGradient(pTopL.x, pTopL.y, pTopR.x, pTopR.y);
  glassGrad.addColorStop(0, 'rgba(255,255,255,0.03)');
  glassGrad.addColorStop(0.22, 'rgba(255,255,255,0.12)');
  glassGrad.addColorStop(0.55, 'rgba(255,255,255,0.0)');
  glassGrad.addColorStop(1, 'rgba(255,255,255,0.04)');

  ctx.save();
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.moveTo(pTopL.x, pTopL.y);
  ctx.lineTo(pTopR.x, pTopR.y);
  botArcPts.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = pal.arc;
  ctx.globalAlpha = 0.085;
  ctx.beginPath();
  ctx.moveTo(pLiqL.x, pLiqL.y);
  ctx.lineTo(pLiqR.x, pLiqR.y);
  botArcPts.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // --- 3. Depth-sorted in-vessel internals (baffles, sparger, shaft/impellers, 2 probes, bubbles) ---
  interface DrawItem {
    z: number;
    draw: () => void;
  }
  const internals: DrawItem[] = [];

  // 3 sleek vertical stainless wall baffles
  for (let b = 0; b < 3; b++) {
    const ba = (b * Math.PI * 2) / 3 + 0.55;
    const rOut = R - 0.015;
    const rIn = R - 0.075;
    const bx = Math.cos(ba), bz = Math.sin(ba);
    internals.push({
      z: proj([bx * rOut, 0.34, bz * rOut], bioCam).z,
      draw: () => {
        poly3D(
          ctx,
          bioCam,
          [
            [bx * rIn, -0.02, bz * rIn],
            [bx * rOut, -0.02, bz * rOut],
            [bx * rOut, yBotTop - 0.04, bz * rOut],
            [bx * rIn, yBotTop - 0.04, bz * rIn],
          ],
          pal.ink,
          0.065,
          pal.rule,
          0.75,
        );
      },
    });
  }

  // Bottom-fed sintered micro-sparging stone sitting cleanly on the flat bottom plate
  internals.push({
    z: proj([0, ySparger, 0], bioCam).z + 0.01,
    draw: () => drawSpargingStone(ctx, bioCam, pal, yBotTop, ySparger, t),
  });

  // Central agitator shaft + dual spinning Rushton disc turbines (mechanically linked to top motor!)
  internals.push({
    z: proj([0, 0.34, 0], bioCam).z,
    draw: () => {
      drawVerticalCylinder(ctx, bioCam, 0, 0, yHeadBot, 0.53, 0.024, 0.024, {
        bodyFill: pal.gold,
        bodyAlpha: 0.48,
        surfaceTint: pal.surface,
        surfaceAlpha: 0.62,
        stroke: pal.gold,
        lw: 1.35,
        strokeAlpha: 0.95,
        drawTopCap: false,
        drawBotRing: true,
      });

      [0.19, 0.44].forEach((iy, lv) => {
        drawLocalRing3D(ctx, bioCam, 0, iy, 0, 0.12, {
          fill: pal.gold,
          fillAlpha: 0.16,
          stroke: pal.gold,
          lw: 1.15,
          strokeAlpha: 0.9,
          segs: 20,
        });
        for (let b = 0; b < 4; b++) {
          const ba = spin + (b * Math.PI) / 2 + lv * 0.48;
          const c = Math.cos(ba), s = Math.sin(ba);
          poly3D(
            ctx,
            bioCam,
            [
              [c * 0.105, iy - 0.046, s * 0.105],
              [c * 0.265, iy - 0.046, s * 0.265],
              [c * 0.265, iy + 0.046, s * 0.265],
              [c * 0.105, iy + 0.046, s * 0.105],
            ],
            pal.arc,
            0.22,
            pal.arc,
            1.25,
          );
        }
      });
    },
  });

  // Lower immersed shafts of Hamilton pH/Temp (red) and Hamilton VisiFerm DO (blue)
  internals.push({
    z: proj([pHPos[0], 0.14, pHPos[1]], bioCam).z,
    draw: () => drawHamiltonShaft(ctx, bioCam, pal, 'ph', pHPos[0], pHPos[1], yHeadBot, yLiq, 0.56, t),
  });
  internals.push({
    z: proj([doPos[0], 0.14, doPos[1]], bioCam).z,
    draw: () => drawHamiltonShaft(ctx, bioCam, pal, 'do', doPos[0], doPos[1], yHeadBot, yLiq, 0.51, t),
  });

  // --- 3-stage hydrodynamic bubble breakup across the dual Rushton agitator blades ---
  const yStoneEmit = ySparger - 0.044;
  const yImpLow = 0.44;
  const yImpHigh = 0.19;

  // Stage 1: Larger primary bubbles rising tightly from the sparging stone straight into the lower blades
  const primaryCount = 12;
  for (let k = 0; k < primaryCount; k++) {
    const seed = (k * 0.6180339887) % 1;
    const speed = 0.82 + (k % 3) * 0.10;
    const prog = (airT * speed + k / primaryCount) % 1;
    const by = yStoneEmit - prog * (yStoneEmit - (yImpLow + 0.015));

    const ang = seed * Math.PI * 2 + t * 0.65;
    const br = 0.016 + Math.sqrt(seed) * 0.056 + prog * 0.028;
    const bPos: Vec3 = [Math.cos(ang) * br, by, Math.sin(ang) * br];
    // Large primary bubble (2.6–3.6px) that compresses slightly right as it meets the lower blades
    const bRad = (2.6 + (k % 3) * 0.45) * (1 - Math.max(0, prog - 0.78) * 0.9);
    const fadeIn = Math.min(1, prog * 7);
    const fadeOut = Math.min(1, (1 - prog) * 5.5);
    const alpha = 0.92 * fadeIn * fadeOut;

    internals.push({
      z: proj(bPos, bioCam).z,
      draw: () => drawBubble(ctx, bioCam, pal, bPos, bRad, alpha),
    });
  }

  // Stage 2: Lower Rushton blades shear primary bubbles into smaller medium daughter bubbles flung radially outward
  const midCount = 28;
  for (let k = 0; k < midCount; k++) {
    const seed = ((k + 7) * 0.6180339887) % 1;
    const blade = k % 4;
    const speed = 0.56 + (k % 5) * 0.055;
    const prog = (airT * speed + k / midCount) % 1;
    // Slight Rushton radial-jet dip/pause right at the blade plane before curving upward
    const riseCurve = Math.pow(prog, 1.15);
    const by = yImpLow + Math.sin(prog * Math.PI) * 0.018 - riseCurve * (yImpLow - yImpHigh);

    // Spawned directly off the spinning lower blade tips (lv=1 offset 0.48), then carried in baffled swirl
    const birthSpin = (spinT - prog / speed) * 3.6;
    const baseAngle = birthSpin + (blade * Math.PI) / 2 + 0.48 + (seed - 0.5) * 0.42;
    const swirl = prog * 2.1;
    // Radial discharge jet flares quickly outward off the blade tips (0.14 -> 0.32..0.46)
    const jetOut = 1 - Math.exp(-prog * 5.2);
    const br = Math.min(R - 0.08, 0.14 + jetOut * (0.18 + seed * 0.16));
    const bPos: Vec3 = [Math.cos(baseAngle + swirl) * br, by, Math.sin(baseAngle + swirl) * br];

    // Noticeably broken down compared to primary bubbles (1.45–2.0px)
    const bRad = 1.45 + (k % 3) * 0.26 - prog * 0.20;
    const fadeIn = Math.min(1, prog * 8);
    const fadeOut = Math.min(1, (1 - prog) * 5);
    const alpha = 0.86 * fadeIn * fadeOut;

    internals.push({
      z: proj(bPos, bioCam).z,
      draw: () => drawBubble(ctx, bioCam, pal, bPos, bRad, alpha),
    });
  }

  // Stage 3: Upper Rushton blades shear bubbles a second time into a fine micro-bubble mist rising to the meniscus
  const fineCount = 44;
  for (let k = 0; k < fineCount; k++) {
    const seed = ((k + 19) * 0.6180339887) % 1;
    const blade = k % 4;
    const speed = 0.44 + (k % 6) * 0.045;
    const prog = (airT * speed + k / fineCount) % 1;
    const by = yImpHigh - prog * (yImpHigh - (yLiq + 0.015));

    const birthSpin = (spinT - prog / speed) * 3.6;
    const baseAngle = birthSpin + (blade * Math.PI) / 2 + (seed - 0.5) * 0.85;
    const swirl = prog * 2.4;
    const jetOut = 1 - Math.exp(-prog * 4.5);
    const wobble = Math.sin(t * 4.4 + k * 2.1) * 0.022;
    const br = Math.min(R - 0.07, 0.13 + jetOut * (0.15 + seed * 0.24) + wobble);
    const bPos: Vec3 = [Math.cos(baseAngle + swirl) * br, by, Math.sin(baseAngle + swirl) * br];

    // Fine sheared micro-bubbles (0.85–1.25px) filling the upper broth
    const bRad = 0.85 + (k % 4) * 0.13;
    const fadeIn = Math.min(1, prog * 7);
    const fadeOut = Math.min(1, (1 - prog) * 6);
    const alpha = 0.84 * fadeIn * fadeOut;

    internals.push({
      z: proj(bPos, bioCam).z,
      draw: () => drawBubble(ctx, bioCam, pal, bPos, bRad, alpha),
    });
  }

  internals.sort((a, b) => b.z - a.z);
  internals.forEach((item) => item.draw());

  // --- 4. Front borosilicate straight cylindrical walls & aerated liquid meniscus ---
  seg3D(ctx, bioCam, [-tx, yHeadBot, -tz], [-tx, yBotTop, -tz], pal.ink, 1.65, 0.92);
  seg3D(ctx, bioCam, [tx, yHeadBot, tz], [tx, yBotTop, tz], pal.ink, 1.65, 0.92);
  seg3D(ctx, bioCam, [-tx * 0.68, yHeadBot + 0.06, -tz * 0.68], [-tx * 0.68, yBotTop - 0.05, -tz * 0.68], pal.arc, 1.0, 0.24);

  // Crisp bottom cylinder-to-baseplate ring
  drawDepthRing(ctx, bioCam, yBotTop, R, 48, pal.ink, 1.45);

  drawLocalRing3D(ctx, bioCam, 0, yLiq, 0, R, {
    fill: pal.arc,
    fillAlpha: 0.065,
    stroke: null,
    segs: 36,
  });
  drawDepthRing(ctx, bioCam, yLiq, R, 48, pal.arc, 1.8);

  for (let m = 0; m < 3; m++) {
    const mp = (t * 0.55 + m * 0.333) % 1;
    const ma = m * 2.2 + 0.6;
    const mr = 0.24 + (m % 2) * 0.085;
    drawLocalRing3D(ctx, bioCam, Math.cos(ma) * mr, yLiq, Math.sin(ma) * mr, 0.02 + mp * 0.055, {
      stroke: pal.arc,
      lw: 0.95,
      strokeAlpha: (1 - mp) * 0.52,
      segs: 12,
    });
  }

  // --- 5. Machined stainless headplate flange + perimeter clamp studs ---
  drawLocalRing3D(ctx, bioCam, 0, yHeadBot, 0, rFlange, {
    fill: pal.surface,
    fillAlpha: 0.44,
    stroke: pal.ink,
    lw: 1.4,
    strokeAlpha: 0.9,
    segs: 44,
  });
  drawVerticalCylinder(ctx, bioCam, 0, 0, yHeadTop, yHeadBot, rFlange, rFlange, {
    bodyFill: pal.gold,
    bodyAlpha: 0.14,
    surfaceTint: pal.surface,
    surfaceAlpha: 0.58,
    stroke: pal.gold,
    lw: 1.6,
    strokeAlpha: 0.92,
    topCapFill: pal.surface,
    topCapAlpha: 0.64,
    drawTopCap: true,
    drawBotRing: false,
  });
  drawDepthRing(ctx, bioCam, yHeadTop, rFlange, 48, pal.gold, 1.75);
  drawDepthRing(ctx, bioCam, yHeadTop, R - 0.02, 36, pal.rule, 0.8);

  for (let b = 0; b < 6; b++) {
    const ba = (b / 6) * Math.PI * 2 + 0.45;
    dot3D(
      ctx,
      bioCam,
      [Math.cos(ba) * (R + 0.036), yHeadTop - 0.008, Math.sin(ba) * (R + 0.036)],
      pal.gold,
      2.3,
      0.86,
    );
  }

  // --- 6. Depth-sorted above-headplate assemblies (Mechanically Coupled Motor + 2 Hamilton Arc heads) ---
  const tops: DrawItem[] = [
    {
      z: proj([0, yHeadTop - 0.34, 0], bioCam).z,
      draw: () => drawAgitatorMotorAssembly(ctx, bioCam, pal, yHeadTop, spin),
    },
    {
      z: proj([pHPos[0], yHeadTop - 0.22, pHPos[1]], bioCam).z,
      draw: () => drawHamiltonArcHead(ctx, bioCam, pal, 'ph', pHPos[0], pHPos[1], yHeadTop, 0.22, t),
    },
    {
      z: proj([doPos[0], yHeadTop - 0.20, doPos[1]], bioCam).z,
      draw: () => drawHamiltonArcHead(ctx, bioCam, pal, 'do', doPos[0], doPos[1], yHeadTop, 0.20, t),
    },
  ];

  tops.sort((a, b) => b.z - a.z);
  tops.forEach((item) => item.draw());

  // --- 7. Well-spaced 4-corner engineering callouts ---
  // Dynamically keep each probe's callout on the side where that probe sits so
  // leader lines never cross each other or cut across the vessel when orbiting 360°.
  const pHAnchor: Vec3 = [pHPos[0], 0.30, pHPos[1]];
  const doAnchor: Vec3 = [doPos[0], 0.28, doPos[1]];
  const pHOnRight = proj(pHAnchor, bioCam).x >= proj(doAnchor, bioCam).x;

  // Top-right: mechanically coupled agitator motor with live RPM reading
  drawMarginCallout(
    ctx,
    bioCam,
    pal,
    [0, yHeadTop - 0.44, 0],
    'right',
    0.15,
    'AGITATOR MOTOR',
    `${Math.round(rpm)} RPM`,
    pal.gold,
  );

  // Mid-left & mid-right: pH/Temp (red probe) and DO (blue probe) with live online readings
  const phTempSub = `${ph.toFixed(2)} pH · ${temp.toFixed(2)} °C`;
  const doSub = `${doPct.toFixed(1)}% O₂`;

  const leftProbe = pHOnRight
    ? { pos: doAnchor, label: 'DISSOLVED OXYGEN', sub: doSub, accent: pal.arc }
    : { pos: pHAnchor, label: 'pH / TEMPERATURE', sub: phTempSub, accent: pal.red };
  const rightProbe = pHOnRight
    ? { pos: pHAnchor, label: 'pH / TEMPERATURE', sub: phTempSub, accent: pal.red }
    : { pos: doAnchor, label: 'DISSOLVED OXYGEN', sub: doSub, accent: pal.arc };

  drawMarginCallout(
    ctx,
    bioCam,
    pal,
    leftProbe.pos,
    'left',
    0.42,
    leftProbe.label,
    leftProbe.sub,
    leftProbe.accent,
  );
  drawMarginCallout(
    ctx,
    bioCam,
    pal,
    rightProbe.pos,
    'right',
    0.60,
    rightProbe.label,
    rightProbe.sub,
    rightProbe.accent,
  );

  // Bottom-left: sintered micro-sparging stone with live air flow reading
  drawMarginCallout(
    ctx,
    bioCam,
    pal,
    [0, ySparger, 0],
    'left',
    0.84,
    'AIR SPARGING',
    `${airVvm.toFixed(2)} VVM`,
    pal.arc,
  );
}
