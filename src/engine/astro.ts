// Astro adapter (ClientRouter). Call start(setup) once from the layout's <script>.
// The leave animation runs in parallel with fetching the next page.
import { boot, cleanup, enter, leave, syncFlags } from './index';

let navigating = false;
let label = '';
/** The destination's label for the curtain (set from the clicked link). */
export const nextLabel = () => label;

export function start(setup?: () => void) {
  document.addEventListener('astro:before-preparation', (e) => {
    navigating = true;
    const src = (e as any).sourceElement as HTMLElement | undefined;
    label = src?.closest<HTMLElement>('[data-curtain]')?.dataset.curtain || '';
    const load = e.loader;
    e.loader = async () => { await Promise.all([leave(), load()]); };
  });
  document.addEventListener('astro:before-swap', () => cleanup());
  document.addEventListener('astro:after-swap', () => syncFlags());
  document.addEventListener('astro:page-load', () => {
    if (!navigating) return void boot(setup);
    navigating = false;
    enter();
  });
  boot(setup);
}
