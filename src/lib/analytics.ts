// Product analytics (PostHog). All Get2 apps report to one PostHog project, so every event carries
// an `app` label. Event names are snake_case, object then past-tense verb, like the other apps.
// Nothing is sent without a token (dev) or from a local or Vercel preview address.
import type { PostHog } from 'posthog-js';
import { EMAIL, LINKEDIN, RESUME_PATH } from '../data/contact';
import { GET2_PROJECTS } from '../data/projects';

const APP = 'get2-portfolio';

export type AskedFrom = 'hero_form' | 'hero_suggestion' | 'project_button' | 'chat_form' | 'chat_suggestion';

interface EventProps {
  /** Sent a question to the chat. The text itself is never sent. */
  question_asked: { from: AskedFrom };
  /** `fallback` = prewritten notes, because live answers were off. */
  question_answered: { mode: 'live' | 'fallback' | 'error' };
  /** `from` on these is the page section, e.g. who, work, ask, contact. */
  contact_clicked: { method: 'email' | 'linkedin'; from: string };
  /** The message form reached Ron. Name, email and text are never sent. */
  message_sent: { from: string };
  resume_opened: { from: string };
  project_opened: { project: string; link: 'live' | 'case_study'; from: string };
}

let client: Promise<PostHog> | undefined;

const isLiveHost = (hostname: string) =>
  !/^(localhost|127\.0\.0\.1|\[::1\])$|\.(local|vercel\.app)$/.test(hostname);

/** Loads PostHog in its own chunk, so the page doesn't wait for it. */
export function initAnalytics() {
  const token = import.meta.env.PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (client || !token || !isLiveHost(location.hostname)) return;
  client = import('posthog-js').then(({ default: posthog }) => {
    posthog.init(token, {
      api_host: import.meta.env.PUBLIC_POSTHOG_HOST,
      defaults: '2026-08-30',
      // Stamped here, not registered, so the first pageview has it too.
      before_send: (event) => {
        if (event) event.properties.app = APP;
        return event;
      },
    });
    return posthog;
  });
  // Blocked or offline: the page works the same without analytics.
  client.catch(() => {});
  // On the document, so it covers links in chat answers and survives page transitions.
  document.addEventListener('click', onLinkClick);
}

export function track<E extends keyof EventProps>(event: E, props: EventProps[E]) {
  client?.then((posthog) => posthog.capture(event, props)).catch(() => {});
}

const trim = (url: string) => url.replace(/\/$/, '');

function onLinkClick(e: MouseEvent) {
  const a = e.target instanceof Element ? e.target.closest('a') : null;
  if (!a) return;
  const href = trim(a.href);
  const from = a.closest<HTMLElement>('[data-chapter]')?.dataset.chapter ?? 'other';

  if (href === `mailto:${EMAIL}`) return track('contact_clicked', { method: 'email', from });
  if (href === LINKEDIN) return track('contact_clicked', { method: 'linkedin', from });
  if (RESUME_PATH && a.pathname === RESUME_PATH) return track('resume_opened', { from });
  for (const p of GET2_PROJECTS) {
    if (p.liveUrl && href === trim(p.liveUrl)) return track('project_opened', { project: p.id, link: 'live', from });
    if (p.caseStudyUrl && href === trim(p.caseStudyUrl)) return track('project_opened', { project: p.id, link: 'case_study', from });
  }
}
