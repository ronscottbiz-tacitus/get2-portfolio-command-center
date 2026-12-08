// The driver: one variable (the chapter in view + its scroll progress) mapped to every visual
// that carries the concept. Ask wide, answer narrow:
//   - each question [data-q] compresses on Archivo's width axis (125 asked → 75 answered) as it rises
//   - the header picks up the current question (rolls in, condensed)
//   - nav marks the current section; the Ask pill offers a question about it
//   - the hero question breathes at rest (idle) and leans with the pointer
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onPage, prefersReducedMotion, ease } from '../engine';
import { idle, isPaused } from './idle';

const ASKED = 125;
const ANSWERED = 75;

function roll(el: HTMLElement, text: string) {
  if (el.textContent === text) return;
  if (prefersReducedMotion()) { el.textContent = text; return; }
  gsap.timeline()
    .to(el, { yPercent: -110, duration: 0.25, ease: 'power2.in' })
    .add(() => { el.textContent = text; })
    .fromTo(el, { yPercent: 110 }, { yPercent: 0, duration: 0.45, ease: ease.soft });
}

export function startInterview() {
  onPage(({ intro }) => {
    const reduced = prefersReducedMotion();
    const root = document.documentElement;
    const running = document.querySelector<HTMLElement>('[data-running]');
    const runningWrap = document.querySelector<HTMLElement>('[data-running-wrap]');
    const pill = document.querySelector<HTMLElement>('[data-pill-label]');
    const pillDefault = pill?.textContent || 'Ask about Ron';
    const chapters = [...document.querySelectorAll<HTMLElement>('[data-chapter]')];
    const navs = [...document.querySelectorAll<HTMLAnchorElement>('[data-nav]')];
    const onHome = location.pathname === '/';

    // 1. Chapter in view → header, nav, pill.
    const setChapter = (el: HTMLElement) => {
      const id = el.dataset.chapter!;
      const first = el === chapters[0];
      if (running) roll(running, el.dataset.chapterQ || '');
      runningWrap?.classList.toggle('is-on', !first);
      if (onHome) navs.forEach((a) => (a.dataset.nav === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
      if (pill) roll(pill, el.dataset.pillQ || pillDefault);
      root.classList.toggle('pill-away', id === 'ask' || id === 'contact');
    };
    chapters.forEach((el) => {
      ScrollTrigger.create({
        trigger: el, start: 'top 45%', end: 'bottom 45%',
        onToggle: (s) => { if (s.isActive) setChapter(el); },
      });
    });
    if (chapters[0]) setChapter(chapters[0]);

    // The Ask pill waits until the first screen is behind you, steps aside while you read down the
    // page and comes back when you scroll up, so the fixed corner never sits on top of an answer.
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: (st) => root.classList.toggle('pill-down', (st.direction === 1 && st.scroll() > 200) || st.scroll() < innerHeight * 0.6),
    });
    root.classList.toggle('pill-down', scrollY < innerHeight * 0.6);

    if (reduced) {
      // Static state: every question reads as answered except the page's own headline.
      document.querySelectorAll<HTMLElement>('[data-q]').forEach((q) => { if (!q.hasAttribute('data-hero-q')) q.style.setProperty('--w', String(ANSWERED)); });
      return () => root.classList.remove('pill-away', 'pill-down');
    }

    // 2. Section questions: reserve the expanded height, then compress with scroll.
    // Reserve each question's expanded height so compressing never shifts the layout below it.
    // Reserve each question's expanded height (so compressing never shifts the layout below it),
    // and measure how much room the answered width frees: what follows rises into it (transform only).
    const freed = new WeakMap<HTMLElement, number>();
    const reserve = (q: HTMLElement) => {
      const prev = q.style.getPropertyValue('--w');
      q.style.minHeight = '';
      q.style.setProperty('--w', String(ANSWERED));
      const narrow = q.getBoundingClientRect().height;
      q.style.setProperty('--w', String(ASKED));
      const wide = q.getBoundingClientRect().height;
      q.style.minHeight = `${wide}px`;
      freed.set(q, Math.max(0, wide - narrow));
      if (prev) q.style.setProperty('--w', prev); else q.style.removeProperty('--w');
    };
    const all = [...document.querySelectorAll<HTMLElement>('[data-q]')];
    all.forEach(reserve);
    const onRefreshInit = () => all.forEach(reserve);
    ScrollTrigger.addEventListener('refreshInit', onRefreshInit);
    let alive = true;
    document.fonts.ready.then(() => { if (alive) ScrollTrigger.refresh(); });
    const lifted: HTMLElement[] = [];
    document.querySelectorAll<HTMLElement>('[data-q]:not([data-hero-q])').forEach((q) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: q, start: 'top 88%', end: 'top 30%', scrub: 0.6, invalidateOnRefresh: true } });
      tl.fromTo(q, { '--w': ASKED }, { '--w': ANSWERED, ease: 'none' }, 0);
      const line = q.closest<HTMLElement>('.qline');
      const sec = line?.parentElement;
      if (line && sec) {
        sec.setAttribute('data-lift', '');
        lifted.push(sec);
        tl.fromTo(sec, { '--lift': '0px' }, { '--lift': () => `${freed.get(q) || 0}px`, ease: 'none' }, 0);
      }
    });
    const cleanup = () => {
      alive = false;
      ScrollTrigger.removeEventListener('refreshInit', onRefreshInit);
      lifted.forEach((sec) => { sec.removeAttribute('data-lift'); sec.style.removeProperty('--lift'); });
      root.classList.remove('pill-away', 'pill-down');
    };

    // 3. The page's headline question: breathes at rest, leans with the pointer, compresses as it leaves.
    const hq = document.querySelector<HTMLElement>('[data-hero-q]');
    if (hq) {
      const s = { leave: 0, on: true, enter: 0 };
      // Intro: the question opens from condensed to expanded, the way it is asked.
      intro.add(gsap.fromTo(s, { enter: 1 }, { enter: 0, duration: 1.4, ease: ease.out }), 0);
      ScrollTrigger.create({
        trigger: hq.closest('section') || hq, start: 'top top', end: 'bottom top',
        onUpdate: (st) => { s.leave = st.progress; },
        onToggle: (st) => { s.on = st.isActive || st.progress === 0; },
      });
      const tick = () => {
        if (!s.on) return;
        const breathe = isPaused() ? 0 : (Math.sin(idle.t * 0.7) * 0.5 + 0.5) * 6 + Math.abs(idle.x) * 6;
        const w = ASKED - breathe - s.leave * (ASKED - ANSWERED) - s.enter * (ASKED - ANSWERED);
        hq.style.setProperty('--w', w.toFixed(2));
      };
      gsap.ticker.add(tick);
      return () => { gsap.ticker.remove(tick); cleanup(); };
    }
    return cleanup;
  });
}
