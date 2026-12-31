# Ron Scott portfolio

An interview already in progress: the questions recruiters ask, answered by Ron, then your turn.
Design notes, references and decisions are in `DESIGN.md`.

The previous React + Gemini version of this site is tagged `v1-react-gemini`.

## Run it

```sh
npm install
cp .env.example .env        # optional: ANTHROPIC_API_KEY, Upstash Redis
npm run dev                 # http://localhost:4321, chat included
npm run build               # Vercel output in .vercel/output
```

Without `ANTHROPIC_API_KEY` the chat answers from `src/data/fallbackAnswers.ts` (response header
`x-chat-mode: fallback`). To run the built output locally with the serverless function, use
`vercel dev` (the Vercel adapter has no `astro preview`).

## Files Ron adds

- `public/ron-portrait.jpg`: the hero photo. Until it exists, the build uses
  `public/media/ron/portrait.webp`.
  The dot head settles into this exact photo: its depth map and dot targets are in
  `public/media/ron/head.bin`, so a new photo needs a new `head.bin` too.
- `public/ron-scott-resume.pdf`: the résumé. Until it exists, the "Résumé (PDF)" links are left out
  of the page and the chatbot.

Both are checked at build time (`astro.config.mjs`), so rebuild after adding them.

## How it is built

- Astro, static HTML for `/` and `/404`, deployed with `@astrojs/vercel`.
- Server routes (Vercel functions):
  - `POST /api/chat` (`src/pages/api/chat.ts`): Claude Haiku 5.5 via `@anthropic-ai/sdk`, streamed
    as plain text, grounded in `src/data/grounding.ts` plus a few site rules (scope, Lyft in the
    past tense). Messages capped at 500 characters, 11 turns per request, 32 KB body, same-origin
    only.
  - `POST /api/contact` (`src/pages/api/contact.ts`): the "Message Ron" form, sent through Resend with
    reply-to set to the visitor. Needs `RESEND_API_KEY` and a verified sender domain (`CONTACT_FROM`).
    Hidden field, minimum fill time, same-origin only, 3 messages per 10 minutes per IP, 60 a day in all.
  - `/work/*` (`src/pages/work/[...slug].ts`): the long case studies now live on get2.one, so old
    `/work/<slug>` links get a 301 to `https://get2.one/work/<slug>` (or `/work` if unknown).
- Rate limits: 6/min and 40/hour per IP, 400/hour for the whole site (`src/lib/ratelimit.ts`).
  Shared across instances through Upstash Redis: it uses `KV_REST_API_URL`/`KV_REST_API_TOKEN` (set
  by the Vercel Upstash integration) first, else `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN`.
  Without a complete pair it counts in memory per instance. The response header `x-ratelimit-store` says
  which.
- Secrets are read at runtime through `astro:env` (server only, never bundled). `.env` is
  gitignored.
- Content: `src/data/profile.ts`, `projects.ts`, `grounding.ts`, `fallbackAnswers.ts` (source of
  truth), `contact.ts` (email, LinkedIn, résumé, availability; never a phone number) and site copy
  in `src/data/site.ts`.
- Motion: GSAP + Lenis on one ticker (`src/engine`), the concept driver in `src/motion/interview.ts`.

## Analytics

- PostHog (`src/lib/analytics.ts`): page views and clicks, plus `question_asked`, `question_answered`,
  `contact_clicked`, `message_sent`, `resume_opened` and `project_opened`. Every event carries `app: get2-portfolio`,
  because all Get2 apps share one PostHog project. The text of chat questions is never sent.
- The settings are in `.env.production` (committed, public by design), so only `npm run build` output
  reports, and only from the live site: localhost and `*.vercel.app` send nothing.
- Vercel Web Analytics: the `<Analytics />` component in `src/layouts/Base.astro`. It has to be turned
  on in the Vercel project's Analytics tab.

## Deploying

On Vercel: framework preset Astro, build command `npm run build`. Set `ANTHROPIC_API_KEY` and add
the Upstash Redis integration in the project settings. `site` in `astro.config.mjs` is
`https://portfolio.get2.one`; change it if this ships elsewhere.
