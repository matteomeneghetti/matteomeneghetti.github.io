import { HERO, type HeroDomainId } from '../../../data/site';
import { bindHiDPI, createPaletteObserver, startVisibleLoop, type ThemePalette } from '../../../lib/canvas';
import { type Camera3D, type Vec3, proj } from '../../../lib/math3d';
import { drawBiotechScene } from './biotech';
import { drawEmbeddedScene } from './embedded';
import { drawRoboticsScene } from './robotics';
import { drawSoftwareScene } from './software';

/**
 * Restrained Obsidian-mode holotable projection floor pool, feathered upward
 * optical haze, and subtle emitter azimuth ticks drawn beneath the 3D scene.
 */
function drawHolotableUnderlay(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pal: ThemePalette,
  model: HeroDomainId,
) {
  if (!pal.isDark) return;

  const baseY =
    model === 'deeptech'
      ? proj([0, 1.16, 0], { ...cam, scale: cam.scale * 1.02, cy: cam.cy + 12 }).y
      : model === 'robotics'
        ? proj([0, 0.82, 0], { ...cam, scale: cam.scale * 1.16, cy: cam.cy + 2 }).y
        : model === 'embedded'
          ? proj([0.08, 0.26, 0.04], { ...cam, scale: cam.scale * 1.24, cy: cam.cy + 2 }).y
          : proj([0, 0.86, 0.24], { ...cam, scale: cam.scale * 0.96 }).y;

  const rx = Math.min(cam.w * 0.28, 175);
  const ry = rx * 0.24;

  ctx.save();

  // 1. Feathered optical holoprojector haze rising seamlessly above the emitter pad (no hard cone edges)
  const hazeCenterY = baseY - cam.h * 0.24;
  const hazeRx = rx * 0.92;
  const hazeRy = Math.min(cam.h * 0.42, baseY - 24);
  if (hazeRy > 20) {
    ctx.save();
    ctx.translate(cam.cx, hazeCenterY);
    ctx.scale(1, hazeRy / hazeRx);
    const haze = ctx.createRadialGradient(0, hazeRx * 0.25, hazeRx * 0.04, 0, 0, hazeRx);
    haze.addColorStop(0, 'rgba(56, 217, 245, 0.11)');
    haze.addColorStop(0.45, 'rgba(56, 217, 245, 0.045)');
    haze.addColorStop(0.78, 'rgba(56, 217, 245, 0.012)');
    haze.addColorStop(1, 'rgba(56, 217, 245, 0)');
    ctx.fillStyle = haze;
    ctx.beginPath();
    ctx.arc(0, 0, hazeRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Soft elliptical arc-cyan emitter light pool directly beneath the model
  ctx.save();
  ctx.translate(cam.cx, baseY);
  ctx.scale(1, ry / rx);
  const pool = ctx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
  pool.addColorStop(0, 'rgba(56, 217, 245, 0.24)');
  pool.addColorStop(0.45, 'rgba(56, 217, 245, 0.08)');
  pool.addColorStop(1, 'rgba(56, 217, 245, 0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Crisp emitter azimuth tick marks around the projection rim
  ctx.strokeStyle = 'rgba(56, 217, 245, 0.24)';
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    ctx.beginPath();
    ctx.moveTo(cam.cx + c * rx * 0.86, baseY + s * ry * 0.86);
    ctx.lineTo(cam.cx + c * rx * 0.95, baseY + s * ry * 0.95);
    ctx.stroke();
  }

  ctx.restore();
}

/** Mounts the draggable 3D HeroStage controller onto `[data-hero-stage]`. */
export function mountHeroStage(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-holo-canvas]');
  if (!canvas) return;

  const { ctx, getSize } = bindHiDPI(canvas, 640, 360);
  const tabBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-holo]'));
  const captionPanels = Array.from(root.querySelectorAll<HTMLElement>('[data-caption-panel]'));

  const domainsById = Object.fromEntries(HERO.domains.map((d) => [d.id, d]));
  let model: HeroDomainId = HERO.domains[0].id;
  let yaw = domainsById[model].defaultYaw;
  let pitch = domainsById[model].defaultPitch;
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let t = 0;
  const armTrail: Vec3[] = [];

  const getPalette = createPaletteObserver(() => {
    if (reducedMotion) drawFrame(false);
  });

  const drawFrame = (advance: boolean) => {
    const { w, h } = getSize();
    ctx.clearRect(0, 0, w, h);

    const cam: Camera3D = {
      yaw,
      pitch,
      cx: w * 0.5,
      cy: h * 0.5,
      scale: Math.min(w * 0.21, h * 0.385, 134),
      w,
      h,
    };
    const pal = getPalette();

    drawHolotableUnderlay(ctx, cam, pal, model);

    if (model === 'deeptech') drawBiotechScene(ctx, cam, pal, t);
    else if (model === 'robotics') drawRoboticsScene(ctx, cam, pal, t, armTrail);
    else if (model === 'embedded') drawEmbeddedScene(ctx, cam, pal, t);
    else drawSoftwareScene(ctx, cam, pal, t);

    if (advance) {
      if (!isDragging) {
        yaw +=
          model === 'software' || model === 'embedded'
            ? Math.cos(t * 0.34) * 0.0020
            : model === 'deeptech'
              ? 0.0058
              : 0.0040;
      }
      t += 0.016;
    }
  };

  const { reducedMotion } = startVisibleLoop(canvas, drawFrame);

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.holo as HeroDomainId;
      const cfg = domainsById[next];
      if (!cfg) return;
      model = next;
      tabBtns.forEach((b) => {
        const on = b === btn;
        b.dataset.active = String(on);
        b.setAttribute('aria-selected', String(on));
      });
      captionPanels.forEach((panel) => {
        const on = panel.dataset.captionPanel === next;
        panel.dataset.active = String(on);
        panel.setAttribute('aria-hidden', String(!on));
        const link = panel.querySelector<HTMLAnchorElement>('a');
        if (link) link.tabIndex = on ? 0 : -1;
      });
      pitch = cfg.defaultPitch;
      yaw = cfg.defaultYaw;
      if (next === 'robotics') armTrail.length = 0;
      drawFrame(false);
    });
  });

  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    yaw += (e.clientX - lastX) * 0.01;
    pitch = Math.max(-0.82, Math.min(0.92, pitch + (e.clientY - lastY) * 0.008));
    lastX = e.clientX;
    lastY = e.clientY;
    if (reducedMotion) drawFrame(false);
  });
  canvas.addEventListener('pointerup', () => (isDragging = false));
  canvas.addEventListener('pointercancel', () => (isDragging = false));
}
