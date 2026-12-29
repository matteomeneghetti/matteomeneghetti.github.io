import { MONO_FONT, bindHiDPI, createPaletteObserver, startVisibleLoop } from '../../../lib/canvas';

/**
 * 4-unit Piccolo bioreactor fleet + live Piccolo OS online multi-channel trend monitor.
 * Tweak vessel presets directly in `FLEET_PRESETS` below.
 */

interface VesselUnit {
  id: string;
  state: string;
  baseT: number;
  basePh: number;
  baseDo: number;
  rpm: number;
  level: number;
  phase: number;
  profile: 'exp' | 'fed' | 'ino' | 'har';
  histT: number[];
  histPh: number[];
  histDo: number[];
}

const TREND_LEN = 140;

const FLEET_PRESETS: Omit<VesselUnit, 'histT' | 'histPh' | 'histDo'>[] = [
  { id: 'PIC-01', state: 'EXPONENTIAL', baseT: 37.0, basePh: 7.02, baseDo: 42.0, rpm: 420, level: 0.72, phase: 0.0, profile: 'exp' },
  { id: 'PIC-02', state: 'FED-BATCH',   baseT: 36.9, basePh: 6.98, baseDo: 35.5, rpm: 520, level: 0.80, phase: 1.4, profile: 'fed' },
  { id: 'PIC-03', state: 'INOCULATION', baseT: 37.0, basePh: 7.06, baseDo: 64.0, rpm: 310, level: 0.56, phase: 2.8, profile: 'ino' },
  { id: 'PIC-04', state: 'HARVEST RDY', baseT: 32.4, basePh: 7.11, baseDo: 56.5, rpm: 240, level: 0.84, phase: 4.1, profile: 'har' },
];

function sampleUnit(u: VesselUnit, tick: number) {
  const s = tick + u.phase;
  let temp = u.baseT + Math.sin(s * 0.55) * 0.12;
  let ph = u.basePh + Math.sin(s * 0.9) * 0.03;
  let doVal = u.baseDo + Math.sin(s * 0.75) * 3.8 + Math.cos(s * 1.6) * 1.4;
  if (u.profile === 'fed') {
    const pulse = Math.pow(Math.max(0, Math.sin(s * 0.85)), 4);
    doVal -= pulse * 9.5;
    ph -= pulse * 0.06;
  } else if (u.profile === 'har') {
    temp = 32.4 + Math.cos(s * 0.35) * 0.35;
    doVal = 56.5 + Math.sin(s * 0.45) * 2.2;
  } else if (u.profile === 'ino') {
    doVal = 64.0 - Math.sin(s * 0.5) * 4.5;
  }
  return { temp, ph, doVal };
}

