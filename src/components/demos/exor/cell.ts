import { MONO_FONT, bindHiDPI, createPaletteObserver, startVisibleLoop } from '../../../lib/canvas';

/**
 * Synchronized IEC 61131-3 Function Block Diagram -> Conveyor Belt & 2-Link IK SCARA Cell.
 * - Left canvas: `TMR_INDEX` (TON) -> `CELL_CTRL` (FB_SCARA) live PLC network
 * - Right canvas: Top-down workcell with moving trays, optical PART_SNS, Feeder & SCARA arm
 */

type Phase = 'INDEX' | 'DEBOUNCE' | 'TO_FEEDER' | 'PICK_DOWN' | 'TO_BELT' | 'PLACE_DOWN' | 'RETRACT';
interface Tray { x: number; loaded: boolean; id: number; }

const PT_SEC = 0.5;
const PICK_X = 0.52;
const FEEDER_PT: [number, number] = [0.22, 0.26];
const PLACE_PT: [number, number] = [PICK_X, 0.72];
const PARK_PT: [number, number] = [0.36, 0.44];

const smooth = (u: number) => {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
};
const lerp2 = (a: [number, number], b: [number, number], u: number): [number, number] => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
];

export function mountExorCell(root: HTMLElement) {
  const fbdCanvas = root.querySelector<HTMLCanvasElement>('[data-fbd-canvas]');
  const cellCanvas = root.querySelector<HTMLCanvasElement>('[data-workcell-canvas]');
  if (!fbdCanvas || !cellCanvas) return;

  const { ctx: fCtx, getSize: getFbdSize } = bindHiDPI(fbdCanvas, 450, 178);
  const { ctx: cCtx, getSize: getCellSize } = bindHiDPI(cellCanvas, 450, 178);
  const stateEl = root.querySelector<HTMLElement>('[data-cell-state]')!;
  const runBtn = root.querySelector<HTMLButtonElement>('[data-cell-run]')!;

  let autoRun = true;
  let phase: Phase = 'INDEX';
  let phaseT = 0;
  let tonET = 0;
  let tonQ = false;
  let partSns = false;
  let beltRun = true;
  let scaraBusy = false;
  let gripCmd = false;
  let hasPartInGrip = false;
  let beltOffset = 0;
  let partCount = 1;
  let t = 0;
  let trays: Tray[] = [
    { x: 0.22, loaded: false, id: 1 },
    { x: 0.80, loaded: true, id: 0 },
  ];
  let activeTrayIdx = 0;
  let scaraPos: [number, number] = [...PARK_PT];
  let scaraZ = 0;

  const getPalette = createPaletteObserver(() => {
    if (reducedMotion) render(false);
  });

  const stepSimulation = (dt: number) => {
    if (!autoRun) {
      beltRun = false;
      scaraBusy = false;
      return;
    }

    phaseT += dt;

    if (phase === 'INDEX') {
      beltRun = true; partSns = false; tonET = 0; tonQ = false;
      scaraBusy = false; gripCmd = false; scaraZ = 0;
      scaraPos = lerp2(scaraPos, PARK_PT, Math.min(1, dt * 6));

      const speed = 0.25;
      beltOffset += speed * dt;
      trays.forEach((tr) => (tr.x += speed * dt));
      trays = trays.filter((tr) => tr.x < 1.15);

      let nextEmpty = trays.findIndex((tr) => !tr.loaded);
      if (nextEmpty === -1) {
        partCount++;
        trays.unshift({ x: -0.08, loaded: false, id: partCount });
        nextEmpty = 0;
      }
      activeTrayIdx = nextEmpty;

      if (trays[activeTrayIdx].x >= PICK_X) {
        trays[activeTrayIdx].x = PICK_X;
        beltRun = false;
        partSns = true;
        phase = 'DEBOUNCE';
        phaseT = 0;
      }
      stateEl.textContent = 'RUN · BELT INDEX';
    } else if (phase === 'DEBOUNCE') {
      beltRun = false; partSns = true;
      tonET = Math.min(PT_SEC, phaseT);
      tonQ = tonET >= PT_SEC;
      scaraBusy = false;
      if (tonQ) { phase = 'TO_FEEDER'; phaseT = 0; }
      stateEl.textContent = 'RUN · TON DEBOUNCE';
    } else if (phase === 'TO_FEEDER') {
      beltRun = false; partSns = true; tonET = PT_SEC; tonQ = true;
      scaraBusy = true; gripCmd = false;
      const dur = 0.58;
      scaraPos = lerp2(PARK_PT, FEEDER_PT, smooth(phaseT / dur));
      if (phaseT >= dur) { phase = 'PICK_DOWN'; phaseT = 0; }
      stateEl.textContent = 'RUN · SCARA PICK';
    } else if (phase === 'PICK_DOWN') {
      beltRun = false; partSns = true; tonQ = true; scaraBusy = true;
      scaraPos = [...FEEDER_PT];
      const dur = 0.42;
      const u = phaseT / dur;
      scaraZ = u < 0.5 ? smooth(u * 2) : smooth((1 - u) * 2);
      if (u >= 0.45) { gripCmd = true; hasPartInGrip = true; }
      if (phaseT >= dur) { scaraZ = 0; phase = 'TO_BELT'; phaseT = 0; }
      stateEl.textContent = 'RUN · GRIP CLOSE';
    } else if (phase === 'TO_BELT') {
      beltRun = false; partSns = true; tonQ = true; scaraBusy = true;
      gripCmd = true; hasPartInGrip = true;
      const dur = 0.68;
      scaraPos = lerp2(FEEDER_PT, PLACE_PT, smooth(phaseT / dur));
      if (phaseT >= dur) { phase = 'PLACE_DOWN'; phaseT = 0; }
      stateEl.textContent = 'RUN · SCARA PLACE';
    } else if (phase === 'PLACE_DOWN') {
      beltRun = false; partSns = true; tonQ = true; scaraBusy = true;
      scaraPos = [...PLACE_PT];
      const dur = 0.42;
      const u = phaseT / dur;
      scaraZ = u < 0.5 ? smooth(u * 2) : smooth((1 - u) * 2);
      if (u >= 0.45) {
        gripCmd = false;
        hasPartInGrip = false;
        if (trays[activeTrayIdx]) trays[activeTrayIdx].loaded = true;
      }
      if (phaseT >= dur) { scaraZ = 0; phase = 'RETRACT'; phaseT = 0; }
      stateEl.textContent = 'RUN · PART PLACED';
    } else if (phase === 'RETRACT') {
      beltRun = false; partSns = true; tonQ = false; tonET = 0;
      scaraBusy = true; gripCmd = false;
      const dur = 0.36;
      scaraPos = lerp2(PLACE_PT, PARK_PT, smooth(phaseT / dur));
      if (phaseT >= dur) {
        partCount++;
        trays.unshift({ x: -0.06, loaded: false, id: partCount });
        phase = 'INDEX';
        phaseT = 0;
      }
      stateEl.textContent = 'RUN · CLEARANCE';
    }
  };

  const drawWire = (pts: [number, number][], active: boolean, color: string) => {
    const pal = getPalette();
    fCtx.strokeStyle = active ? color : pal.rule;
    fCtx.lineWidth = active ? 1.8 : 1.05;
    fCtx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? fCtx.moveTo(x, y) : fCtx.lineTo(x, y)));
    fCtx.stroke();

    if (active && pts.length >= 2) {
      const segLens: number[] = [];
      let total = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
        segLens.push(d);
        total += d;
      }
      const dist = (t * 52) % Math.max(16, total);
      let acc = 0;
      for (let i = 0; i < segLens.length; i++) {
        if (acc + segLens[i] >= dist || i === segLens.length - 1) {
          const u = segLens[i] > 0 ? (dist - acc) / segLens[i] : 0;
          const px = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u;
          const py = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u;
          fCtx.fillStyle = color;
          fCtx.beginPath();
          fCtx.arc(px, py, 2.4, 0, Math.PI * 2);
          fCtx.fill();
          break;
        }
        acc += segLens[i];
      }
    }
  };

  const drawFBDBlock = (
    x: number, y: number, bw: number, bh: number,
    title: string, instance: string, active: boolean, accent: string,
    inPins: { name: string; y: number; active: boolean }[],
    outPins: { name: string; y: number; active: boolean }[],
    progress?: number,
  ) => {
    const pal = getPalette();
    fCtx.font = `500 10px ${MONO_FONT}`;
    fCtx.textAlign = 'center';
    fCtx.fillStyle = pal.ink3;
    fCtx.fillText(instance, x + bw * 0.5, y - 6);

    fCtx.fillStyle = pal.surface;
    fCtx.globalAlpha = 0.72;
    fCtx.fillRect(x, y, bw, bh);
    fCtx.globalAlpha = 1;

    fCtx.fillStyle = active ? accent : pal.rule;
    fCtx.globalAlpha = active ? 0.14 : 0.18;
    fCtx.fillRect(x, y, bw, 20);
    fCtx.globalAlpha = 1;

    if (progress !== undefined && progress > 0) {
      fCtx.fillStyle = accent;
      fCtx.fillRect(x + 1, y + bh - 3, (bw - 2) * Math.min(1, progress), 2.5);
    }

    fCtx.strokeStyle = active ? accent : pal.rule;
    fCtx.lineWidth = active ? 1.4 : 1.0;
    fCtx.strokeRect(x, y, bw, bh);
    fCtx.beginPath();
    fCtx.moveTo(x, y + 20);
    fCtx.lineTo(x + bw, y + 20);
    fCtx.stroke();

    fCtx.font = `600 11px ${MONO_FONT}`;
    fCtx.textAlign = 'center';
    fCtx.fillStyle = active ? pal.ink : pal.ink2;
    fCtx.fillText(title, x + bw * 0.5, y + 14);

    fCtx.font = `500 10px ${MONO_FONT}`;
    inPins.forEach((p) => {
      fCtx.textAlign = 'left';
      fCtx.fillStyle = p.active ? pal.ink : pal.ink3;
      fCtx.fillText(p.name, x + 6, p.y + 3.5);
      fCtx.fillStyle = p.active ? accent : pal.rule;
      fCtx.fillRect(x - 2, p.y - 2, 4, 4);
    });
    outPins.forEach((p) => {
      fCtx.textAlign = 'right';
      fCtx.fillStyle = p.active ? pal.ink : pal.ink3;
      fCtx.fillText(p.name, x + bw - 6, p.y + 3.5);
      fCtx.fillStyle = p.active ? accent : pal.rule;
      fCtx.fillRect(x + bw - 2, p.y - 2, 4, 4);
    });
  };

  const drawFBD = () => {
    const pal = getPalette();
    const { w, h } = getFbdSize();
    fCtx.clearRect(0, 0, w, h);

    const leftW = w < 380 ? 64 : 84;
    const rightW = w < 380 ? 68 : 88;
    const bw1 = Math.min(96, Math.max(76, (w - leftW - rightW) * 0.34));
    const bw2 = Math.min(118, Math.max(94, (w - leftW - rightW) * 0.44));
    const gap = Math.max(26, w - leftW - rightW - bw1 - bw2);

    const b1X = leftW;
    const b2X = b1X + bw1 + gap;
    const topY = 30, bh1 = 76, bh2 = 96;
    const p1Y = topY + 38, p2Y = topY + 60, p3Y = topY + 82;

    drawWire([[leftW - 18, p1Y], [b1X, p1Y]], partSns, pal.gold);
    fCtx.font = `600 10.5px ${MONO_FONT}`;
    fCtx.textAlign = 'right';
    fCtx.fillStyle = partSns ? pal.gold : pal.ink3;
    fCtx.fillText('PART_SNS', leftW - 22, p1Y + 3.5);

    drawWire([[leftW - 18, p2Y], [b1X, p2Y]], false, pal.rule);
    fCtx.font = `500 10.5px ${MONO_FONT}`;
    fCtx.fillStyle = pal.ink3;
    fCtx.fillText('T#0.5s', leftW - 22, p2Y + 3.5);

    drawWire([[b1X + bw1, p1Y], [b2X, p1Y]], tonQ, pal.arc);

    const etEnd = b1X + bw1 + Math.min(12, gap * 0.22);
    fCtx.strokeStyle = tonET > 0 ? pal.gold : pal.rule;
    fCtx.lineWidth = tonET > 0 ? 1.5 : 1.05;
    fCtx.beginPath();
    fCtx.moveTo(b1X + bw1, p2Y);
    fCtx.lineTo(etEnd, p2Y);
    fCtx.stroke();
    fCtx.font = `500 10px ${MONO_FONT}`;
    fCtx.textAlign = 'left';
    fCtx.fillStyle = tonET > 0 ? pal.gold : pal.ink3;
    fCtx.fillText(`${tonET.toFixed(1)}s`, etEnd + 6, p2Y + 3.5);

    const runY = topY + bh2 + 22;
    const runTurnX = b2X - Math.min(18, gap * 0.35);
    drawWire([[b1X + bw1 * 0.45, runY], [runTurnX, runY], [runTurnX, p3Y], [b2X, p3Y]], autoRun, autoRun ? pal.gold : pal.red);
    fCtx.font = `500 10px ${MONO_FONT}`;
    fCtx.textAlign = 'right';
    fCtx.fillStyle = autoRun ? pal.gold : pal.red;
    fCtx.fillText(autoRun ? 'AUTO_RUN (1)' : 'AUTO_RUN (0)', b1X + bw1 * 0.45 - 6, runY + 3.5);

    const outX = b2X + bw2 + 16;
    drawWire([[b2X + bw2, p1Y], [outX, p1Y]], beltRun, pal.arc);
    drawWire([[b2X + bw2, p2Y], [outX, p2Y]], scaraBusy, pal.gold);
    drawWire([[b2X + bw2, p3Y], [outX, p3Y]], gripCmd, pal.red);

    fCtx.font = `600 10.5px ${MONO_FONT}`;
    fCtx.textAlign = 'left';
    fCtx.fillStyle = beltRun ? pal.arc : pal.ink3;
    fCtx.fillText('BELT_RUN', outX + 5, p1Y + 3.5);
    fCtx.fillStyle = scaraBusy ? pal.gold : pal.ink3;
    fCtx.fillText('SCARA_GO', outX + 5, p2Y + 3.5);
    fCtx.fillStyle = gripCmd ? pal.red : pal.ink3;
    fCtx.fillText('GRIP_DO', outX + 5, p3Y + 3.5);

    drawFBDBlock(
      b1X, topY, bw1, bh1, 'TON', 'TMR_INDEX',
      tonET > 0, tonQ ? pal.arc : pal.gold,
      [{ name: 'IN', y: p1Y, active: partSns }, { name: 'PT', y: p2Y, active: false }],
      [{ name: 'Q', y: p1Y, active: tonQ }, { name: 'ET', y: p2Y, active: tonET > 0 }],
      tonET / PT_SEC,
    );

    drawFBDBlock(
      b2X, topY, bw2, bh2, 'FB_SCARA', 'CELL_CTRL',
      autoRun && (beltRun || scaraBusy), scaraBusy ? pal.gold : pal.arc,
      [{ name: 'TRIG', y: p1Y, active: tonQ }, { name: 'RUN', y: p3Y, active: autoRun }],
      [
        { name: 'BELT', y: p1Y, active: beltRun },
        { name: 'BUSY', y: p2Y, active: scaraBusy },
        { name: 'GRIP', y: p3Y, active: gripCmd },
      ],
    );
  };

  const drawWorkcell = () => {
    const pal = getPalette();
    const { w, h } = getCellSize();
    cCtx.clearRect(0, 0, w, h);

    const beltY = h * 0.72, beltH = 38, beltTop = beltY - beltH * 0.5;
    const beltLeft = 10, beltRight = w - 10, beltW = beltRight - beltLeft;

    cCtx.strokeStyle = pal.rule;
    cCtx.lineWidth = 0.7;
    cCtx.setLineDash([3, 5]);
    cCtx.strokeRect(10, 12, w - 20, h - 22);
    cCtx.setLineDash([]);

    cCtx.fillStyle = pal.ink;
    cCtx.globalAlpha = 0.04;
    cCtx.fillRect(beltLeft, beltTop, beltW, beltH);
    cCtx.globalAlpha = 1;

    cCtx.strokeStyle = beltRun ? pal.arc : pal.rule;
    cCtx.lineWidth = beltRun ? 1.5 : 1.1;
    cCtx.beginPath();
    cCtx.moveTo(beltLeft, beltTop); cCtx.lineTo(beltRight, beltTop);
    cCtx.moveTo(beltLeft, beltTop + beltH); cCtx.lineTo(beltRight, beltTop + beltH);
    cCtx.stroke();

    const snsX = beltLeft + PICK_X * beltW;
    cCtx.save();
    cCtx.beginPath();
    cCtx.rect(beltLeft, beltTop, beltW, beltH);
    cCtx.clip();

    const slatStep = 24;
    const slatShift = (beltOffset * beltW) % slatStep;
    cCtx.strokeStyle = pal.rule;
    cCtx.lineWidth = 0.8;
    for (let sx = beltLeft - slatStep + slatShift; sx < beltRight + slatStep; sx += slatStep) {
      cCtx.beginPath();
      cCtx.moveTo(sx, beltTop + 3);
      cCtx.lineTo(sx, beltTop + beltH - 3);
      cCtx.stroke();
    }

    cCtx.strokeStyle = partSns ? pal.gold : pal.rule;
    cCtx.lineWidth = partSns ? 1.4 : 0.8;
    cCtx.setLineDash([3, 3]);
    cCtx.beginPath();
    cCtx.moveTo(snsX, beltTop - 6);
    cCtx.lineTo(snsX, beltTop + beltH + 6);
    cCtx.stroke();
    cCtx.setLineDash([]);

    trays.forEach((tr) => {
      const tx = beltLeft + tr.x * beltW;
      cCtx.fillStyle = pal.surface;
      cCtx.globalAlpha = 0.85;
      cCtx.fillRect(tx - 15, beltY - 11, 30, 22);
      cCtx.globalAlpha = 1;
      cCtx.strokeStyle = pal.ink2;
      cCtx.lineWidth = 1.1;
      cCtx.strokeRect(tx - 15, beltY - 11, 30, 22);

      if (tr.loaded) {
        cCtx.fillStyle = pal.arc;
        cCtx.globalAlpha = 0.28;
        cCtx.fillRect(tx - 9, beltY - 6, 18, 12);
        cCtx.globalAlpha = 1;
        cCtx.strokeStyle = pal.arc;
        cCtx.lineWidth = 1.4;
        cCtx.strokeRect(tx - 9, beltY - 6, 18, 12);
      }
    });
    cCtx.restore();

    cCtx.fillStyle = partSns ? pal.gold : pal.ink3;
    cCtx.fillRect(snsX - 3, beltTop - 6, 6, 4);
    cCtx.fillRect(snsX - 3, beltTop + beltH + 2, 6, 4);

    cCtx.font = `500 10px ${MONO_FONT}`;
    cCtx.textAlign = 'right';
    cCtx.fillStyle = beltRun ? pal.arc : pal.ink3;
    cCtx.fillText(beltRun ? 'CONVEYOR ▶' : 'CONVEYOR ■', beltRight - 6, beltTop - 8);

    // Feeder Magazine
    const feedX = beltLeft + FEEDER_PT[0] * beltW;
    const feedY = h * FEEDER_PT[1];
    cCtx.strokeStyle = pal.gold;
    cCtx.lineWidth = 1.15;
    cCtx.strokeRect(feedX - 18, feedY - 14, 36, 28);
    if (!hasPartInGrip || phase === 'TO_BELT' || phase === 'PLACE_DOWN') {
      cCtx.fillStyle = pal.arc;
      cCtx.globalAlpha = 0.22;
      cCtx.fillRect(feedX - 9, feedY - 6, 18, 12);
      cCtx.globalAlpha = 1;
      cCtx.strokeStyle = pal.arc;
      cCtx.lineWidth = 1.25;
      cCtx.strokeRect(feedX - 9, feedY - 6, 18, 12);
    }
    cCtx.font = `500 10px ${MONO_FONT}`;
    cCtx.textAlign = 'center';
    cCtx.fillStyle = pal.ink3;
    cCtx.fillText('FEEDER', feedX, feedY + 26);

    // 2-Link Analytical IK SCARA Arm
    const baseX = beltLeft + 0.44 * beltW;
    const baseY = h * 0.24;
    const targetX = beltLeft + scaraPos[0] * beltW;
    const targetY = h * scaraPos[1];

    const maxReach = Math.max(
      Math.hypot(feedX - baseX, feedY - baseY),
      Math.hypot(beltLeft + PLACE_PT[0] * beltW - baseX, h * PLACE_PT[1] - baseY),
    );
    const L1 = Math.max(46, maxReach * 0.62);
    const L2 = Math.max(42, maxReach * 0.56);

    const dx = targetX - baseX, dy = targetY - baseY;
    const dist = Math.max(Math.abs(L1 - L2) + 4, Math.min(L1 + L2 - 2, Math.hypot(dx, dy)));
    const cosQ2 = Math.max(-1, Math.min(1, (dist * dist - L1 * L1 - L2 * L2) / (2 * L1 * L2)));
    const q2 = -Math.acos(cosQ2);
    const q1 = Math.atan2(dy, dx) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));

    const elbowX = baseX + L1 * Math.cos(q1);
    const elbowY = baseY + L1 * Math.sin(q1);
    const tcpX = elbowX + L2 * Math.cos(q1 + q2);
    const tcpY = elbowY + L2 * Math.sin(q1 + q2);

    cCtx.strokeStyle = pal.rule;
    cCtx.lineWidth = 0.65;
    cCtx.setLineDash([2, 4]);
    cCtx.beginPath();
    cCtx.arc(baseX, baseY, L1 + L2 - 4, 0.25, Math.PI - 0.15);
    cCtx.stroke();
    cCtx.setLineDash([]);

    const drawArmLink = (x1: number, y1: number, x2: number, y2: number, halfW: number, strokeCol: string) => {
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const len = Math.hypot(x2 - x1, y2 - y1);
      cCtx.save();
      cCtx.translate(x1, y1);
      cCtx.rotate(ang);
      cCtx.fillStyle = pal.surface;
      cCtx.strokeStyle = strokeCol;
      cCtx.lineWidth = 1.4;
      cCtx.beginPath();
      cCtx.roundRect(-halfW, -halfW, len + halfW * 2, halfW * 2, halfW);
      cCtx.fill();
      cCtx.stroke();
      cCtx.strokeStyle = pal.gold;
      cCtx.lineWidth = 0.85;
      cCtx.beginPath();
      cCtx.moveTo(halfW * 0.6, 0);
      cCtx.lineTo(len - halfW * 0.6, 0);
      cCtx.stroke();
      cCtx.restore();
    };

    drawArmLink(baseX, baseY, elbowX, elbowY, 7.5, pal.ink);
    drawArmLink(elbowX, elbowY, tcpX, tcpY, 5.5, scaraBusy ? pal.gold : pal.ink2);

    cCtx.fillStyle = pal.surface;
    cCtx.strokeStyle = pal.gold;
    cCtx.lineWidth = 1.8;
    cCtx.beginPath();
    cCtx.arc(baseX, baseY, 12, 0, Math.PI * 2);
    cCtx.fill(); cCtx.stroke();
    cCtx.fillStyle = pal.gold;
    cCtx.beginPath();
    cCtx.arc(baseX, baseY, 3.5, 0, Math.PI * 2);
    cCtx.fill();

    cCtx.fillStyle = pal.surface;
    cCtx.strokeStyle = pal.arc;
    cCtx.lineWidth = 1.5;
    cCtx.beginPath();
    cCtx.arc(elbowX, elbowY, 6.5, 0, Math.PI * 2);
    cCtx.fill(); cCtx.stroke();

    if (hasPartInGrip) {
      cCtx.fillStyle = pal.arc;
      cCtx.globalAlpha = 0.32;
      cCtx.fillRect(tcpX - 9, tcpY - 6, 18, 12);
      cCtx.globalAlpha = 1;
      cCtx.strokeStyle = pal.arc;
      cCtx.lineWidth = 1.5;
      cCtx.strokeRect(tcpX - 9, tcpY - 6, 18, 12);
    }

    const quillR = 5.5 + scaraZ * 2.2;
    cCtx.fillStyle = pal.surface;
    cCtx.strokeStyle = gripCmd ? pal.red : pal.arc;
    cCtx.lineWidth = 1.8;
    cCtx.beginPath();
    cCtx.arc(tcpX, tcpY, quillR, 0, Math.PI * 2);
    cCtx.fill(); cCtx.stroke();
    cCtx.fillStyle = gripCmd ? pal.red : pal.arc;
    cCtx.beginPath();
    cCtx.arc(tcpX, tcpY, 2.4, 0, Math.PI * 2);
    cCtx.fill();

    cCtx.font = `600 10px ${MONO_FONT}`;
    cCtx.textAlign = 'left';
    cCtx.fillStyle = pal.ink3;
    cCtx.fillText('SCARA 4-AXIS', baseX + 18, baseY + 3);
  };

  const render = (advance: boolean) => {
    if (advance) {
      stepSimulation(0.016);
      t += 0.016;
    }
    drawFBD();
    drawWorkcell();
  };

  const { reducedMotion } = startVisibleLoop(root, render, () => {
    phase = 'TO_BELT';
    scaraPos = lerp2(FEEDER_PT, PLACE_PT, 0.55);
    hasPartInGrip = true;
    gripCmd = true;
    scaraBusy = true;
    partSns = true;
    tonQ = true;
    tonET = PT_SEC;
    beltRun = false;
  });

  runBtn.addEventListener('click', () => {
    autoRun = !autoRun;
    runBtn.dataset.on = String(autoRun);
    runBtn.textContent = autoRun ? 'AUTO_RUN: ON' : 'AUTO_RUN: HALT';
    if (!autoRun) stateEl.textContent = 'HALT · INTERLOCK';
    if (reducedMotion) render(false);
  });
}
