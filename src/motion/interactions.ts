// Micro-interactions (one treatment per role): button fill from the pointer's side, the index
// preview that follows the pointer, real-number counters, placeholder typing, the pause switch.
import { gsap } from 'gsap';
import { onPage, isTouch, prefersReducedMotion, ease } from '../engine';
import { isPaused, onPauseChange, setPaused } from './idle';

export const buttonFill = () => onPage(() => {
  if (isTouch() || prefersReducedMotion()) return;
  const off: (() => void)[] = [];
  document.querySelectorAll<HTMLElement>('[data-fill]').forEach((btn) => {
    const fill = btn.querySelector<HTMLElement>('.btn__fill');
    if (!fill) return;
    const from = (e: PointerEvent) => { const r = btn.getBoundingClientRect(); return `${e.clientX - r.left}px ${e.clientY - r.top}px`; };
    let closed = true;
    const open = (at: string) => {
      if (closed) gsap.set(fill, { clipPath: `circle(0% at ${at})` });
      closed = false;
      btn.classList.add('is-filled');
      gsap.to(fill, { clipPath: `circle(150% at ${at})`, duration: 0.6, ease: ease.soft, overwrite: true });
    };
    const close = (at: string) => {
      btn.classList.remove('is-filled');
      gsap.to(fill, { clipPath: `circle(0% at ${at})`, duration: 0.5, ease: ease.soft, overwrite: true, onComplete: () => { closed = true; } });
    };
    const enter = (e: PointerEvent) => open(from(e));
    const leave = (e: PointerEvent) => close(from(e));
    const focus = () => btn.matches(':focus-visible') && open('50% 50%');
    const blur = () => close('50% 50%');
    btn.addEventListener('pointerenter', enter); btn.addEventListener('pointerleave', leave);
    btn.addEventListener('focus', focus); btn.addEventListener('blur', blur);
    off.push(() => {
      btn.removeEventListener('pointerenter', enter); btn.removeEventListener('pointerleave', leave);
      btn.removeEventListener('focus', focus); btn.removeEventListener('blur', blur);
    });
  });
  return () => off.forEach((f) => f());
});

export const counters = () => onPage(() => {
  if (prefersReducedMotion()) return;
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const final = el.dataset.count!;
    const n = parseFloat(final);
    const suffix = final.replace(/^[\d.]+/, '');
    const o = { v: 0 };
    el.textContent = `0${suffix}`;
    gsap.to(o, {
      v: n, duration: 1.6, ease: ease.out,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      onUpdate: () => { el.textContent = `${Math.round(o.v)}${suffix}`; },
      onComplete: () => { el.textContent = final; },
    });
  });
});

/** The hero field types real questions at rest (the concept's idle state). Stops on focus or pause. */
export const placeholderTyping = (questions: string[]) => onPage(() => {
  const input = document.querySelector<HTMLInputElement>('[data-typing]');
  if (!input || prefersReducedMotion()) return;
  const base = input.placeholder;
  let i = 0, ch = 0, dir = 1, hold = 0, last = 0;
  const tick = (t: number) => {
    if (document.activeElement === input || input.value || isPaused()) { if (input.placeholder !== base) input.placeholder = base; return; }
    if (t - last < (dir > 0 ? 0.055 : 0.025)) return;
    last = t;
    if (hold > 0) { hold -= 1; return; }
    const q = questions[i % questions.length];
    ch += dir;
    if (ch >= q.length) { dir = -1; hold = 40; }
    if (ch <= 0) { dir = 1; i += 1; hold = 10; }
    input.placeholder = q.slice(0, Math.max(0, ch)) || base;
  };
  gsap.ticker.add(tick);
  return () => { gsap.ticker.remove(tick); input.placeholder = base; };
});

/** One switch pauses the dot portrait, the project videos, the typing and the breathing question. */
export const motionToggle = () => onPage(() => {
  const toggles = [...document.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]')];
  const videos = [...document.querySelectorAll<HTMLVideoElement>('[data-motion-video]')];
  const apply = (p: boolean) => {
    videos.forEach((v) => { if (p) v.pause(); else v.play().catch(() => {}); });
    toggles.forEach((b) => {
      b.setAttribute('aria-pressed', String(p));
      const l = b.querySelector('[data-motion-toggle-label]');
      if (l) l.textContent = p ? 'Play motion' : 'Pause motion';
    });
  };
  if (prefersReducedMotion()) {
    videos.forEach((v) => { v.removeAttribute('autoplay'); v.pause(); });
    toggles.forEach((b) => { b.setAttribute('aria-pressed', 'true'); const l = b.querySelector('[data-motion-toggle-label]'); if (l) l.textContent = 'Play motion'; });
    const play = () => { videos.forEach((v) => (v.paused ? v.play().catch(() => {}) : v.pause())); toggles.forEach((b) => b.setAttribute('aria-pressed', String(videos[0]?.paused ?? true))); };
    toggles.forEach((b) => b.addEventListener('click', play));
    return () => toggles.forEach((b) => b.removeEventListener('click', play));
  }
  apply(isPaused());
  const click = () => setPaused(!isPaused());
  toggles.forEach((b) => b.addEventListener('click', click));
  const off = onPauseChange(apply);
  return () => { toggles.forEach((b) => b.removeEventListener('click', click)); off(); };
});
