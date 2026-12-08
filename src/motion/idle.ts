// Idle input + the one "Pause motion" switch (WCAG 2.2.2). t in seconds; x, y in -0.5..0.5 (lagged).
import { gsap } from 'gsap';
import { onScroll, prefersReducedMotion, isTouch } from '../engine';

export const idle = { t: 0, x: 0, y: 0 };
const KEY = 'motion-paused';
let paused = false;
const subs = new Set<(p: boolean) => void>();
export const isPaused = () => paused || prefersReducedMotion();
export const onPauseChange = (fn: (p: boolean) => void) => { subs.add(fn); return () => subs.delete(fn); };
export function setPaused(p: boolean) {
  paused = p;
  try { localStorage.setItem(KEY, p ? '1' : '0'); } catch {}
  document.documentElement.classList.toggle('motion-paused', p);
  subs.forEach((fn) => fn(p));
}

export function startIdle() {
  try { paused = localStorage.getItem(KEY) === '1'; } catch {}
  document.documentElement.classList.toggle('motion-paused', paused);
  if (prefersReducedMotion()) return;
  const touch = isTouch();
  const aim = { x: 0, y: 0 };
  if (touch) onScroll(({ velocity }) => { aim.y = gsap.utils.clamp(-0.5, 0.5, velocity / 40); });
  else addEventListener('pointermove', (e) => { aim.x = e.clientX / innerWidth - 0.5; aim.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  gsap.ticker.add((t) => {
    const r = gsap.ticker.deltaRatio();
    if (touch) aim.y *= Math.pow(0.9, r);
    const k = 1 - Math.pow(0.95, r);
    idle.t = t; idle.x += (aim.x - idle.x) * k; idle.y += (aim.y - idle.y) * k;
  });
}
