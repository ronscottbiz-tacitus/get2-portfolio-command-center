# Ron Scott portfolio (bake-off build) — DESIGN.md

## Brief
- **Subject:** Ron Scott, designer, builder and AI practitioner in Oakland. Founder of Get2; most recently AI Transformation Lead (apprentice) at Lyft, Aug 2025 to Aug 2026.
- **Audience:** hiring managers and recruiters for product and AI roles; collaborators.
- **Job:** in 30 seconds a visitor knows who Ron is and how to reach him; the chatbot handles deeper questions.
- **Assets:** profile.ts, projects.ts, grounding.ts, fallbackAnswers.ts (copied verbatim into `src/data/`), project images and videos, the portrait loop (photo → X-ray → illustration → X-ray → photo), Get2 logo files.
- **Constraints:** Astro static HTML on every page; one server route `/api/chat` (Claude Haiku 5.5, grounded, rate-limited, fallback answers without a key). No other server routes. No invented claims. Get2 brand fixed layer (black, #0052FF, Archivo). Personal, first-person tone. Must not copy get2.one's stamp or verb drums.

## References (awwwards MCP) and what each gives
- **Humana Studio** (SOTD): giant single-family type on pure black, work as a plain index. → type as the image; black ground with no decoration.
- **Serhii Rohachov** (nominee, product engineer): plain-language claim, real screens only, numbered work list. → say what Ron does in plain words; real screenshots, no mockup theatre.
- **Carter Ogunsola** (SOTD, Astro + GSAP): concept taken from the owner's own world (a print shop). → derive the idea from Ron's own material, not a trend.
- **fio.ai** (nominee): the chat prompt sits in the hero as the first thing you can do. → the ask field is in the first screen, not a corner bubble.
- **DOCK9**: condensed caps index rows with a highlight and a hover image. → index rows that answer the pointer with an image and a width change.

## Concepts considered
| | Idea | Anchor | Signature | O/F/Fe/P |
|---|---|---|---|---|
| **A. The interview (process)** | The portfolio is an interview already in progress: the questions recruiters ask, answered by Ron, then your turn | the chatbot is the core feature; Ron built The Board, a simulator for answering high-stakes questions honestly | ask wide, answer narrow: each question arrives expanded and compresses on Archivo's width axis as its answer comes in; your own questions do the same as the AI answers | 4 / 5 / 4 / 3 |
| B. Ride log (place/material) | Career as a trip: from driving for Lyft in 2023 to leading AI literacy at Lyft in 2025 | real Lyft timeline | a route line draws down the page with stops | 3 / 3 / 4 / 3 |
| C. Release notes (process) | Ron as a product built in public: dated entries tagged Live / Prototype / Concept | real status field in projects.ts | a version counter ticks through 2023 → 2026 | 3 / 4 / 5 / 4 |
| (rejected) Verb slot | "Ron gets to ___" with a rotating verb | Get2 philosophy | rotating verb | copies get2.one's verb drums |

**Pick A**: best fit to the brief (chatbot core), a complete rule system, feasible in Astro. Steal from C: status tags on index rows.

## Concept Card
```
Idea:        An interview already in progress: the questions recruiters ask, answered by Ron, then your turn.
Metaphor:    an interview transcript (speaker column: Q / RON / NOTES / YOU / AI).
Signature:   Ask wide, answer narrow. Every question arrives in Archivo Expanded (wdth 125) and
             compresses to Condensed (wdth 75) as its answer scrolls in; the header picks up the
             current question. Your own questions in the chat do the same while the AI answers.
             Implemented in src/motion/interview.ts (one driver: chapter + progress).
Emotion:     spoken to directly. Plain, confident, nothing to decode.
Motion verb: compress. Things arrive wide and settle narrow; swaps roll vertically like a line of type.
Screenshot:  black page, a blue Q block, "Who is Ron Scott?" expanded across the width, his answer
             below, the ask field ready.
```
The Get2 nod: the chat section heads "You get to ask." No stamp, no drum.

## Art direction
### Palette (Get2 fixed layer)
| Role | Value | Use |
|---|---|---|
| ground | `#000000` | page |
| ink | `#F2F2EF` | text (19.6:1) |
| muted | `#9C9C98` | secondary text (7.6:1) |
| line | `rgb(242 242 239 / 0.16)` | hairlines |
| accent | `#0052FF` | Q blocks, fills, curtain, display-size blue only (3.65:1 on black) |
| accent-ink | `#86A9FF` | small blue text, focus ring (8.9:1) |
Per-project accents from projects.ts appear only as a 10px status tick on index rows.

### Type
- **Archivo** variable (Google, OFL), one file, wdth 62–125, wght 100–900, self-hosted.
- Display: Archivo Expanded 800 (questions), Archivo Condensed 800 (answered questions, project names in the running header). Body/UI: Archivo at normal width 400/500.
- Scale: questions `clamp(2.4rem, 1rem + 5.6vw, 7rem)` lowercase sentence case, leading 0.95, tracking -0.035em. Body 17–18px / 1.55. UI 13–14px.
- Width carries meaning: **125 = asked, 75 = answered**.

### Grid & rhythm
12 columns, fluid gutter. Speaker column = cols 1–2; content = cols 3–12 (answers max 62ch). Section rhythm: hero full viewport; Lyft airy; work tight; experience normal; studied tight; ask airy; footer full.

### Shape
Radius 0 everywhere. Blocks are flat; the Q block is a square.

### Motion language
Eases from the engine (`expo.out`, `expo.inOut`, `power3.out`). Compress scrubs with scroll. Swaps (header label, curtain label, button labels) roll vertically 0.5s. Page transition: a blue curtain rises with the destination question in expanded type, which compresses as the curtain lifts (≤ 1 s each way).

### Hover / focus treatments (one per role)
- Nav, index rows, suggestion chips: **width opens** (wdth 100 → 125) + underline draw on nav. "The question opens."
- Buttons (Send, LinkedIn): **blue fill floods from the pointer's side**.
- Inline links: underline at rest that rises into a band.
- Utility links (footer small print): colour only.

### Idle state
The concept keeps breathing: the hero question's width drifts slowly between 118 and 125 and leans with the pointer; the ask field's placeholder types real suggested questions; the portrait is a dot head that drifts and looks at the pointer. One visible "Pause motion" toggle stops all three (WCAG 2.2.2). Everything is still under reduced motion.

### Decisions
- **No loader.** Recruiters scan in 30 s; the hero intro (≤ 1.2 s) is the first moment.
- **One WebGL moment: the portrait.** Ron's head in white and #0052FF dots (`src/motion/head.ts`, no library). It loads after the page, over the real photo, and settles into that photo on hover, tap or Enter. Nothing else uses WebGL; the type is still the spectacle.
- **Chat lives in the page** (a transcript section), not a floating bubble. A fixed "Ask" pill jumps to it and offers a question about the section you are in.

## Composition
```
HOME
┌───────────────────────────────────────────────────────────────┐
│ Ron Scott      [Q: running question]        Lyft Work Exp Ask │  header
│ [Q] Who is Ron Scott?                 (expanded, 2 lines)     │  h1 poster
│ RON  I design and build products...      ┌──────────┐         │  answer + dot head
│      Oakland, CA · LinkedIn              │ portrait │         │
│      [ Ask about Ron ............ (Ask)] └──────────┘         │  ask field + 3 chips
├───────────────────────────────────────────────────────────────┤
│ [Q] What did he do at Lyft?                                   │  asymmetric pair + facts
│ RON  answer (5 cols)        879+ │ 91%   (7 cols numerals)    │
│                             279  │ 100%                       │
├───────────────────────────────────────────────────────────────┤
│ [Q] What has he built?                                        │  index list
│  Get2Share     Events / Social      ● Live   get2share.app →  │  + cursor preview
│  ...8 rows                                                    │
├───────────────────────────────────────────────────────────────┤
│ [Q] Where else has he worked?                                 │  timeline rows
│  2023–now  Get2 / Founder & Product Builder   summary         │
├───────────────────────────────────────────────────────────────┤
│ [Q] What has he studied?   statement + two lists              │
├───────────────────────────────────────────────────────────────┤
│ You get to ask.   transcript thread + input + chips           │  chat
├───────────────────────────────────────────────────────────────┤
│ [Q] How do I reach him?  email / LinkedIn / résumé  [Email Ron]│  footer finale
└───────────────────────────────────────────────────────────────┘
WORK     each project: status | one screenshot | name, 2–3 sentences, "Full case study →" (get2.one/work/<slug>)
         (Dec 2026: the on-site case pages were removed; /work/<slug> 301s to get2.one)
404  "Where is this page?" / RON: "Not here." → home, ask
```

## Genericness test
A generic build would be a dark hero with a name, a gradient glow, three project cards and a chat bubble in the corner. Changed: questions are the headings and the nav; the chat is a transcript in the page; width carries meaning (asked vs answered); index list instead of cards; no gradients at all.