export function mountPiccoloFleet(root: HTMLElement) {
  const fleetCanvas = root.querySelector<HTMLCanvasElement>('[data-fleet-canvas]');
  const trendCanvas = root.querySelector<HTMLCanvasElement>('[data-trend-canvas]');
  if (!fleetCanvas || !trendCanvas) return;

  const { ctx: fCtx, getSize: getFleetSize } = bindHiDPI(fleetCanvas, 460, 188);
  const { ctx: trCtx, getSize: getTrendSize } = bindHiDPI(trendCanvas, 440, 128);

  const elUnit = root.querySelector<HTMLElement>('[data-trend-unit]')!;
  const elState = root.querySelector<HTMLElement>('[data-trend-state]')!;
  const elTemp = root.querySelector<HTMLElement>('[data-v-temp]')!;
  const elPh = root.querySelector<HTMLElement>('[data-v-ph]')!;
  const elDo = root.querySelector<HTMLElement>('[data-v-do]')!;
  const elRpm = root.querySelector<HTMLElement>('[data-v-rpm]')!;
  const btns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-vessel]'));

  const units: VesselUnit[] = FLEET_PRESETS.map((p) => ({ ...p, histT: [], histPh: [], histDo: [] }));
  units.forEach((u) => {
    for (let k = -TREND_LEN; k < 0; k++) {
      const s = sampleUnit(u, k * 0.06);
      u.histT.push(s.temp);
      u.histPh.push(s.ph);
      u.histDo.push(s.doVal);
    }
  });

  let selected = 0;
  let tick = 0;
  let accum = 0;

  const getPalette = createPaletteObserver(() => {
    if (reducedMotion) render(false);
  });

  const updateReadout = () => {
    const u = units[selected];
    elUnit.textContent = u.id;
    elState.textContent = u.state;
    elTemp.textContent = `${u.histT[u.histT.length - 1].toFixed(1)}°C`;
    elPh.textContent = `${u.histPh[u.histPh.length - 1].toFixed(2)}`;
    elDo.textContent = `${u.histDo[u.histDo.length - 1].toFixed(1)}%`;
    elRpm.textContent = `${u.rpm}`;
  };

  const render = (advance: boolean) => {
    const pal = getPalette();

    if (advance) {
      accum += 0.016;
      if (accum >= 0.06) {
        accum = 0;
        units.forEach((u) => {
          const s = sampleUnit(u, tick);
          u.histT.push(s.temp); u.histT.shift();
          u.histPh.push(s.ph); u.histPh.shift();
          u.histDo.push(s.doVal); u.histDo.shift();
        });
        updateReadout();
      }
    }

    // Left: 4 Minimalist Bioreactors
    const { w, h } = getFleetSize();
    fCtx.clearRect(0, 0, w, h);

    const padX = Math.min(24, w * 0.05);
    const colW = (w - padX * 2) / 4;
    const railY = 16;
    const firstX = padX + colW * 0.5;
    const lastX = padX + colW * 3.5;

    fCtx.strokeStyle = pal.rule;
    fCtx.lineWidth = 1;
    fCtx.beginPath();
    fCtx.moveTo(firstX, railY);
    fCtx.lineTo(lastX, railY);
    fCtx.stroke();

    fCtx.setLineDash([3, 4]);
    fCtx.beginPath();
    fCtx.moveTo(lastX, railY);
    fCtx.lineTo(w - 2, railY);
    fCtx.stroke();
    fCtx.setLineDash([]);

    const pulseX = firstX + ((tick * 52) % Math.max(10, w - firstX));
    fCtx.fillStyle = pal.arc;
    fCtx.beginPath();
    fCtx.arc(pulseX, railY, 2.5, 0, Math.PI * 2);
    fCtx.fill();

    const vW = Math.min(60, colW * 0.64);
    const vH = Math.min(96, h - 82);
    const topY = 46;

    units.forEach((u, i) => {
      const cx = padX + colW * (i + 0.5);
      const leftX = cx - vW / 2;
      const isSel = i === selected;

      fCtx.strokeStyle = isSel ? pal.arc : pal.rule;
      fCtx.lineWidth = 1;
      fCtx.beginPath();
      fCtx.moveTo(cx, railY);
      fCtx.lineTo(cx, topY - 6);
      fCtx.stroke();

      fCtx.fillStyle = isSel ? pal.arc : pal.gold;
      fCtx.fillRect(leftX - 3, topY - 5, vW + 6, 3.5);

      const fillH = vH * u.level;
      const liqY = topY + vH - fillH + Math.sin(tick * 1.1 + u.phase) * 1.5;

      fCtx.save();
      fCtx.beginPath();
      fCtx.moveTo(leftX + 1, topY + 1);
      fCtx.lineTo(leftX + 1, topY + vH - 11);
      fCtx.quadraticCurveTo(leftX + 1, topY + vH - 1, leftX + 11, topY + vH - 1);
      fCtx.lineTo(leftX + vW - 11, topY + vH - 1);
      fCtx.quadraticCurveTo(leftX + vW - 1, topY + vH - 1, leftX + vW - 1, topY + vH - 11);
      fCtx.lineTo(leftX + vW - 1, topY + 1);
      fCtx.closePath();
      fCtx.clip();

      fCtx.fillStyle = isSel ? pal.arc : pal.gold;
      fCtx.globalAlpha = isSel ? 0.16 : 0.08;
      fCtx.fillRect(leftX, liqY, vW, topY + vH - liqY);

      fCtx.globalAlpha = isSel ? 0.9 : 0.55;
      fCtx.strokeStyle = isSel ? pal.arc : pal.gold;
      fCtx.lineWidth = 1.25;
      fCtx.beginPath();
      fCtx.moveTo(leftX, liqY);
      fCtx.lineTo(leftX + vW, liqY);
      fCtx.stroke();

      fCtx.globalAlpha = isSel ? 0.65 : 0.3;
      fCtx.strokeStyle = pal.ink;
      fCtx.lineWidth = 1;
      fCtx.beginPath();
      fCtx.moveTo(cx, topY);
      fCtx.lineTo(cx, topY + vH - 17);
      fCtx.stroke();

      const span = Math.abs(Math.cos(tick * (u.rpm / 95) + u.phase)) * (vW * 0.22) + 3;
      fCtx.lineWidth = 1.5;
      fCtx.beginPath();
      fCtx.moveTo(cx - span, topY + vH - 22);
      fCtx.lineTo(cx + span, topY + vH - 22);
      fCtx.stroke();
      fCtx.restore();

      fCtx.strokeStyle = isSel ? pal.arc : pal.rule;
      fCtx.lineWidth = isSel ? 1.6 : 1;
      fCtx.beginPath();
      fCtx.moveTo(leftX, topY);
      fCtx.lineTo(leftX, topY + vH - 11);
      fCtx.quadraticCurveTo(leftX, topY + vH, leftX + 11, topY + vH);
      fCtx.lineTo(leftX + vW - 11, topY + vH);
      fCtx.quadraticCurveTo(leftX + vW, topY + vH, leftX + vW, topY + vH - 11);
      fCtx.lineTo(leftX + vW, topY);
      fCtx.stroke();

      fCtx.fillStyle = isSel ? pal.ink : pal.ink3;
      fCtx.font = `${isSel ? '600' : '400'} 11px ${MONO_FONT}`;
      fCtx.textAlign = 'center';
      fCtx.fillText(u.id, cx, topY + vH + 22);
    });

    // Right: Live Online Multi-Channel Trend Monitor
    const { w: tw, h: th } = getTrendSize();
    trCtx.clearRect(0, 0, tw, th);

    for (let r = 0; r < 4; r++) {
      const gy = 12 + (r / 3) * (th - 24);
      trCtx.strokeStyle = pal.rule;
      trCtx.lineWidth = 0.6;
      trCtx.beginPath();
      trCtx.moveTo(0, gy);
      trCtx.lineTo(tw, gy);
      trCtx.stroke();
    }

    const cur = units[selected];
    const drawSeries = (arr: number[], minV: number, maxV: number, color: string, lw: number) => {
      trCtx.strokeStyle = color;
      trCtx.lineWidth = lw;
      trCtx.beginPath();
      for (let i = 0; i < arr.length; i++) {
        const x = (i / (arr.length - 1)) * (tw - 8);
        const norm = Math.max(0, Math.min(1, (arr[i] - minV) / (maxV - minV)));
        const y = th - 12 - norm * (th - 24);
        if (i === 0) trCtx.moveTo(x, y);
        else trCtx.lineTo(x, y);
      }
      trCtx.stroke();
      const lastNorm = Math.max(0, Math.min(1, (arr[arr.length - 1] - minV) / (maxV - minV)));
      trCtx.fillStyle = color;
      trCtx.beginPath();
      trCtx.arc(tw - 8, th - 12 - lastNorm * (th - 24), 3, 0, Math.PI * 2);
      trCtx.fill();
    };

    drawSeries(cur.histT, 30.0, 40.0, pal.gold, 1.5);
    drawSeries(cur.histPh, 6.65, 7.35, pal.red, 1.5);
    drawSeries(cur.histDo, 15.0, 80.0, pal.arc, 2.0);

    if (advance) tick += 0.016;
  };

  updateReadout();
  const { reducedMotion } = startVisibleLoop(root, render);

  const selectVessel = (idx: number) => {
    selected = idx;
    btns.forEach((b) => {
      const on = Number(b.dataset.vessel) === idx;
      b.dataset.selected = String(on);
      b.setAttribute('aria-selected', String(on));
    });
    updateReadout();
    if (reducedMotion) render(false);
  };

  btns.forEach((b) => b.addEventListener('click', () => selectVessel(Number(b.dataset.vessel))));
  fleetCanvas.addEventListener('click', (e) => {
    const rect = fleetCanvas.getBoundingClientRect();
    selectVessel(Math.max(0, Math.min(3, Math.floor(((e.clientX - rect.left) / rect.width) * 4))));
  });
}
