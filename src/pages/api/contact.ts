// POST /api/contact: sends the "Message Ron" form to Ron's inbox through Resend. Replying to that
// email writes to the visitor. Needs RESEND_API_KEY and a sender on a domain verified in Resend.
// Without a key nothing is sent: preview and local builds say so, production returns an error and
// the panel offers Ron's address instead. Message text and addresses are never logged.
import type { APIRoute } from 'astro';
import { RESEND_API_KEY, CONTACT_FROM, CONTACT_TO, VERCEL_ENV } from 'astro:env/server';
import { check, type Window } from '../../lib/ratelimit';
import { validate, type Fields } from '../../lib/contact';
import { EMAIL } from '../../data/contact';

export const prerender = false;

const PER_IP: Window[] = [
  { limit: 3, window: '10 m', ms: 10 * 60_000 },
  { limit: 10, window: '1 d', ms: 24 * 60 * 60_000 },
];
const GLOBAL: Window[] = [{ limit: 60, window: '1 d', ms: 24 * 60 * 60_000 }]; // under Resend's free 100 a day

const json = (status: number, body: Record<string, unknown>, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
const oneLine = (s: string) => s.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim();

export const POST: APIRoute = async ({ request, clientAddress }) => {
  // Browsers always send Origin on POST. Anything without a matching one isn't this form.
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || new URL(request.url).host;
  let same = false;
  try { same = new URL(request.headers.get('origin') || '').host === host; } catch {}
  if (!same) return json(403, { error: 'Not allowed.' });
  if (!(request.headers.get('content-type') || '').includes('application/json')) return json(415, { error: 'Send JSON.' });
  if (Number(request.headers.get('content-length') || 0) > 32_000) return json(413, { error: 'That message is too long.' });

  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return json(400, { error: 'Send JSON.' }); }
  const str = (k: string) => (typeof b?.[k] === 'string' ? (b[k] as string) : '');
  const f: Fields = { name: oneLine(str('name')), email: str('email').trim(), message: str('message').trim() };
  const errors = validate(f);
  if (Object.keys(errors).length) return json(400, { error: 'Check the form.', errors });
  // Spam checks: a hidden field people can't see, and a form filled in faster than anyone types.
  // Say it failed, never fake success: a real person caught by mistake still sees Ron's address.
  if (str('leave_empty') || !(Number(b.elapsed) >= 2500)) return json(422, { error: 'That didn’t go through.' });

  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || clientAddress || 'unknown';
  const mine = await check('contact-ip', ip, PER_IP);
  if (!mine.ok) return json(429, { error: 'You’ve sent a few messages already.' }, { 'retry-after': String(mine.retryAfter) });
  const all = await check('contact-site', 'all', GLOBAL);
  if (!all.ok) return json(429, { error: 'The form is busy right now.' }, { 'retry-after': String(all.retryAfter) });

  if (!RESEND_API_KEY) {
    if (VERCEL_ENV !== 'production') return json(200, { ok: true, preview: true });
    console.error('[contact] RESEND_API_KEY is not set');
    return json(503, { error: 'The form isn’t available right now.' });
  }

  try {
    const id = str('id');
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10_000),
      headers: {
        authorization: `Bearer ${RESEND_API_KEY}`,
        'content-type': 'application/json',
        'user-agent': 'portfolio-contact/1.0',
        // The same message sent twice (a retry after a lost connection) arrives once.
        ...(/^[\w-]{10,64}$/.test(id) ? { 'idempotency-key': `contact-${id}` } : {}),
      },
      body: JSON.stringify({
        from: CONTACT_FROM,
        to: [CONTACT_TO || EMAIL],
        reply_to: f.email,
        subject: `Portfolio message from ${f.name}`,
        text: `${f.message}\n\n--\n${f.name}\n${f.email}\nSent from the form on portfolio.get2.one. Reply to this email to answer.`,
      }),
    });
    if (res.ok) return json(200, { ok: true });
    console.error(`[contact] Resend answered ${res.status}`);
  } catch (err) {
    console.error('[contact] Resend unreachable', err instanceof Error ? err.name : '');
  }
  return json(502, { error: 'That didn’t go through.' });
};

export const ALL: APIRoute = () => json(405, { error: 'Use POST.' }, { allow: 'POST' });
