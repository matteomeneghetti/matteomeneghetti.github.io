import { MONO_FONT, type ThemePalette } from '../../../lib/canvas';
import {
  type Camera3D,
  type Vec3,
  dot3D,
  drawBox3D,
  drawMarginCallout,
  drawOrthogonalBus,
  poly3D,
  proj,
  seg3D,
} from '../../../lib/math3d';

/**
 * 3D Embedded PCB Hardware Bring-Up Showcase (Translucent Wireframe Hologram):
 * - Multi-layer custom PCB with chamfered mounting pads, gold test points, & copper bus traces
 * - Populated 3D components matching the site's crisp translucent hologram style: LQFP-64 MCU
 *   (32 gull-wing pins + MLCC caps), 24 MHz crystal, 3V3 buck power stage, 2.54mm GPIO header bank,
 *   tactile reset switch, SPI Flash/IMU, I²C sensor + pull-ups, and UART bridge with USB-C port
 * - Benchtop SWD debug probe with USB host lead and arching 10-wire ribbon cable (crimson Pin-1 stripe)
 * - Live 4-channel Logic Analyzer waveforms (SWD, SPI, I2C, UART) synced with Zephyr RTOS bring-up
 */

/** Translucent architectural wireframe box helper matching `drawBox3D` across all Hero scenes. */
function drawWireBox3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  cx: number,
  yTop: number,
  yBot: number,
  cz: number,
  sx: number,
  sz: number,
  accent: string,
  topAlpha = 0.16,
) {
  drawBox3D(ctx, cam, pal, cx, (yTop + yBot) * 0.5, cz, sx, (yBot - yTop) * 0.5, sz, accent, topAlpha);
}

/** Translucent 3D vertical cylinder matching the hero wireframe aesthetic. */
function drawWireCylinder3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  x0: number,
  z0: number,
  yTop: number,
  yBot: number,
  r: number,
  accent: string,
  topAlpha = 0.20,
) {
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
  const dx = r * cy, dz = -r * sy;
  const ringPts = (y: number): Vec3[] => {
    const pts: Vec3[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      pts.push([x0 + Math.cos(a) * r, y, z0 + Math.sin(a) * r]);
    }
    return pts;
  };
  poly3D(ctx, cam, ringPts(yBot), null, 0, pal.rule, 0.85);
  seg3D(ctx, cam, [x0 - dx, yTop, z0 - dz], [x0 - dx, yBot, z0 - dz], pal.ink, 1.05, 0.85);
  seg3D(ctx, cam, [x0 + dx, yTop, z0 + dz], [x0 + dx, yBot, z0 + dz], pal.ink, 1.05, 0.85);
  poly3D(ctx, cam, ringPts(yTop), accent, topAlpha, pal.ink, 1.05);
}

function drawGoldPad(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  x: number,
  y: number,
  z: number,
  rOuter: number,
  rInner: number,
) {
  const segs = 14;
  const outer: Vec3[] = [];
  const inner: Vec3[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    outer.push([x + Math.cos(a) * rOuter, y, z + Math.sin(a) * rOuter]);
    inner.push([x + Math.cos(a) * rInner, y, z + Math.sin(a) * rInner]);
  }
  poly3D(ctx, cam, outer, pal.gold, 0.34, pal.gold, 1.15);
  poly3D(ctx, cam, inner, pal.surface, 0.85, pal.gold, 0.7);
}

/** Evaluate cubic 3D Bezier curve for the arching 10-wire flat IDC ribbon cable. */
function bezier3D(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, u: number): Vec3 {
  const m = 1 - u;
  const m2 = m * m, m3 = m2 * m;
  const u2 = u * u, u3 = u2 * u;
  return [
    m3 * p0[0] + 3 * m2 * u * p1[0] + 3 * m * u2 * p2[0] + u3 * p3[0],
    m3 * p0[1] + 3 * m2 * u * p1[1] + 3 * m * u2 * p2[1] + u3 * p3[1],
    m3 * p0[2] + 3 * m2 * u * p1[2] + 3 * m * u2 * p2[2] + u3 * p3[2],
  ];
}

