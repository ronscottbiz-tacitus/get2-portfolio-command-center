// Global motion: runs once on the client before the first page initializes.
import { gsap } from 'gsap';
import { setTransition, ease } from '../engine';
import { nextLabel } from '../engine/astro';
import { startIdle } from './idle';
import { startInterview } from './interview';
import { buttonFill, counters, placeholderTyping, motionToggle } from './interactions';
import { portrait } from './portrait';
import { contactPanel } from './contact';
import { initChat } from '../lib/chat';
import { askSection } from '../data/site';

export function setupMotion() {
  // Page transition: a blue curtain rises carrying the destination's question in expanded type;
  // the question compresses (asked → answered) and the curtain lifts off the new page.
  setTransition({
    leave: (c) => {
      const panel = c.querySelector<HTMLElement>('.curtain__panel')!;
      const label = c.querySelector<HTMLElement>('[data-curtain-label]')!;
      label.textContent = nextLabel();
      return gsap.timeline()
        .set(c, { autoAlpha: 1 })
        .set(label, { '--w': 125, autoAlpha: 0, yPercent: 30 })
        .fromTo(panel, { yPercent: 100 }, { yPercent: 0, duration: 0.75, ease: ease.inOut })
        .to(label, { autoAlpha: 1, yPercent: 0, duration: 0.5, ease: ease.out }, '-=0.3');
    },
    enter: (c) => {
      const panel = c.querySelector<HTMLElement>('.curtain__panel')!;
      const label = c.querySelector<HTMLElement>('[data-curtain-label]')!;
      return gsap.timeline()
        .to(label, { '--w': 75, duration: 0.55, ease: ease.out })
        .to(panel, { yPercent: -100, duration: 0.85, ease: ease.inOut }, '-=0.15')
        .set(c, { autoAlpha: 0 })
        .set(panel, { yPercent: 100 });
    },
  });

  startIdle();
  startInterview();
  buttonFill();
  counters();
  placeholderTyping(askSection.suggestions);
  motionToggle();
  portrait();
  contactPanel();
  initChat();
}
