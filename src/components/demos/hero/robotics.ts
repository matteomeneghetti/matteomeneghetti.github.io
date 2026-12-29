import { MONO_FONT, type ThemePalette } from '../../../lib/canvas';
import {
  type Camera3D,
  type Vec3,
  addV,
  crossV,
  dot3D,
  drawDepthRing,
  drawMarginCallout,
  normV,
  poly3D,
  proj,
  rotY,
  rotZ,
  scaleV,
  seg3D,
  subV,
} from '../../../lib/math3d';

/**
 * 6-DOF Articulated Robotic Arm scene:
 * - Real 3D forward-kinematics chain (J1–J6) with precision harmonic-drive drums
 * - Live Forward Kinematics TCP pose, Inverse Kinematics, System Dynamics torque
 * - 6 live bidirectional joint-angle bars (J1–J6) along the bottom edge
 */

function drawJointDrum(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  center: Vec3,
  axis: Vec3,
  rad: number,
  halfLen: number,
  rotAngle: number,
  accent: string,
) {
  const u = normV(axis);
  const ref: Vec3 = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const v1 = normV(crossV(u, ref));
  const v2 = normV(crossV(u, v1));
  const segs = 20;
  const rA: Vec3[] = [], rB: Vec3[] = [], rIn: Vec3[] = [];

  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const off = addV(scaleV(v1, Math.cos(a) * rad), scaleV(v2, Math.sin(a) * rad));
    const offIn = addV(scaleV(v1, Math.cos(a) * rad * 0.56), scaleV(v2, Math.sin(a) * rad * 0.56));
    rA.push(addV(addV(center, scaleV(u, halfLen)), off));
    rB.push(addV(addV(center, scaleV(u, -halfLen)), off));
    rIn.push(addV(addV(center, scaleV(u, halfLen + 0.01)), offIn));
  }

  poly3D(ctx, cam, rA, accent, 0.14, pal.ink, 1.3);
  poly3D(ctx, cam, rIn, pal.gold, 0.18, pal.gold, 1.1);
  poly3D(ctx, cam, rB, null, 0, pal.ink, 0.85);
  for (let i = 0; i < segs; i += 5) seg3D(ctx, cam, rA[i], rB[i], pal.ink, 0.8, 0.5);

  const capC = addV(center, scaleV(u, halfLen + 0.012));
  const tickPt = addV(capC, addV(scaleV(v1, Math.cos(rotAngle) * rad * 0.82), scaleV(v2, Math.sin(rotAngle) * rad * 0.82)));
  seg3D(ctx, cam, capC, tickPt, accent, 1.55, 0.95);
  dot3D(ctx, cam, capC, accent, 2.4, 1);
}

function drawSculptedLink(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  a: Vec3,
  b: Vec3,
  rA: number,
  rB: number,
  accent: string,
) {
  const d = normV(subV(b, a));
  const ref: Vec3 = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const v1 = normV(crossV(d, ref));
  const v2 = normV(crossV(d, v1));
  const sides = 6;
  const cA: Vec3[] = [], cB: Vec3[] = [];

  for (let i = 0; i < sides; i++) {
    const ang = (i / sides) * Math.PI * 2 + Math.PI / 6;
    cA.push(addV(a, addV(scaleV(v1, Math.cos(ang) * rA), scaleV(v2, Math.sin(ang) * rA))));
    cB.push(addV(b, addV(scaleV(v1, Math.cos(ang) * rB), scaleV(v2, Math.sin(ang) * rB))));
  }

  poly3D(ctx, cam, [cA[0], cB[0], cB[1], cA[1]], pal.ink, 0.06, null, 0);
  poly3D(ctx, cam, [cA[1], cB[1], cB[2], cA[2]], accent, 0.07, null, 0);
  for (let i = 0; i < sides; i++) {
    seg3D(ctx, cam, cA[i], cB[i], pal.ink, i % 2 === 0 ? 1.3 : 0.85, i % 2 === 0 ? 0.9 : 0.45);
  }

  const mid = addV(scaleV(a, 0.5), scaleV(b, 0.5));
  const rM = (rA + rB) * 0.52;
  const ringM: Vec3[] = [];
  for (let i = 0; i < sides; i++) {
    const ang = (i / sides) * Math.PI * 2 + Math.PI / 6;
    ringM.push(addV(mid, addV(scaleV(v1, Math.cos(ang) * rM), scaleV(v2, Math.sin(ang) * rM))));
  }
  poly3D(ctx, cam, ringM, null, 0, pal.gold, 1.05);
}