/** Draw a live scrolling miniature Logic Analyzer square-wave trace for one hardware bus. */
function drawLogicTrace(
  ctx: CanvasRenderingContext2D,
  pal: ThemePalette,
  x: number,
  yMid: number,
  width: number,
  amp: number,
  label: string,
  color: string,
  active: boolean,
  idleHigh: boolean,
  pattern: number[],
  scrollPhase: number,
) {
  // Status LED + crisp channel name
  ctx.beginPath();
  ctx.arc(x + 3, yMid, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = active ? color : pal.rule;
  ctx.fill();

  ctx.font = `600 10px ${MONO_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = active ? pal.ink : pal.ink3;
  ctx.fillText(label, x + 9, yMid + 3.5);

  const labelW = label.length * 6.5 + 14;
  const tx0 = x + labelW;
  const tw = Math.max(24, width - labelW);
  const yHi = yMid - amp;
  const yLo = yMid + amp;

  // Baseline rail guide
  ctx.strokeStyle = pal.rule;
  ctx.lineWidth = 0.6;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.moveTo(tx0, yLo);
  ctx.lineTo(tx0 + tw, yLo);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Crisp digital square waveform
  ctx.strokeStyle = active ? color : pal.rule;
  ctx.lineWidth = active ? 1.25 : 0.9;
  ctx.globalAlpha = active ? 0.94 : 0.55;
  ctx.beginPath();

  if (!active) {
    const yIdle = idleHigh ? yHi : yLo;
    ctx.moveTo(tx0, yIdle);
    ctx.lineTo(tx0 + tw, yIdle);
  } else {
    const bits = pattern.length;
    const stepPx = tw / bits;
    const shift = Math.floor(scrollPhase);
    let prevY = (pattern[(shift) % bits] ? yHi : yLo);
    ctx.moveTo(tx0, prevY);
    for (let i = 0; i < bits; i++) {
      const bit = pattern[(i + shift) % bits];
      const curY = bit ? yHi : yLo;
      const bx = tx0 + i * stepPx;
      if (curY !== prevY) ctx.lineTo(bx, curY);
      ctx.lineTo(bx + stepPx, curY);
      prevY = curY;
    }
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

const BOOT_LOGS = [
  { at: 0.0,  stage: 'FLASHING', line: '[00:00.008] swd: flash 148 KB -> VERIFY OK' },
  { at: 0.20, stage: 'KERNEL',   line: '[00:00.042] zephyr: Booting Zephyr OS v3.7' },
  { at: 0.40, stage: 'SPI BUS',  line: '[00:00.089] spi1: flash JEDEC 0xEF4018 · DMA' },
  { at: 0.60, stage: 'I2C BUS',  line: '[00:00.132] i2c2: probe 0x48, 0x76 ACK 400k' },
  { at: 0.78, stage: 'ONLINE',   line: '[00:00.178] uart1: 115200 shell · READY' },
] as const;

// Authentic digital protocol framing patterns (1 = HIGH, 0 = LOW)
const PAT_SWD  = [0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 0, 0, 1, 0, 1, 0];
const PAT_SPI  = [0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const PAT_I2C  = [1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1];
const PAT_UART = [1, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1, 1];

export function drawEmbeddedScene(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  t: number,
) {
  const eCam: Camera3D = {
    ...cam,
    scale: cam.scale * 1.24,
    cy: cam.cy + 2,
  };

  // Continuous 11-second board bring-up sequence
  const cycle = (t * 0.092) % 1;
  const swdLive = cycle >= 0.02;
  const mcuLive = cycle >= 0.18;
  const spiLive = cycle >= 0.38;
  const i2cLive = cycle >= 0.58;
  const uartLive = cycle >= 0.76;

  // PCB board bounds (offset slightly right-front so PCB + back-left J-Link probe center visually)
  const bx = 0.14, bz = -0.06;
  const bW = 0.84, bD = 0.56;
  const yTop = 0.16;
  const yBot = 0.228;
  const yTr = yTop - 0.004;

  // --- 1. Grounded Benchtop Reference Grid beneath PCB & Debug Probe ---
  const benchY = yBot + 0.012;
  poly3D(
    ctx,
    eCam,
    [
      [-1.18, benchY, -0.78], [1.14, benchY, -0.78],
      [1.14, benchY, 1.18], [-1.18, benchY, 1.18],
    ],
    pal.ink,
    pal.isDark ? 0.022 : 0.015,
    pal.rule,
    0.65,
  );

  // --- 2. Multi-Layer 3D PCB Substrate (translucent wireframe slab + gold pads + copper pours) ---
  drawWireBox3D(ctx, eCam, pal, bx, yTop, yBot, bz, bW, bD, pal.arc, pal.isDark ? 0.065 : 0.04);

  // Subtle gold copper edge-band along the PCB laminate mid-plane (multi-layer FR4 detail)
  const yMidBoard = (yTop + yBot) * 0.5;
  seg3D(ctx, eCam, [bx - bW, yMidBoard, bz - bD], [bx + bW, yMidBoard, bz - bD], pal.gold, 0.9, 0.55);
  seg3D(ctx, eCam, [bx + bW, yMidBoard, bz - bD], [bx + bW, yMidBoard, bz + bD], pal.gold, 0.9, 0.55);
  seg3D(ctx, eCam, [bx - bW, yMidBoard, bz - bD], [bx - bW, yMidBoard, bz + bD], pal.gold, 0.9, 0.45);

  // Silkscreen courtyard hairlines & fiducial cross
  for (const gx of [-0.36, 0.14, 0.62]) {
    seg3D(ctx, eCam, [gx, yTr, bz - bD + 0.05], [gx, yTr, bz + bD - 0.05], pal.rule, 0.55, 0.30);
  }
  for (const gz of [-0.28, 0.18]) {
    seg3D(ctx, eCam, [bx - bW + 0.05, yTr, gz], [bx + bW - 0.05, yTr, gz], pal.rule, 0.55, 0.30);
  }

  // 4 corner gold-plated M3 mounting holes
  for (const [mx, mz] of [
    [bx - bW + 0.11, bz - bD + 0.11],
    [bx + bW - 0.11, bz - bD + 0.11],
    [bx + bW - 0.11, bz + bD - 0.11],
    [bx - bW + 0.11, bz + bD - 0.11],
  ]) {
    drawGoldPad(ctx, eCam, pal, mx, yTr, mz, 0.058, 0.027);
  }

  // Gold PCB test-point pads (TP1..TP3) along front edge
  for (let tp = 0; tp < 3; tp++) {
    drawGoldPad(ctx, eCam, pal, -0.22 + tp * 0.14, yTr, bz - bD + 0.08, 0.024, 0.008);
  }

  // --- 3. Routed 45°/90° Multi-Wire PCB Copper Bus Traces (drawn cleanly on PCB top plane) ---
  const mX = 0.10, mZ = -0.06, mS = 0.23;
  const spiX = -0.40, spiZ = -0.24;
  const i2cX = 0.64, i2cZ = 0.12;
  const uartX = 0.60, uartZ = -0.32;
  const hdrX = 0.10, hdrZ = 0.38;

  // SPI 3-wire parallel bus (SCK / MOSI / MISO) between MCU left edge and SPI Flash/IMU
  const spiPaths: Vec3[][] = [
    [[mX - mS - 0.04, yTr, mZ - 0.05], [-0.20, yTr, -0.11], [-0.28, yTr, -0.19], [spiX + 0.05, yTr, spiZ + 0.10]],
    [[spiX, yTr, spiZ + 0.10], [-0.34, yTr, -0.14], [-0.24, yTr, -0.14], [mX - mS - 0.04, yTr, mZ - 0.11]],
    [[mX - mS - 0.04, yTr, mZ - 0.17], [-0.26, yTr, -0.23], [spiX + 0.10, yTr, spiZ + 0.01]],
  ];
  spiPaths.forEach((path, idx) => {
    if (spiLive) {
      drawOrthogonalBus(ctx, eCam, path, t, pal.arc, idx === 0 ? 1.45 : 1.05, idx === 0 ? 0.9 : 0.65, pal.arc, idx < 2 ? 2 : 1, 0.72, idx * 0.31);
    } else {
      drawOrthogonalBus(ctx, eCam, path, 0, pal.rule, 0.95, 0.48, pal.rule, 0, 0, 0);
    }
  });
  // Gold transition vias along SPI bus
  dot3D(ctx, eCam, [-0.28, yTr, -0.19], pal.gold, 1.9, 0.85);
  dot3D(ctx, eCam, [-0.34, yTr, -0.14], pal.gold, 1.9, 0.85);

  // I²C 2-wire parallel bus (SDA / SCL) through SMD pull-ups to I²C MEMS/Env Sensor
  const i2cPaths: Vec3[][] = [
    [[mX + mS + 0.04, yTr, mZ + 0.08], [0.43, yTr, 0.09], [i2cX - 0.10, yTr, 0.09]],
    [[i2cX - 0.10, yTr, 0.16], [0.42, yTr, 0.16], [mX + mS + 0.04, yTr, mZ + 0.15]],
  ];
  i2cPaths.forEach((path, idx) => {
    if (i2cLive) {
      drawOrthogonalBus(ctx, eCam, path, t, pal.gold, idx === 0 ? 1.4 : 1.15, idx === 0 ? 0.9 : 0.68, pal.gold, idx === 0 ? 2 : 1, 0.48, idx * 0.45);
    } else {
      drawOrthogonalBus(ctx, eCam, path, 0, pal.rule, 0.95, 0.48, pal.rule, 0, 0, 0);
    }
  });

  // UART TX/RX pair from MCU -> UART Bridge -> Edge USB-C Receptacle
  const uartTx: Vec3[] = [
    [mX + mS + 0.04, yTr, -0.14], [0.44, yTr, -0.14], [0.50, yTr, -0.28], [uartX - 0.09, yTr, -0.28],
    [uartX + 0.09, yTr, -0.28], [bx + bW - 0.10, yTr, -0.28],
  ];
  const uartRx: Vec3[] = [
    [bx + bW - 0.10, yTr, -0.36], [uartX + 0.09, yTr, -0.36], [uartX - 0.09, yTr, -0.36],
    [0.46, yTr, -0.36], [0.38, yTr, -0.20], [mX + mS + 0.04, yTr, -0.20],
  ];
  if (uartLive) {
    drawOrthogonalBus(ctx, eCam, uartTx, t, pal.red, 1.4, 0.9, pal.red, 2, 0.58, 0);
    drawOrthogonalBus(ctx, eCam, uartRx, t, pal.arc, 1.15, 0.68, pal.arc, 1, 0.44, 0.35);
  } else {
    drawOrthogonalBus(ctx, eCam, uartTx, 0, pal.rule, 0.95, 0.48, pal.rule, 0, 0, 0);
    drawOrthogonalBus(ctx, eCam, uartRx, 0, pal.rule, 0.9, 0.42, pal.rule, 0, 0, 0);
  }

  // SWDIO / SWCLK / nRST trace bundle from 10-pin Cortex SWD header into back of MCU
  drawOrthogonalBus(ctx, eCam, [[hdrX - 0.03, yTr, hdrZ - 0.06], [hdrX - 0.03, yTr, mZ + mS + 0.04]], t, pal.arc, 1.35, 0.88, pal.arc, swdLive ? 1 : 0, 1.25, 0);
  drawOrthogonalBus(ctx, eCam, [[hdrX + 0.03, yTr, hdrZ - 0.06], [hdrX + 0.03, yTr, mZ + mS + 0.04]], t, pal.gold, 1.15, 0.75, pal.gold, swdLive ? 1 : 0, 1.25, 0.5);

  // --- 4. Depth-Sorted Solid 3D Components (Benchtop J-Link Probe + All Populated PCB Hardware) ---
  interface DrawItem {
    z: number;
    draw: () => void;
  }
  const items: DrawItem[] = [];

  // A. Benchtop J-Link / SWD Hardware Debug Probe Pod (resting cleanly on benchtop plane behind-left!)
  const podX = -0.78, podZ = 0.88, podYTop = -0.02, podYBot = yBot;
  items.push({
    z: proj([podX, (podYTop + podYBot) * 0.5, podZ], eCam).z,
    draw: () => {
      // Host USB cable exiting back-left of debug probe
      const u0: Vec3 = [podX - 0.34, podYTop + 0.12, podZ + 0.02];
      const u1: Vec3 = [podX - 0.52, podYTop + 0.15, podZ + 0.08];
      const u2: Vec3 = [podX - 0.74, podYBot - 0.02, podZ + 0.16];
      seg3D(ctx, eCam, u0, u1, pal.ink, 3.4, 0.6);
      seg3D(ctx, eCam, u1, u2, pal.ink, 3.0, 0.48);
      seg3D(ctx, eCam, u0, u1, pal.gold, 1.15, 0.75);

      // Wireframe J-Link / SWD probe enclosure
      drawWireBox3D(ctx, eCam, pal, podX, podYTop, podYBot, podZ, 0.34, 0.19, pal.arc, pal.isDark ? 0.16 : 0.10);
      // Chamfered top bezel + recessed label stripe
      poly3D(
        ctx,
        eCam,
        [
          [podX - 0.27, podYTop - 0.003, podZ - 0.12],
          [podX + 0.27, podYTop - 0.003, podZ - 0.12],
          [podX + 0.27, podYTop - 0.003, podZ - 0.04],
          [podX - 0.27, podYTop - 0.003, podZ - 0.04],
        ],
        pal.gold,
        0.34,
        pal.gold,
        0.95,
      );
      // Ventilation louver slits on probe top
      for (let v = 0; v < 4; v++) {
        const vx = podX - 0.22 + v * 0.055;
        seg3D(ctx, eCam, [vx, podYTop - 0.003, podZ + 0.03], [vx, podYTop - 0.003, podZ + 0.12], pal.rule, 1.1, 0.85);
      }
      // Front 20-pin SWD shrouded socket bezel on probe front face
      drawWireBox3D(ctx, eCam, pal, podX + 0.10, podYTop + 0.04, podYBot - 0.04, podZ - 0.19, 0.11, 0.035, pal.gold, 0.20);
      // Live SWD flashing / RTT status LEDs on probe top
      const probeFlash = cycle < 0.22 ? Math.floor(t * 18) % 2 === 0 : true;
      dot3D(ctx, eCam, [podX + 0.21, podYTop - 0.005, podZ + 0.08], probeFlash ? pal.arc : pal.gold, 3.3, 1.0);
      dot3D(ctx, eCam, [podX + 0.11, podYTop - 0.005, podZ + 0.08], pal.gold, 2.2, 0.92);
    },
  });

  // B. 3V3 Power Stage (2 Cylindrical Electrolytic Caps + Shielded Inductor + Buck LDO)
  items.push({
    z: proj([-0.50, yTop - 0.06, 0.28], eCam).z,
    draw: () => {
      // Shielded ferrite power inductor
      drawWireBox3D(ctx, eCam, pal, -0.44, yTop - 0.075, yTop, 0.28, 0.095, 0.095, pal.gold, 0.18);
      // Tall SMD aluminum electrolytic bulk capacitors
      drawWireCylinder3D(ctx, eCam, pal, -0.60, 0.12, yTop - 0.115, yTop, 0.056, pal.gold, 0.22);
      drawWireCylinder3D(ctx, eCam, pal, -0.60, 0.29, yTop - 0.095, yTop, 0.048, pal.arc, 0.16);
      // Buck regulator IC + 3V3 Power-Good LED
      drawWireBox3D(ctx, eCam, pal, -0.26, yTop - 0.032, yTop, 0.30, 0.055, 0.048, pal.ink, 0.16);
      dot3D(ctx, eCam, [-0.36, yTop - 0.012, 0.15], pal.gold, 2.8, 0.98);
    },
  });

  // C. 2.54mm GPIO Expansion Pin Header Bank along back-right PCB edge (8 tall gleaming gold pins!)
  items.push({
    z: proj([0.62, yTop - 0.08, 0.39], eCam).z,
    draw: () => {
      drawWireBox3D(ctx, eCam, pal, 0.62, yTop - 0.042, yTop, 0.39, 0.26, 0.042, pal.ink, 0.22);
      for (let p = 0; p < 8; p++) {
        const px = 0.41 + p * 0.06;
        seg3D(ctx, eCam, [px, yTop - 0.042, 0.39], [px, yTop - 0.128, 0.39], pal.gold, 1.9, 0.96);
        dot3D(ctx, eCam, [px, yTop - 0.130, 0.39], pal.gold, 1.3, 0.95);
      }
    },
  });

  // D. 10-Pin Cortex SWD Shrouded Header + Seated Black IDC Ribbon Plug
  items.push({
    z: proj([hdrX, yTop - 0.09, hdrZ], eCam).z,
    draw: () => {
      drawWireBox3D(ctx, eCam, pal, hdrX, yTop - 0.06, yTop, hdrZ, 0.12, 0.065, pal.gold, 0.16);
      drawWireBox3D(ctx, eCam, pal, hdrX, yTop - 0.145, yTop - 0.055, hdrZ, 0.105, 0.056, pal.arc, 0.18);
      // Crimson Pin-1 polarity stripe on IDC plug
      seg3D(ctx, eCam, [hdrX - 0.105, yTop - 0.145, hdrZ - 0.056], [hdrX - 0.105, yTop - 0.055, hdrZ - 0.056], pal.red, 2.0, 0.95);
    },
  });

  // E. Hero LQFP-64 ARM Cortex-M MCU (32 gull-wing pins + MLCC caps + crystal + Zephyr LED)
  items.push({
    z: proj([mX, yTop - 0.03, mZ], eCam).z,
    draw: () => {
      // 32 gull-wing metallic solder legs (8 per side!)
      for (let p = 0; p < 8; p++) {
        const off = -0.175 + p * 0.05;
        seg3D(ctx, eCam, [mX + off, yTop - 0.008, mZ - mS], [mX + off, yTop - 0.002, mZ - mS - 0.052], pal.gold, 1.15, 0.88);
        seg3D(ctx, eCam, [mX + off, yTop - 0.008, mZ + mS], [mX + off, yTop - 0.002, mZ + mS + 0.052], pal.gold, 1.15, 0.88);
        seg3D(ctx, eCam, [mX - mS, yTop - 0.008, mZ + off], [mX - mS - 0.052, yTop - 0.002, mZ + off], pal.gold, 1.15, 0.88);
        seg3D(ctx, eCam, [mX + mS, yTop - 0.008, mZ + off], [mX + mS + 0.052, yTop - 0.002, mZ + off], pal.gold, 1.15, 0.88);
      }

      drawWireBox3D(ctx, eCam, pal, mX, yTop - 0.058, yTop, mZ, mS, mS, pal.ink, pal.isDark ? 0.24 : 0.14);

      // Pin-1 recessed dot + silicon die reticle pulsing with Zephyr RTOS scheduler
      dot3D(ctx, eCam, [mX - mS + 0.055, yTop - 0.060, mZ + mS - 0.055], pal.gold, 2.3, 0.96);
      const mcuPulse = mcuLive ? 0.55 + 0.45 * Math.sin(t * 5.2) : 0.14;
      poly3D(
        ctx,
        eCam,
        [
          [mX - 0.115, yTop - 0.060, mZ - 0.115],
          [mX + 0.115, yTop - 0.060, mZ - 0.115],
          [mX + 0.115, yTop - 0.060, mZ + 0.115],
          [mX - 0.115, yTop - 0.060, mZ + 0.115],
        ],
        pal.arc,
        0.16 + mcuPulse * 0.24,
        pal.arc,
        1.15,
      );
      seg3D(ctx, eCam, [mX - 0.06, yTop - 0.061, mZ], [mX + 0.06, yTop - 0.061, mZ], pal.arc, 0.85, 0.55 + mcuPulse * 0.35);
      seg3D(ctx, eCam, [mX, yTop - 0.061, mZ - 0.06], [mX, yTop - 0.061, mZ + 0.06], pal.arc, 0.85, 0.55 + mcuPulse * 0.35);

      // 4 SMD 0603 MLCC decoupling capacitors tucked around MCU power pins
      for (const [cxOff, czOff] of [[-0.32, 0.10], [0.32, 0.20], [0.24, -0.34], [-0.14, -0.34]]) {
        drawWireBox3D(ctx, eCam, pal, mX + cxOff, yTop - 0.024, yTop, mZ + czOff, 0.032, 0.018, pal.gold, 0.28);
      }

      // 24 MHz Quartz Crystal Oscillator metallic can beside MCU + Zephyr heartbeat LED
      drawWireBox3D(ctx, eCam, pal, mX - 0.34, yTop - 0.036, yTop, mZ - 0.02, 0.062, 0.038, pal.gold, 0.26);
      const hbOn = mcuLive && (Math.sin(t * 6.5) > 0.22 || Math.sin(t * 6.5 - 1.05) > 0.52);
      dot3D(ctx, eCam, [mX + 0.18, yTop - 0.015, mZ - 0.34], hbOn ? pal.arc : pal.rule, hbOn ? 3.4 : 2.1, hbOn ? 1 : 0.45);
    },
  });

  // F. SPI NOR Flash / IMU IC + Tactile Reset Pushbutton (front-left)
  items.push({
    z: proj([spiX, yTop - 0.03, spiZ], eCam).z,
    draw: () => {
      for (let p = -1.5; p <= 1.5; p += 1) {
        seg3D(ctx, eCam, [spiX + p * 0.048, yTop - 0.004, spiZ - 0.09], [spiX + p * 0.048, yTop - 0.002, spiZ - 0.13], pal.gold, 1.05, 0.85);
        seg3D(ctx, eCam, [spiX + p * 0.048, yTop - 0.004, spiZ + 0.09], [spiX + p * 0.048, yTop - 0.002, spiZ + 0.13], pal.gold, 1.05, 0.85);
      }
      drawWireBox3D(ctx, eCam, pal, spiX, yTop - 0.044, yTop, spiZ, 0.11, 0.09, pal.arc, spiLive ? 0.24 : 0.10);
      dot3D(ctx, eCam, [spiX - 0.06, yTop - 0.046, spiZ + 0.04], spiLive ? pal.arc : pal.rule, 2.2, 0.96);

      // Tactile Reset Pushbutton Switch (SW1) on front-left corner
      const swX = -0.54, swZ = -0.46;
      drawWireBox3D(ctx, eCam, pal, swX, yTop - 0.032, yTop, swZ, 0.068, 0.068, pal.gold, 0.16);
      drawWireCylinder3D(ctx, eCam, pal, swX, swZ, yTop - 0.064, yTop - 0.032, 0.034, pal.red, 0.34);
    },
  });

  // G. I²C Metal-Lid MEMS/Environmental Sensor + Dual 0603 Pull-up Resistors (mid-right)
  items.push({
    z: proj([i2cX, yTop - 0.03, i2cZ], eCam).z,
    draw: () => {
      drawWireBox3D(ctx, eCam, pal, 0.44, yTop - 0.024, yTop, 0.09, 0.034, 0.017, pal.gold, 0.30);
      drawWireBox3D(ctx, eCam, pal, 0.44, yTop - 0.024, yTop, 0.16, 0.034, 0.017, pal.gold, 0.30);
      drawWireBox3D(ctx, eCam, pal, i2cX, yTop - 0.046, yTop, i2cZ, 0.10, 0.09, pal.gold, i2cLive ? 0.26 : 0.12);
      dot3D(ctx, eCam, [i2cX + 0.02, yTop - 0.048, i2cZ], i2cLive ? pal.gold : pal.rule, 2.5, 0.96);
    },
  });

  // H. UART-to-USB Bridge IC + Recessed Metallic USB-C Edge Receptacle + TX/RX LEDs (front-right)
  items.push({
    z: proj([uartX + 0.16, yTop - 0.04, uartZ], eCam).z,
    draw: () => {
      drawWireBox3D(ctx, eCam, pal, uartX, yTop - 0.038, yTop, uartZ, 0.088, 0.088, pal.red, uartLive ? 0.22 : 0.10);
      const usbX = bx + bW - 0.01;
      drawWireBox3D(ctx, eCam, pal, usbX, yTop - 0.084, yTop, uartZ, 0.115, 0.125, pal.ink, 0.18);
      // Recessed USB-C port outline on outer +X edge face
      poly3D(
        ctx,
        eCam,
        [
          [usbX + 0.116, yTop - 0.062, uartZ - 0.078],
          [usbX + 0.116, yTop - 0.062, uartZ + 0.078],
          [usbX + 0.116, yTop - 0.022, uartZ + 0.078],
          [usbX + 0.116, yTop - 0.022, uartZ - 0.078],
        ],
        pal.ink,
        0.24,
        pal.gold,
        0.95,
      );
      const txBlink = uartLive && Math.floor(t * 14) % 3 !== 0;
      dot3D(ctx, eCam, [0.76, yTop - 0.012, uartZ - 0.08], txBlink ? pal.red : pal.rule, 2.7, txBlink ? 1 : 0.45);
      dot3D(ctx, eCam, [0.76, yTop - 0.012, uartZ + 0.08], uartLive && Math.floor(t * 9) % 4 === 0 ? pal.arc : pal.rule, 2.3, 0.88);
    },
  });

  // Paint all populated 3D components back-to-front
  items.sort((a, b) => b.z - a.z);
  items.forEach((it) => it.draw());

  // --- 5. Translucent 3D Flat 10-Wire SWD Ribbon Cable Arching from Benchtop J-Link -> PCB IDC Plug ---
  const pStart: Vec3 = [podX + 0.10, podYTop + 0.09, podZ - 0.21];
  const pEnd: Vec3 = [hdrX, yTop - 0.142, hdrZ];
  const c1: Vec3 = [podX + 0.26, podYTop - 0.36, podZ - 0.44];
  const c2: Vec3 = [hdrX - 0.12, yTop - 0.56, hdrZ + 0.16];

  const halfRib = 0.078;
  const ribSteps = 22;
  const leftEdge: { x: number; y: number }[] = [];
  const rightEdge: { x: number; y: number }[] = [];
  for (let s = 0; s <= ribSteps; s++) {
    const u = s / ribSteps;
    const mid = bezier3D(pStart, c1, c2, pEnd, u);
    leftEdge.push(proj([mid[0] - halfRib, mid[1], mid[2]], eCam));
    rightEdge.push(proj([mid[0] + halfRib, mid[1], mid[2]], eCam));
  }

  // Light translucent ribbon body tint (matching hologram aesthetic)
  ctx.save();
  ctx.beginPath();
  leftEdge.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  for (let i = rightEdge.length - 1; i >= 0; i--) ctx.lineTo(rightEdge[i].x, rightEdge[i].y);
  ctx.closePath();
  ctx.fillStyle = pal.arc;
  ctx.globalAlpha = 0.08;
  ctx.fill();
  ctx.restore();

  // 6 crisp individual parallel conductor ribs across the ribbon (conductor 0 = crimson Pin-1 stripe!)
  for (let w = 0; w < 6; w++) {
    const off = -halfRib + (w / 5) * (halfRib * 2);
    ctx.save();
    ctx.strokeStyle = w === 0 ? pal.red : w === 5 ? pal.arc : pal.ink2;
    ctx.lineWidth = w === 0 ? 1.85 : w === 5 ? 1.35 : 0.85;
    ctx.globalAlpha = w === 0 || w === 5 ? 0.94 : 0.55;
    ctx.beginPath();
    for (let s = 0; s <= ribSteps; s++) {
      const mid = bezier3D(pStart, c1, c2, pEnd, s / ribSteps);
      const pt = proj([mid[0] + off, mid[1], mid[2]], eCam);
      if (s === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Live animated SWD flash/RTT pulses gliding right down the arching ribbon into the MCU
  if (swdLive) {
    const pktSpeed = cycle < 0.22 ? 1.15 : 0.50;
    const pktCount = cycle < 0.22 ? 3 : 2;
    for (let pk = 0; pk < pktCount; pk++) {
      const u = (t * pktSpeed + pk / pktCount) % 1;
      const mid = bezier3D(pStart, c1, c2, pEnd, u);
      const off = pk % 2 === 0 ? 0.025 : -0.025;
      dot3D(ctx, eCam, [mid[0] + off, mid[1] - 0.008, mid[2]], pk % 2 === 0 ? pal.arc : pal.gold, 3.0, 0.98);
    }
  }

  // --- 6. Spaced 4-Corner Engineering Margin Callouts ---
  drawMarginCallout(ctx, eCam, pal, [podX, podYTop, podZ], 'left', 0.14, 'DEBUG PROBE', 'SWD · live bring-up', pal.arc);
  drawMarginCallout(ctx, eCam, pal, [i2cX, yTop - 0.03, i2cZ], 'right', 0.17, 'I²C SENSOR BUS', '400 kHz · pull-ups', pal.gold);
  drawMarginCallout(ctx, eCam, pal, [spiX, yTop - 0.03, spiZ], 'left', 0.56, 'SPI FLASH / IMU', 'SCK · MOSI · MISO', pal.arc);
  drawMarginCallout(ctx, eCam, pal, [bx + bW, yTop - 0.04, uartZ], 'right', 0.58, 'ZEPHYR · UART', '115200 baud · shell', pal.red);

  // --- 7. Synchronized Zephyr RTOS Bring-Up Console + 4-Channel Live Logic Analyzer Strip ---
  const activeLog = [...BOOT_LOGS].reverse().find((b) => cycle >= b.at) ?? BOOT_LOGS[0];
  const pad = 14;
  const logY = cam.h - 32;
  const waveY = cam.h - 12;

  // Top console line: live Zephyr boot log + stage badge
  ctx.font = `600 10px ${MONO_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = uartLive ? pal.arc : pal.gold;
  const stageStr = `ZEPHYR · ${activeLog.stage}`;
  const stageW = ctx.measureText(stageStr).width;
  ctx.fillText(stageStr, cam.w - pad, logY);

  ctx.save();
  ctx.beginPath();
  ctx.rect(pad, logY - 12, Math.max(80, cam.w - pad * 2 - stageW - 14), 17);
  ctx.clip();
  ctx.font = `10.5px ${MONO_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.arc;
  ctx.fillText('>', pad, logY);
  ctx.fillStyle = pal.ink2;
  ctx.fillText(activeLog.line, pad + 11, logY);
  ctx.restore();

  // Bottom row: 4 live scrolling Logic Analyzer digital waveforms (SWD, SPI, I2C, UART)
  const channels = [
    { id: 'SWD',  on: swdLive,  col: pal.arc,  idleHi: false, pat: PAT_SWD,  spd: cycle < 0.22 ? 14 : 6 },
    { id: 'SPI',  on: spiLive,  col: pal.arc,  idleHi: false, pat: PAT_SPI,  spd: 12 },
    { id: 'I2C',  on: i2cLive,  col: pal.gold, idleHi: true,  pat: PAT_I2C,  spd: 7.5 },
    { id: 'UART', on: uartLive, col: pal.red,  idleHi: true,  pat: PAT_UART, spd: 9.5 },
  ];
  const chGap = cam.w < 440 ? 8 : 16;
  const chW = (cam.w - pad * 2 - chGap * 3) / 4;

  channels.forEach((ch, idx) => {
    const cx = pad + idx * (chW + chGap);
    drawLogicTrace(ctx, pal, cx, waveY, chW, 4.5, ch.id, ch.col, ch.on, ch.idleHi, ch.pat, t * ch.spd);
  });
}
