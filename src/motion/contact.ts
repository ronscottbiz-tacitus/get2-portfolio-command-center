// The "Message Ron" panel: opens from any mailto link to Ron, rises like the page curtain, sends
// through /api/contact. What the visitor typed stays put until it has been sent.
import { gsap } from 'gsap';
import { ease, isMobile, isTouch, prefersReducedMotion, startScroll, stopScroll } from '../engine';
import { EMAIL } from '../data/contact';
import { validate, type Errors, type Fields } from '../lib/contact';
import { track } from '../lib/analytics';
import { isPaused } from './idle';

const TITLE = 'What’s on your mind?';
const KEYS = ['name', 'email', 'message'] as const;
const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

export function contactPanel() {
  let from = 'other';
  let openedAt = 0;
  let id = newId();
  let sending = false;

  const panel = () => document.querySelector<HTMLDialogElement>('#reach');
  const get = <T extends HTMLElement>(d: HTMLElement, s: string) => d.querySelector<T>(s)!;
  const still = () => prefersReducedMotion() || isPaused();
  const read = (d: HTMLElement): Fields => {
    const v = new FormData(get<HTMLFormElement>(d, '[data-reach-form]'));
    return { name: String(v.get('name') ?? '').trim(), email: String(v.get('email') ?? '').trim(), message: String(v.get('message') ?? '').trim() };
  };

  function open(d: HTMLDialogElement) {
    if (d.open) return;
    if (!get(d, '[data-reach-done]').hidden) reset(d);
    openedAt ||= performance.now();
    d.showModal();
    d.scrollTop = 0;
    stopScroll();
    // On a phone, focusing a field would throw the keyboard over the panel straight away.
    get(d, isTouch() ? '[data-reach-title]' : '#reach-name').focus({ preventScroll: true });
    gsap.killTweensOf(d);
    if (still()) gsap.fromTo(d, { yPercent: 0, autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, ease: 'none', clearProps: 'all' });
    else {
      gsap.fromTo(d, { yPercent: 100, autoAlpha: 1 }, { yPercent: 0, duration: 0.75, ease: ease.inOut, clearProps: 'all' });
      gsap.fromTo(get(d, '[data-reach-title]'), { '--w': isMobile() ? 90 : 110 }, { '--w': 90, duration: 0.9, delay: 0.45, ease: ease.out });
    }
  }

  function close(d: HTMLDialogElement) {
    if (!d.open) return;
    const done = () => { d.close(); gsap.set(d, { clearProps: 'all' }); startScroll(); };
    gsap.killTweensOf(d);
    if (still()) gsap.to(d, { autoAlpha: 0, duration: 0.15, ease: 'none', onComplete: done });
    else gsap.to(d, { yPercent: 100, duration: 0.55, ease: ease.inOut, onComplete: done });
  }

  function reset(d: HTMLElement) {
    get<HTMLFormElement>(d, '[data-reach-form]').reset();
    get(d, '[data-reach-form]').hidden = false;
    get(d, '[data-reach-done]').hidden = true;
    get(d, '[data-reach-title]').textContent = TITLE;
    get(d, '[data-reach-note]').textContent = '';
    openedAt = 0;
    id = newId();
  }

  function showErrors(d: HTMLElement, e: Errors, focus = true) {
    for (const k of KEYS) mark(d, k, e[k]);
    const first = KEYS.find((k) => e[k]);
    if (first && focus) get(d, `#reach-${first}`).focus();
  }
  function mark(d: HTMLElement, k: (typeof KEYS)[number], msg?: string) {
    const p = get(d, `#reach-${k}-e`);
    p.textContent = msg ?? '';
    p.hidden = !msg;
    const input = get(d, `#reach-${k}`);
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }

  /** Not sent: keep the words, and offer them ready-made in the visitor's own email app. */
  function failed(d: HTMLElement, why: string, f: Fields) {
    const note = get(d, '[data-reach-note]');
    const a = document.createElement('a');
    a.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Hello from ${f.name}`)}&body=${encodeURIComponent(f.message.slice(0, 1500))}`;
    a.dataset.mailDirect = '';
    a.textContent = 'send it from your email app';
    note.replaceChildren(`${why} Your message is still here. Try again in a bit, or `, a, '.');
  }

  async function send(d: HTMLElement) {
    if (sending) return;
    const f = read(d);
    const e = validate(f);
    showErrors(d, e);
    const note = get(d, '[data-reach-note]');
    note.textContent = '';
    if (Object.keys(e).length) return;
    const btn = get<HTMLButtonElement>(d, '[data-reach-send]');
    sending = true;
    btn.setAttribute('aria-disabled', 'true');
    btn.textContent = 'Sending…';
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...f, id, elapsed: Math.round(performance.now() - openedAt), leave_empty: get<HTMLInputElement>(d, '#reach-x').value }),
        signal: AbortSignal.timeout(20_000),
      });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.ok) sent(d, f, !!out.preview);
      else if (out.errors) showErrors(d, out.errors);
      else failed(d, out.error || 'That didn’t go through.', f);
    } catch {
      failed(d, 'That didn’t go through.', f);
    } finally {
      sending = false;
      btn.removeAttribute('aria-disabled');
      btn.textContent = 'Send message';
    }
  }

  function sent(d: HTMLElement, f: Fields, preview: boolean) {
    const title = get(d, '[data-reach-title]');
    get(d, '[data-reach-form]').hidden = true;
    get(d, '[data-reach-done]').hidden = false;
    title.textContent = preview ? 'This is a preview.' : 'Got it. Thank you.';
    get(d, '[data-reach-done-text]').textContent = preview
      ? 'The form works, but nothing was sent. Sending isn’t set up on this copy of the site.'
      : `Your message is on its way to Ron. The reply will go to ${f.email}.`;
    title.focus({ preventScroll: true });
    d.scrollTop = 0;
    if (!still()) gsap.fromTo(title, { '--w': isMobile() ? 90 : 110 }, { '--w': 90, duration: 0.9, ease: ease.out });
    if (!preview) track('message_sent', { from });
  }

  async function copy(d: HTMLElement, btn: HTMLElement) {
    try {
      await navigator.clipboard.writeText(EMAIL);
      btn.textContent = 'Copied';
      setTimeout(() => { btn.textContent = 'Copy address'; }, 2000);
    } catch {
      getSelection()?.selectAllChildren(get(d, '[data-reach-addr]')); // select it for a manual copy
    }
  }

  // On the document: covers links inside chat answers and survives page transitions.
  document.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    const d = panel();
    if (!t || !d) return;
    const link = t.closest<HTMLAnchorElement>('a[href^="mailto:"]');
    if (link && !('mailDirect' in link.dataset) && link.getAttribute('href') === `mailto:${EMAIL}`) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      from = link.closest<HTMLElement>('[data-chapter]')?.dataset.chapter ?? 'other';
      return open(d);
    }
    if (t.closest('[data-reach-close]')) return close(d);
    const c = t.closest<HTMLElement>('[data-reach-copy]');
    if (c) void copy(d, c);
  });
  // Capture (and data-astro-reload on the form): Astro's router must never turn this into a page visit.
  document.addEventListener('submit', (e) => {
    const form = e.target as HTMLElement;
    if (!form.matches('[data-reach-form]')) return;
    e.preventDefault();
    void send(panel()!);
  }, true);
  document.addEventListener('input', (e) => { // an error clears as soon as the field is right
    const k = KEYS.find((x) => (e.target as HTMLElement).id === `reach-${x}`);
    const d = panel();
    if (k && d && (e.target as HTMLElement).hasAttribute('aria-invalid') && !validate(read(d))[k]) mark(d, k);
  });
  document.addEventListener('cancel', (e) => { // Escape
    if ((e.target as HTMLElement).id !== 'reach') return;
    e.preventDefault();
    close(panel()!);
  }, true);
  // Escape pressed twice skips `cancel` in Chrome: never leave the page unable to scroll.
  document.addEventListener('close', (e) => { if ((e.target as HTMLElement).id === 'reach') startScroll(); }, true);
}
