import { MONO_FONT, bindHiDPI, createPaletteObserver, startVisibleLoop } from '../../../lib/canvas';

/**
 * Interactive ForceCAST Closed-Loop PID Force Control simulation.
 * Defaults to a crisp underdamped tuning with derivative-on-measurement.
 * Adjust default gains or plant constants directly below.
 */

export const DEFAULT_PID_GAINS = { kp: 32.0, ki: 24.0, kd: 0.8 } as const;

const PLANT = { mass: 0.48, damping: 1.35, stiffness: 1.8, maxTorque: 180 };
const HIST_LEN = 280;

export function mountForceControlSim(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-pid-canvas]');
  if (!canvas) return;

  const { ctx, getSize } = bindHiDPI(canvas, 900, 215);
  const elRef = root.querySelector<HTMLElement>('[data-pid-ref]')!;
  const elAct = root.querySelector<HTMLElement>('[data-pid-act]')!;
  const elErr = root.querySelector<HTMLElement>('[data-pid-err]')!;
  const slKp = root.querySelector<HTMLInputElement>('[data-sl-kp]')!;
  const slKi = root.querySelector<HTMLInputElement>('[data-sl-ki]')!;
  const slKd = root.querySelector<HTMLInputElement>('[data-sl-kd]')!;
  const valKp = root.querySelector<HTMLElement>('[data-val-kp]')!;
  const valKi = root.querySelector<HTMLElement>('[data-val-ki]')!;
  const valKd = root.querySelector<HTMLElement>('[data-val-kd]')!;

  let kp: number = DEFAULT_PID_GAINS.kp;
  let ki: number = DEFAULT_PID_GAINS.ki;
  let kd: number = DEFAULT_PID_GAINS.kd;

  let fRef = 14.0;
  let fAct = 4.0;
  let fVel = 0.0;
  let fInt = (PLANT.stiffness * 4.0) / ki;
  let uCtrl = 0.0;
  let impulse = 0.0;
  let stepTimer = 0;

  const histRef = new Array<number>(HIST_LEN).fill(4.0);
  const histAct = new Array<number>(HIST_LEN).fill(4.0);
  const histU = new Array<number>(HIST_LEN).fill(0);

  const getPalette = createPaletteObserver(() => {
    if (reducedMotion) draw(false);
  });

  const syncSliders = () => {
    kp = parseFloat(slKp.value);
    ki = parseFloat(slKi.value);
    kd = parseFloat(slKd.value);
    valKp.textContent = kp.toFixed(1);
    valKi.textContent = ki.toFixed(1);
    valKd.textContent = kd.toFixed(1);
  };
  [slKp, slKi, slKd].forEach((sl) => sl.addEventListener('input', syncSliders));

  root.querySelector('[data-pid-reset]')?.addEventListener('click', () => {
    slKp.value = String(DEFAULT_PID_GAINS.kp);
    slKi.value = String(DEFAULT_PID_GAINS.ki);
    slKd.value = String(DEFAULT_PID_GAINS.kd);
    syncSliders();
    fRef = fRef > 10 ? 4.0 : 14.0;
    stepTimer = 0;
  });
  root.querySelector('[data-pid-disturb]')?.addEventListener('click', () => {
    impulse = (fAct > 9 ? -1 : 1) * 195;
  });
  root.querySelector('[data-pid-step]')?.addEventListener('click', () => {
    fRef = fRef > 10 ? 4.0 : 14.0;
    stepTimer = 0;
  });

  const stepPhysics = () => {
    const dt = 0.016;
    stepTimer += dt;
    if (stepTimer > 4.8) {
      fRef = fRef > 10 ? 4.0 : 14.0;
      stepTimer = 0;
    }
    const subDt = dt / 4;
    for (let s = 0; s < 4; s++) {
      const err = fRef - fAct;
      fInt = Math.max(-40, Math.min(40, fInt + err * subDt));
      uCtrl = kp * err + ki * fInt - kd * fVel;
      const uSat = Math.max(-PLANT.maxTorque, Math.min(PLANT.maxTorque, uCtrl));
      const acc = (uSat - PLANT.damping * fVel - PLANT.stiffness * fAct + impulse) / PLANT.mass;
      fVel += acc * subDt;
      fAct = Math.max(-2, Math.min(22, fAct + fVel * subDt));
      impulse *= 0.82;
    }
    histRef.push(fRef); histRef.shift();
    histAct.push(fAct); histAct.shift();
    histU.push(uCtrl); histU.shift();
  };

  const draw = (advance: boolean) => {
    if (advance) stepPhysics();

    const pal = getPalette();
    const { w, h } = getSize();
    ctx.clearRect(0, 0, w, h);

    const mapY = (n: number) => h - 18 - ((n + 2) / 24) * (h - 32);
    ctx.font = `11px ${MONO_FONT}`;
    ctx.textAlign = 'left';

    [0, 5, 10, 15, 20].forEach((val) => {
      const y = mapY(val);
      ctx.strokeStyle = pal.rule;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(36, y);
      ctx.lineTo(w - 6, y);
      ctx.stroke();
      ctx.fillStyle = pal.ink3;
      ctx.fillText(`${val}N`, 2, y + 3.5);
    });

    const plotX = (i: number) => 38 + (i / (HIST_LEN - 1)) * (w - 48);

    // Control effort u(t)
    ctx.strokeStyle = pal.red;
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < HIST_LEN; i++) {
      const uy = h * 0.52 - (Math.max(-PLANT.maxTorque, Math.min(PLANT.maxTorque, histU[i])) / PLANT.maxTorque) * (h * 0.35);
      if (i === 0) ctx.moveTo(plotX(i), uy);
      else ctx.lineTo(plotX(i), uy);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Reference setpoint F_ref
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 1.45;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (let i = 0; i < HIST_LEN; i++) {
      const y = mapY(histRef[i]);
      if (i === 0) ctx.moveTo(plotX(i), y);
      else ctx.lineTo(plotX(i), y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Measured force F(t)
    ctx.strokeStyle = pal.arc;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    for (let i = 0; i < HIST_LEN; i++) {
      const y = mapY(histAct[i]);
      if (i === 0) ctx.moveTo(plotX(i), y);
      else ctx.lineTo(plotX(i), y);
    }
    ctx.stroke();

    ctx.fillStyle = pal.arc;
    ctx.beginPath();
    ctx.arc(plotX(HIST_LEN - 1), mapY(fAct), 3.6, 0, Math.PI * 2);
    ctx.fill();

    elRef.textContent = `${fRef.toFixed(1)} N`;
    elAct.textContent = `${fAct.toFixed(1)} N`;
    elErr.textContent = `${(fRef - fAct).toFixed(1)} N`;
  };

  const { reducedMotion } = startVisibleLoop(root, draw, () => {
    for (let i = 0; i < 160; i++) stepPhysics();
  });
}
