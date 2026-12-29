import type { ThemePalette } from '../../../lib/canvas';
import {
  type Camera3D,
  type Vec3,
  dot3D,
  drawBox3D,
  drawMarginCallout,
  drawOrthogonalBus,
  poly3D,
  proj,
  rotX,
  seg3D,
} from '../../../lib/math3d';

/**
 * 3D Factory Floor + 90° Orthogonal Fieldbuses + Elevated SCADA/HMI Console:
 * - Bay 01: Stainless process tank skid + PLC drop box (PROFINET)
 * - Bay 02: Motorized conveyor line with gliding workpieces + VFD (CAN)
 * - Bay 03: Cycling gantry press workcell + floor PLC cabinet (Modbus)
 * - Strict 90° dual TX/RX cable trays and vertical risers into SCADA console
 */
export function drawSoftwareScene(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  t: number,
) {
  const fCam: Camera3D = { ...cam, scale: cam.scale * 0.96 };

  // 1. Elevated Control Room SCADA / HMI Console
  const scrY = -0.60, tilt = -0.15;
  const mapScr = (u: number, v: number, zOff = 0): Vec3 => {
    const r = rotX([u * 0.88, v * 0.41, zOff], tilt);
    return [r[0], r[1] + scrY, r[2] - 0.22];
  };

  const scrFrame = [mapScr(-1, -1), mapScr(1, -1), mapScr(1, 1), mapScr(-1, 1)];
  const scrBack = [mapScr(-1, -1, 0.08), mapScr(1, -1, 0.08), mapScr(1, 1, 0.08), mapScr(-1, 1, 0.08)];
  poly3D(ctx, fCam, scrBack, pal.ink, 0.03, pal.rule, 0.85);
  for (let i = 0; i < 4; i++) seg3D(ctx, fCam, scrBack[i], scrFrame[i], pal.gold, 0.95, 0.65);
  poly3D(ctx, fCam, scrFrame, pal.arc, 0.055, pal.ink, 1.5);

  seg3D(ctx, fCam, mapScr(-0.92, -0.72), mapScr(0.92, -0.72), pal.rule, 0.8, 0.75);
  seg3D(ctx, fCam, mapScr(-0.14, -0.72), mapScr(-0.14, 0.88), pal.rule, 0.8, 0.75);
  [-0.78, -0.64, -0.50].forEach((ux, i) => {
    dot3D(ctx, fCam, mapScr(ux, -0.84, -0.01), i === 0 ? pal.arc : i === 1 ? pal.gold : pal.red, 2.3, 0.95);
  });

  // Mini P&ID mimic on left of SCADA screen
  poly3D(ctx, fCam, [mapScr(-0.84, -0.42), mapScr(-0.62, -0.42), mapScr(-0.62, 0.28), mapScr(-0.84, 0.28)], pal.arc, 0.20, pal.ink, 1.0);
  seg3D(ctx, fCam, mapScr(-0.62, 0.04), mapScr(-0.24, 0.04), pal.gold, 1.4, 0.9);
  dot3D(ctx, fCam, mapScr(-0.62 + ((t * 0.5) % 1) * 0.38, 0.04), pal.arc, 2.5, 1);
  poly3D(ctx, fCam, [mapScr(-0.84, 0.48), mapScr(-0.24, 0.48), mapScr(-0.24, 0.70), mapScr(-0.84, 0.70)], pal.gold, 0.14, pal.gold, 0.9);

  // Dual live scrolling trends on right of SCADA screen
  [pal.arc, pal.gold].forEach((col, cIdx) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = cIdx === 0 ? 1.65 : 1.25;
    ctx.beginPath();
    for (let i = 0; i <= 26; i++) {
      const u = -0.04 + (i / 26) * 0.92;
      const v = (cIdx === 0 ? -0.14 : 0.28) + Math.sin(i * 0.46 + t * (2.8 - cIdx * 0.8)) * 0.20;
      const p = proj(mapScr(u, v, -0.01), fCam);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  });

  // 2. Factory Floor Slab & 3 Bay Zones
  const flY = 0.86;
  const flX = 1.28, flZMin = -0.34, flZMax = 0.82;
  poly3D(ctx, fCam, [
    [-flX, flY, flZMin], [flX, flY, flZMin],
    [flX, flY, flZMax], [-flX, flY, flZMax],
  ], pal.ink, 0.035, pal.rule, 1.0);

  [-0.44, 0.44].forEach((gx) => seg3D(ctx, fCam, [gx, flY, flZMin], [gx, flY, flZMax], pal.rule, 0.7, 0.6));
  [0.14, 0.64].forEach((gz) => seg3D(ctx, fCam, [-flX, flY, gz], [flX, flY, gz], pal.rule, 0.7, 0.55));

  // Bay 01 (Left): Process Tank Skid + PLC Box
  const s1X = -0.84, s1Z = 0.40;
  drawBox3D(ctx, fCam, pal, s1X, flY - 0.03, s1Z, 0.28, 0.03, 0.20, pal.gold, 0.14);
  const tR = 0.13, tTx = tR * Math.cos(fCam.yaw), tTz = -tR * Math.sin(fCam.yaw), tX = s1X - 0.07;
  seg3D(ctx, fCam, [tX - tTx, flY - 0.50, s1Z - tTz], [tX - tTx, flY - 0.06, s1Z - tTz], pal.ink, 1.3, 0.9);
  seg3D(ctx, fCam, [tX + tTx, flY - 0.50, s1Z + tTz], [tX + tTx, flY - 0.06, s1Z + tTz], pal.ink, 1.3, 0.9);
  for (const ry of [flY - 0.50, flY - 0.24, flY - 0.06]) {
    const ringPts: Vec3[] = [];
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      ringPts.push([tX + Math.cos(a) * tR, ry, s1Z + Math.sin(a) * tR]);
    }
    poly3D(ctx, fCam, ringPts, ry === flY - 0.24 ? pal.arc : null, 0.22, ry === flY - 0.24 ? pal.arc : pal.ink, 1.1);
  }
  drawBox3D(ctx, fCam, pal, s1X + 0.16, flY - 0.15, s1Z, 0.08, 0.09, 0.08, pal.arc, 0.22);
  dot3D(ctx, fCam, [s1X + 0.16, flY - 0.18, s1Z + 0.08], pal.arc, 2.2, 1);

  // Bay 02 (Center): Motorized Conveyor Line + Gliding Crates + VFD
  const s2X = 0.0, s2Z = 0.42, beltY = flY - 0.22;
  [[-0.28, -0.10], [0.28, -0.10], [-0.28, 0.10], [0.28, 0.10]].forEach(([lx, lz]) => {
    seg3D(ctx, fCam, [s2X + lx, flY, s2Z + lz], [s2X + lx, beltY, s2Z + lz], pal.ink, 1.15, 0.75);
  });
  drawBox3D(ctx, fCam, pal, s2X, beltY, s2Z, 0.34, 0.032, 0.13, pal.gold, 0.15);
  for (let c = 0; c < 3; c++) {
    const bx = s2X - 0.25 + ((t * 0.28 + c / 3) % 1) * 0.50;
    drawBox3D(ctx, fCam, pal, bx, beltY - 0.085, s2Z, 0.055, 0.052, 0.065, c === 1 ? pal.arc : pal.gold, 0.26);
  }
  drawBox3D(ctx, fCam, pal, s2X, flY - 0.09, s2Z - 0.17, 0.10, 0.08, 0.06, pal.gold, 0.22);

  // Bay 03 (Right): Cycling Gantry Press + Floor PLC Cabinet
  const s3X = 0.84, s3Z = 0.40;
  drawBox3D(ctx, fCam, pal, s3X - 0.06, flY - 0.05, s3Z, 0.18, 0.05, 0.16, pal.ink, 0.10);
  seg3D(ctx, fCam, [s3X - 0.18, flY - 0.10, s3Z], [s3X - 0.18, flY - 0.52, s3Z], pal.ink, 1.5, 0.9);
  seg3D(ctx, fCam, [s3X + 0.06, flY - 0.10, s3Z], [s3X + 0.06, flY - 0.52, s3Z], pal.ink, 1.5, 0.9);
  drawBox3D(ctx, fCam, pal, s3X - 0.06, flY - 0.54, s3Z, 0.16, 0.035, 0.09, pal.gold, 0.20);
  const stroke = (Math.sin(t * 2.2) * 0.5 + 0.5) * 0.18;
  seg3D(ctx, fCam, [s3X - 0.06, flY - 0.50, s3Z], [s3X - 0.06, flY - 0.34 + stroke, s3Z], pal.red, 2.0, 0.95);
  drawBox3D(ctx, fCam, pal, s3X - 0.06, flY - 0.31 + stroke, s3Z, 0.09, 0.03, 0.07, pal.red, 0.28);
  drawBox3D(ctx, fCam, pal, s3X + 0.20, flY - 0.21, s3Z - 0.02, 0.08, 0.21, 0.10, pal.red, 0.14);
  dot3D(ctx, fCam, [s3X + 0.20, flY - 0.34, s3Z + 0.08], Math.floor(t * 4) % 2 === 0 ? pal.arc : pal.gold, 2.2, 1);
  dot3D(ctx, fCam, [s3X + 0.20, flY - 0.27, s3Z + 0.08], pal.red, 2.0, 0.9);

  // 3. Strict 90° Orthogonal Fieldbus Cable Tray & Vertical Risers
  const busY = flY - 0.015, txZ = -0.10, rxZ = -0.01, bridgeY = 0.24;
  const portBot = mapScr(0, 1.0, 0.04);
  const scadaY = portBot[1], scadaZ = portBot[2];

  seg3D(ctx, fCam, [-1.04, busY, txZ], [1.04, busY, txZ], pal.arc, 1.5, 0.65);
  seg3D(ctx, fCam, [-1.04, busY, rxZ], [1.04, busY, rxZ], pal.gold, 1.5, 0.65);
  [[-1.04, txZ], [1.04, txZ], [-1.04, rxZ], [1.04, rxZ]].forEach(([x, z]) => {
    dot3D(ctx, fCam, [x, busY, z], pal.ink, 2.3, 0.85);
  });

  const stations = [
    { x: s1X + 0.16, z: s1Z - 0.08, txPortX: -0.34, rxPortX: -0.22, dnCol: pal.gold },
    { x: s2X,        z: s2Z - 0.23, txPortX: -0.05, rxPortX:  0.07, dnCol: pal.gold },
    { x: s3X + 0.20, z: s3Z - 0.12, txPortX:  0.24, rxPortX:  0.36, dnCol: pal.red },
  ];

  stations.forEach((st, idx) => {
    const upPath: Vec3[] = [
      [st.x - 0.03, busY, st.z],
      [st.x - 0.03, busY, txZ],
      [st.txPortX, busY, txZ],
      [st.txPortX, bridgeY, txZ],
      [st.txPortX, bridgeY, scadaZ],
      [st.txPortX, scadaY, scadaZ],
    ];
    drawOrthogonalBus(ctx, fCam, upPath, t, pal.arc, 1.15, 0.56, pal.arc, 2, 0.34, idx * 0.29);

    const dnPath: Vec3[] = [
      [st.rxPortX, scadaY, scadaZ],
      [st.rxPortX, bridgeY + 0.09, scadaZ],
      [st.rxPortX, bridgeY + 0.09, rxZ],
      [st.rxPortX, busY, rxZ],
      [st.x + 0.03, busY, rxZ],
      [st.x + 0.03, busY, st.z],
    ];
    drawOrthogonalBus(ctx, fCam, dnPath, t, pal.gold, 1.05, 0.50, st.dnCol, 2, 0.28, idx * 0.37);
  });

  drawMarginCallout(ctx, fCam, pal, mapScr(-0.88, -0.32), 'left', 0.16, 'SCADA / HMI', 'Piccolo OS · control room', pal.arc);
  drawMarginCallout(ctx, fCam, pal, [-0.34, 0.44, txZ], 'left', 0.52, 'TELEMETRY ↑', 'Floor → SCADA · MQTT', pal.arc);
  drawMarginCallout(ctx, fCam, pal, [0.36, 0.40, rxZ], 'right', 0.39, 'COMMANDS ↓', 'SCADA → PLC · setpoints', pal.gold);
  drawMarginCallout(ctx, fCam, pal, [s3X + 0.20, flY - 0.18, s3Z], 'right', 0.78, 'FACTORY FLOOR', 'PROFINET · CAN · Modbus', pal.red);
}