export function drawRoboticsScene(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  t: number,
  trail: Vec3[],
) {
  const rCam: Camera3D = { ...cam, cy: cam.cy + 2, scale: cam.scale * 1.16 };
  const floorY = 0.82;
  drawDepthRing(ctx, rCam, floorY, 1.02, 48, pal.rule, 0.85);
  drawDepthRing(ctx, rCam, floorY, 0.44, 32, pal.gold, 1.25);

  // Smooth 6-DOF joint angles (radians)
  const q1 = Math.sin(t * 0.62) * 1.15;
  const q2 = -0.30 + Math.sin(t * 0.92) * 0.42;
  const q3 = 0.82 + Math.cos(t * 0.92) * 0.45;
  const q4 = Math.sin(t * 1.35) * 1.05;
  const q5 = 0.35 + Math.sin(t * 1.15 + 1.0) * 0.58;
  const q6 = Math.sin(t * 1.55 + 0.5) * 1.35;

  // Forward kinematics chain
  const p1: Vec3 = [0, floorY - 0.34, 0];
  const vUpper = rotY(rotZ([0, -0.82, 0], q2), q1);
  const p2 = addV(p1, vUpper);
  const vFore = rotY(rotZ([0, -0.70, 0], q2 + q3), q1);
  const p3 = addV(p2, vFore);
  const vTool = rotY(rotZ(rotY(rotZ([0, -0.32, 0], q5), q4), q2 + q3), q1);
  const p4 = addV(p3, vTool);

  trail.push(p4);
  if (trail.length > 72) trail.shift();
  for (let i = 1; i < trail.length; i++) {
    seg3D(ctx, rCam, trail[i - 1], trail[i], pal.arc, 1.45, (i / trail.length) * 0.65);
  }

  // Base pedestal (J1) + shoulder (J2) + upper arm
  drawJointDrum(ctx, rCam, pal, [0, floorY - 0.12, 0], [0, 1, 0], 0.32, 0.12, q1, pal.gold);
  drawSculptedLink(ctx, rCam, pal, [0, floorY - 0.24, 0], p1, 0.16, 0.135, pal.arc);

  const pitchAxis = rotY([0, 0, 1], q1);
  drawJointDrum(ctx, rCam, pal, p1, pitchAxis, 0.18, 0.13, q2, pal.arc);
  drawSculptedLink(ctx, rCam, pal, p1, p2, 0.115, 0.092, pal.arc);

  // Flexible dress-pack cable loop over elbow
  const cableMid = addV(addV(scaleV(p1, 0.45), scaleV(p2, 0.55)), rotY([0.16, -0.14, 0.15], q1));
  const pC1 = proj(p1, rCam), pCM = proj(cableMid, rCam), pC2 = proj(p2, rCam);
  ctx.strokeStyle = pal.gold;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(pC1.x, pC1.y);
  ctx.quadraticCurveTo(pCM.x, pCM.y, pC2.x, pC2.y);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Elbow (J3) + roll collar (J4) + wrist (J5) + tool flange (J6)
  drawJointDrum(ctx, rCam, pal, p2, pitchAxis, 0.155, 0.115, q3, pal.arc);
  const pMidFore = addV(p2, scaleV(vFore, 0.54));
  drawSculptedLink(ctx, rCam, pal, p2, pMidFore, 0.092, 0.082, pal.arc);
  drawJointDrum(ctx, rCam, pal, pMidFore, normV(vFore), 0.108, 0.052, q4, pal.arc);
  drawSculptedLink(ctx, rCam, pal, pMidFore, p3, 0.080, 0.068, pal.arc);

  const wristAxis = rotY(rotZ(rotY([0, 0, 1], q4), q2 + q3), q1);
  drawJointDrum(ctx, rCam, pal, p3, wristAxis, 0.118, 0.082, q5, pal.red);
  drawSculptedLink(ctx, rCam, pal, p3, p4, 0.055, 0.048, pal.red);
  drawJointDrum(ctx, rCam, pal, p4, normV(vTool), 0.085, 0.032, q6, pal.red);

  // Parallel 2-finger gripper
  const gripOpen = 0.066 + (Math.sin(t * 2.1) * 0.5 + 0.5) * 0.070;
  const toolDir = normV(vTool);
  const gSide1 = normV(crossV(toolDir, wristAxis));
  const gSide2 = normV(crossV(toolDir, gSide1));
  const gripDir = addV(scaleV(gSide1, Math.cos(q6)), scaleV(gSide2, Math.sin(q6)));

  seg3D(ctx, rCam, addV(p4, scaleV(gripDir, -0.14)), addV(p4, scaleV(gripDir, 0.14)), pal.gold, 2.1, 0.95);
  [-1, 1].forEach((sgn) => {
    const baseF = addV(p4, scaleV(gripDir, sgn * gripOpen));
    const midF = addV(baseF, scaleV(toolDir, 0.11));
    const tipF = addV(addV(midF, scaleV(toolDir, 0.082)), scaleV(gripDir, -sgn * 0.024));
    seg3D(ctx, rCam, baseF, midF, pal.ink, 2.0, 0.95);
    seg3D(ctx, rCam, midF, tipF, pal.arc, 2.0, 1.0);
    dot3D(ctx, rCam, tipF, pal.red, 2.4, 1);
  });

  // Live FK pose (mm) + gravity/inertial shoulder torque τ₂ (Nm)
  const fkX = Math.round(p4[0] * 380);
  const fkY = Math.round(p4[2] * 380);
  const fkZ = Math.round((floorY - p4[1]) * 380);
  const fmt = (v: number) => `${v >= 0 ? '+' : ''}${v}`;
  const poseStr = `x:${fmt(fkX)} y:${fmt(fkY)} z:${fkZ} mm`;
  const q2dd = -0.42 * 0.92 * 0.92 * Math.sin(t * 0.92);
  const tau2 = Math.abs(11.8 * Math.sin(q2) + 5.6 * Math.sin(q2 + q3) + 1.8 * q2dd);

  drawMarginCallout(ctx, rCam, pal, p4, 'left', 0.16, 'FORWARD KINEMATICS', poseStr, pal.arc);
  drawMarginCallout(ctx, rCam, pal, p1, 'left', 0.58, 'SYSTEM DYNAMICS', `M(q)q̈+g(q) · τ₂ ${tau2.toFixed(1)} Nm`, pal.gold);
  drawMarginCallout(ctx, rCam, pal, p3, 'right', 0.19, 'INVERSE KINEMATICS', '6-DOF trajectory solver', pal.arc);
  drawMarginCallout(ctx, rCam, pal, p2, 'right', 0.60, 'FORCE & IMPEDANCE', '1 kHz closed-loop torque', pal.red);

  // 6 Bidirectional Joint-Angle Bars (J1–J6)
  const joints = [
    { id: 'J1', val: q1, max: 1.5, col: pal.gold },
    { id: 'J2', val: q2, max: 1.2, col: pal.arc },
    { id: 'J3', val: q3, max: 1.5, col: pal.arc },
    { id: 'J4', val: q4, max: 1.5, col: pal.arc },
    { id: 'J5', val: q5, max: 1.2, col: pal.red },
    { id: 'J6', val: q6, max: 1.6, col: pal.red },
  ];
  const pad = 14, gap = cam.w < 440 ? 8 : 14;
  const barW = (cam.w - pad * 2 - gap * 5) / 6;
  const barY = cam.h - 16;

  joints.forEach((j, idx) => {
    const bx = pad + idx * (barW + gap);
    const centerX = bx + barW * 0.5;
    const degVal = Math.round((j.val * 180) / Math.PI);

    ctx.font = `600 11px ${MONO_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.ink;
    ctx.fillText(j.id, bx, barY - 7);

    if (barW >= 54) {
      ctx.font = `11px ${MONO_FONT}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = pal.ink3;
      ctx.fillText(`${degVal >= 0 ? '+' : ''}${degVal}°`, bx + barW, barY - 7);
    }

    ctx.fillStyle = pal.rule;
    ctx.fillRect(bx, barY, barW, 3.5);
    ctx.fillStyle = pal.ink3;
    ctx.fillRect(centerX - 0.5, barY - 2, 1, 7.5);

    const norm = Math.max(-1, Math.min(1, j.val / j.max));
    const fillW = norm * (barW * 0.5);
    ctx.fillStyle = j.col;
    if (fillW >= 0) ctx.fillRect(centerX, barY, fillW, 3.5);
    else ctx.fillRect(centerX + fillW, barY, -fillW, 3.5);
  });
}
