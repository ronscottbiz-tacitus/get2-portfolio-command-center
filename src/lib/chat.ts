// The transcript chat. One conversation per browser tab (sessionStorage), shared by every page.
// The page's chat section ([data-chat]) renders it; the hero form and the pill feed it questions.
import { gsap } from 'gsap';
import { onPage, scrollToTarget, prefersReducedMotion, ease } from '../engine';
import { renderMarkdown } from './md';

type Msg = { role: 'user' | 'assistant'; content: string; mode?: 'live' | 'fallback' | 'error' };
const KEY = 'ask-ron-v1';
const MAX_LEN = 500; // keep in sync with /api/chat
const load = (): Msg[] => { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (m: Msg[]) => { try { sessionStorage.setItem(KEY, JSON.stringify(m.slice(-20))); } catch {} };

let busy = false;

function turnEl(q: string) {
  const el = document.createElement('article');
  el.className = 'turn grid';
  el.innerHTML = `<p class="who speaker">You</p><p class="turn__q content"></p><p class="who speaker" style="margin-top:1rem">AI</p><div class="turn__a content" style="margin-top:1rem"></div>`;
  el.querySelector('.turn__q')!.textContent = q;
  return el;
}

function noteFor(mode?: Msg['mode']) {
  if (mode === 'fallback') return 'Live answers are off right now, so this comes from Ron’s prewritten notes.';
  if (mode === 'error') return '';
  return '';
}

/** Compress the question as its answer begins: ask wide, answer narrow. */
function compress(q: HTMLElement, instant = false) {
  if (instant || prefersReducedMotion()) { q.style.setProperty('--w', '75'); return; }
  gsap.fromTo(q, { '--w': 125 }, { '--w': 75, duration: 1.1, ease: ease.out });
}

function render(root: HTMLElement) {
  const thread = root.querySelector<HTMLElement>('[data-thread]')!;
  thread.innerHTML = '';
  const msgs = load();
  for (let i = 0; i < msgs.length; i++) {
    if (msgs[i].role !== 'user') continue;
    const a = msgs[i + 1];
    const el = turnEl(msgs[i].content);
    const q = el.querySelector<HTMLElement>('.turn__q')!;
    compress(q, true);
    const ans = el.querySelector<HTMLElement>('.turn__a')!;
    ans.innerHTML = a ? renderMarkdown(a.content) : '<p class="muted">No answer was saved for this question.</p>';
    const note = noteFor(a?.mode);
    if (note) ans.insertAdjacentHTML('beforeend', `<p class="turn__note">${note}</p>`);
    thread.append(el);
  }
  root.querySelector<HTMLElement>('[data-clear]')!.hidden = msgs.length === 0;
}

async function send(root: HTMLElement, text: string) {
  const question = text.trim().slice(0, MAX_LEN);
  if (!question || busy) return;
  busy = true;
  const thread = root.querySelector<HTMLElement>('[data-thread]')!;
  const status = root.querySelector<HTMLElement>('[data-status]')!;
  const sendBtn = root.querySelector<HTMLButtonElement>('[data-send]')!;
  sendBtn.disabled = true;
  const history = load();
  const el = turnEl(question);
  el.classList.add('turn--pending');
  thread.append(el);
  const q = el.querySelector<HTMLElement>('.turn__q')!;
  const ans = el.querySelector<HTMLElement>('.turn__a')!;
  if (!prefersReducedMotion()) gsap.from(el, { autoAlpha: 0, y: 24, duration: 0.7, ease: ease.out });
  status.textContent = 'Answering…';

  let answer = '';
  let mode: Msg['mode'] = 'live';
  let compressed = false;
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: [...history.slice(-10).map(({ role, content }) => ({ role, content })), { role: 'user', content: question }], context: root.dataset.context || '' }),
    });
    mode = (res.headers.get('x-chat-mode') as Msg['mode']) || (res.ok ? 'live' : 'error');
    if (!res.ok || !res.body) {
      answer = (await res.text()) || 'Something went wrong. Try again in a moment, or message Ron on LinkedIn.';
      mode = 'error';
    } else {
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        answer += dec.decode(value, { stream: true });
        if (!compressed && answer.trim()) { compress(q); compressed = true; }
        ans.innerHTML = renderMarkdown(answer);
      }
    }
  } catch {
    answer = 'The connection dropped. Try again, or message Ron on LinkedIn.';
    mode = 'error';
  }
  if (!compressed) compress(q);
  ans.innerHTML = renderMarkdown(answer);
  const note = noteFor(mode);
  if (note) ans.insertAdjacentHTML('beforeend', `<p class="turn__note">${note}</p>`);
  el.classList.remove('turn--pending');
  if (mode !== 'error') save([...history, { role: 'user', content: question }, { role: 'assistant', content: answer, mode }]);
  status.textContent = mode === 'error' ? 'The answer did not come through.' : 'Answer ready.';
  root.querySelector<HTMLElement>('[data-clear]')!.hidden = false;
  sendBtn.disabled = false;
  busy = false;
}

export function initChat() {
  onPage(() => {
    const root = document.querySelector<HTMLElement>('[data-chat]');
    const hero = document.querySelector<HTMLFormElement>('[data-hero-ask]');
    const offs: (() => void)[] = [];

    if (root) {
      render(root);
      const form = root.querySelector<HTMLFormElement>('[data-chat-form]')!;
      const input = form.querySelector<HTMLInputElement>('input')!;
      const count = root.querySelector<HTMLElement>('[data-charcount]')!;
      const upd = () => { count.textContent = `${input.value.length}/${MAX_LEN}`; };
      const submit = (e: Event) => { e.preventDefault(); const v = input.value; input.value = ''; upd(); send(root, v); };
      form.addEventListener('submit', submit);
      input.addEventListener('input', upd);
      offs.push(() => { form.removeEventListener('submit', submit); input.removeEventListener('input', upd); });
      root.querySelectorAll<HTMLButtonElement>('[data-suggest]').forEach((b) => {
        const fn = () => send(root, b.dataset.suggest || b.textContent || '');
        b.addEventListener('click', fn);
        offs.push(() => b.removeEventListener('click', fn));
      });
      const clear = root.querySelector<HTMLButtonElement>('[data-clear]')!;
      const doClear = () => { sessionStorage.removeItem(KEY); render(root); input.focus(); };
      clear.addEventListener('click', doClear);
      offs.push(() => clear.removeEventListener('click', doClear));
    }

    // Questions asked elsewhere on the page go to the transcript: scroll there, then send.
    const ask = (text: string) => {
      if (!root || !text.trim()) return;
      scrollToTarget(root);
      setTimeout(() => send(root, text), prefersReducedMotion() ? 0 : 650);
    };
    if (hero) {
      const input = hero.querySelector<HTMLInputElement>('input')!;
      const submit = (e: Event) => { e.preventDefault(); const v = input.value; input.value = ''; ask(v); };
      hero.addEventListener('submit', submit);
      offs.push(() => hero.removeEventListener('submit', submit));
    }
    document.querySelectorAll<HTMLButtonElement>('[data-ask]').forEach((b) => {
      const fn = () => ask(b.dataset.ask || '');
      b.addEventListener('click', fn);
      offs.push(() => b.removeEventListener('click', fn));
    });
    return () => offs.forEach((f) => f());
  });
}
