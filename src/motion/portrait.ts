// Hero portrait: the photo scatters into a dot head that looks at the pointer, and settles back into the
// photo on hover, tap or Enter. The <img> stays underneath, so without WebGL (or JS) it is just the photo.
import { onPage, prefersReducedMotion } from '../engine';
import { isPaused, onPauseChange } from './idle';
import type { Head } from './head';

export const portrait = () => onPage(() => {
  const box = document.querySelector<HTMLElement>('[data-head]');
  const img = box?.querySelector('img');
  if (!box || !img) return;
  let gone = false;
  let head: Head | undefined;
  const off: (() => void)[] = [];

  const start = async () => {
    const [{ createHead }, data] = await Promise.all([
      import('./head'),
      fetch(box.dataset.head!).then((r) => { if (!r.ok) throw new Error(`head ${r.status}`); return r.arrayBuffer(); }),
      img.decode(),
    ]);
    if (gone) return;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'portrait__swap';
    btn.setAttribute('aria-label', 'Show photo instead of dots');
    btn.setAttribute('aria-pressed', 'false');
    box.append(canvas, btn);
    off.push(() => { canvas.remove(); btn.remove(); box.classList.remove('is-live'); });
    const h = head = createHead(canvas, data, img);
    box.classList.add('is-live');
    h.setPaused(isPaused());
    off.push(onPauseChange((p) => h.setPaused(p)));

    let pin = false, over = false, moved = false;
    let from: [number, number] | null = null;
    const show = () => { h.setPhoto(pin || over); btn.setAttribute('aria-pressed', String(pin)); };
    const mouse = (on: boolean) => (e: PointerEvent) => { if (e.pointerType === 'mouse') { over = on; show(); } };
    btn.addEventListener('pointerenter', mouse(true));
    btn.addEventListener('pointerleave', mouse(false));
    btn.addEventListener('pointerdown', (e) => { moved = false; if (e.pointerType !== 'mouse') from = [e.clientX, e.clientY]; });
    btn.addEventListener('pointermove', (e) => {
      if (!from) return;
      if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 8) moved = true;
      const r = btn.getBoundingClientRect();
      if (moved) h.hold((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
    });
    const up = () => { from = null; h.release(); };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('click', (e) => {
      if (moved) { moved = false; return; } // end of a drag
      if (over && e.detail) return; // a mouse click: hover already shows the photo
      pin = !pin; show();
    });
    const look = (e: PointerEvent) => { if (e.pointerType === 'mouse') h.look(e.clientX, e.clientY); };
    const forget = () => h.forget();
    addEventListener('pointermove', look, { passive: true });
    document.documentElement.addEventListener('pointerleave', forget);
    off.push(() => { removeEventListener('pointermove', look); document.documentElement.removeEventListener('pointerleave', forget); });
  };

  // After the page has loaded and the hero intro has played, so it never competes with the content.
  let timer = 0;
  const later = () => { timer = window.setTimeout(() => start().catch(() => off.splice(0).forEach((f) => f())), prefersReducedMotion() ? 0 : 1400); };
  if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
  return () => { gone = true; clearTimeout(timer); removeEventListener('load', later); head?.destroy(); off.splice(0).forEach((f) => f()); };
});
