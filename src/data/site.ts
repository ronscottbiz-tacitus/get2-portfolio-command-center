// Site copy and page model. Every fact here comes from profile.ts / projects.ts / contact.ts.
// Nothing is invented. Copy written for this site (questions, first-person rewording of
// profile.ts and projects.ts facts) is marked COPY.
import { PROFILE_INFO, EXPERIENCE, CERTIFICATIONS, SKILLS } from './profile';
import { GET2_PROJECTS, type Get2Project } from './projects';
import { EMAIL, LINKEDIN, RESUME_PATH, AVAILABILITY } from './contact';

/** Visible text never uses em/en dashes (house rule): turn them into plain punctuation. */
export const clean = (s: string) =>
  s
    .replace(/(\d{4})\s*[–—-]\s*(\d{4}|Present)/g, '$1 to $2')
    .replace(/(\d)\s*[–—]\s*(~?\d)/g, '$1 to $2') // number ranges: 0.8–0.9 s, 1–7
    .replace(/([A-Za-z]{3} \d{4})\s*–\s*([A-Za-z]{3} \d{4}|Present)/g, '$1 to $2')
    .replace(/\s+[—–]\s+/g, ': ')
    .replace(/[—–]/g, ', ')
    .replace(/'/g, '’');

export { EMAIL, LINKEDIN, RESUME_PATH, AVAILABILITY };

export const site = {
  name: PROFILE_INFO.name,
  role: 'Designer, builder and AI practitioner', // COPY: PROFILE_INFO.role without the ampersand
  location: 'Oakland, CA',
  url: 'https://portfolio.get2.one', // production URL: canonical, OG, sitemap (change if this build ships elsewhere)
  description:
    'Ron Scott designs and builds products and helps people learn to use AI. Founder of Get2, most recently AI Transformation Lead apprentice at Lyft. Open to product and AI roles.',
  linkedin: LINKEDIN,
  email: EMAIL,
  resume: RESUME_PATH,
  availability: AVAILABILITY,
  // Ron's photo once public/ron-portrait.jpg exists; until then the existing static portrait.
  portrait: __HAS_PORTRAIT__ ? '/ron-portrait.jpg' : '/media/ron/portrait.webp',
  get2: 'https://get2.one',
};

// COPY: the interview. Questions in the visitor's voice; answers in Ron's.
export const hero = {
  question: 'Who is Ron Scott?',
  answer:
    'I design and build products, and I help people learn to use AI. I founded Get2 in 2023 and build its apps myself, from design to front end. Most recently I was an AI Transformation Lead apprentice at Lyft, working on AI literacy across the company.',
  meta: 'Oakland, CA, in the San Francisco Bay Area', // COPY: PROFILE_INFO.location reworded
};

const lyft = EXPERIENCE[0];
export const lyftSection = {
  question: 'What did he do at Lyft?',
  title: lyft.title,
  timeline: clean(lyft.timeline),
  team: 'Culture & Belonging team',
  answer: [
    'I joined Lyft’s Culture & Belonging team through a U.S. Department of Labor Registered Apprenticeship and helped take an enterprise AI-literacy program from zero to every business unit.',
    'I co-built the Amplify AI Champions program end to end, first with my manager, Jasmine, and then with Sabrina when she took over the role: the intake model, a prioritization framework, a three-tier credential system, playbooks and the tracking behind it. I created most of the program’s assets and handled much of the day-to-day work behind it.',
  ],
  facts: [
    { value: '879+', label: 'nominations processed' },
    { value: '91%', label: 'conversion rate' },
    { value: '279', label: 'verified Champions' },
    { value: '100%', label: 'of business units reached' },
  ],
  more: [
    'Evaluated Gemini 1.5 Pro instruction-capacity thresholds and Workato as an enterprise automation platform.',
    'Consolidated 5 fragmented AI tools into one unified dashboard.',
    'Kept 90% project-phase efficiency and 95%+ documentation accuracy with zero rework.',
  ],
};

export type Work = Get2Project & { slug: string; short: string; summary: string; caption?: string; images: { src: string; srcset: string } };

// COPY: two or three sentences per project, condensed from projects.ts (description and
// highlights). The full stories are the case studies on get2.one.
const summaries: Record<string, string> = {
  get2share:
    'A live event photo-sharing web app with nothing to install: every guest’s phone becomes part of one shared camera system. Guests join by QR code or event code, and every photo lands in one live gallery. I load-tested it with simulated guests and ran think-aloud usability sessions that changed the product.',
  'shelter-ridge':
    'A client site for Stephen Keany Marks, who is serializing his first novel. I designed the homepage as an 1856 newspaper from the world of the book, with Chapter 1 to read and a signup for the next one. Mobile speed went from 74 on the old site to 100.',
  'the-board':
    'An interactive simulation of California parole suitability hearings, built to teach insight, accountability and how institutional release works. It models the hearing procedure and its narrative logic so people can prepare and practice.',
  'bus-a-lead-pinochle':
    'A web version of California prison-style cutthroat pinochle. It has character AI, a custom cutscene engine called Yard Reels, and reactive animations.',
  get2puzzle:
    'A jigsaw puzzle app where pieces rotate as well as drag, with difficulty tiers built on rotation. Classic mode uses an image library I curated; Live mode shows slivers of a looping video in every piece.',
  grocerygo:
    'A B2B integration demo app and SDK that uses AI to map shopping-list items to aisle locations in a specific store, to make meal planning and shopping simpler.',
  '3ceipt':
    'A mobile app concept for scanning, storing and sharing receipts, made for busy professionals. I took it through a full UX process during the CROP fellowship: research, personas, wireframes and a tested high-fidelity prototype.',
  priceberg:
    'A reverse-auction shopping concept: instead of bidding up, prices count down over time in categories like TVs, kitchen appliances and computers, guiding shoppers to the best moment to buy.',
  beepboop:
    'An idea for a second, friendly car horn: short chirps and chords for saying thanks, separate from the harsh emergency horn. I took it through concept development, from hardware feasibility research and an ESP32-based architecture to a bill of materials of about $28 a unit and draft firmware logic.',
};

const shortNames: Record<string, string> = {
  'bus-a-lead-pinochle': 'Bus’ A Lead',
  grocerygo: 'GroceryGo',
  '3ceipt': '3Ceipt',
  beepboop: 'BeepBoop',
};

const imageFor = (p: Get2Project) => {
  const base = (p.imageUrl || '').replace('/projects/', '').replace('.jpg', '');
  return {
    src: `/media/work/${base}-960.webp`,
    srcset: `/media/work/${base}-480.webp 480w, /media/work/${base}-960.webp 960w, /media/work/${base}-1600.webp 1600w`,
  };
};

export const works: Work[] = GET2_PROJECTS.map((p) => ({
  ...p,
  name: clean(p.name),
  slug: p.caseStudyUrl ? p.caseStudyUrl.split('/work/')[1] : p.id,
  short: shortNames[p.id] || p.name,
  summary: summaries[p.id] || clean(p.description),
  // Honest image notes, from each project's framing note in projects.ts.
  caption: p.note ? (p.status === 'Concept' ? 'AI-generated illustration of the concept, not a photo of a real device.' : 'Real app screens. The sample photos in them are AI-generated.') : undefined,
  images: imageFor(p),
}));

export const statusText = (w: Work) => (w.client ? 'Live client site' : w.status === 'Live' ? 'Live' : w.status === 'Prototype' ? 'Prototype' : 'Concept, not built');

export const workSection = {
  question: 'What has he built?',
  answer: `Since 2023 I have built the Get2 family on my own: design, front end and product calls. ${works.filter((w) => w.status === 'Live' && !w.client).length} are live, one is a tested prototype and one is a concept. Each has the short version here and the full case study on get2.one. I also build websites for clients as Get2 Studio, starting with Shelter Ridge Books.`,
};

const MONTHS = 'janfebmaraprmayjunjulaugsepoctnovdec';
const endOf = (t: string) => {
  if (/present/i.test(t)) return Infinity;
  const m = [...t.matchAll(/([A-Za-z]{3})\w*\s+(\d{4})/g)].pop();
  return m ? Number(m[2]) * 12 + MONTHS.indexOf(m[1].toLowerCase()) / 3 : 0;
};

export const experienceSection = {
  question: 'Where else has he worked?',
  // Current roles first, then the rest by end date, newest first (profile.ts keeps its own order).
  roles: [...EXPERIENCE.slice(1)].sort((a, b) => endOf(b.timeline) - endOf(a.timeline)).map((e) => ({ ...e, timeline: clean(e.timeline) })),
};

export const studySection = {
  question: 'What has he studied?',
  // COPY: first person from PROFILE_INFO.bio
  answer: 'Two Associate degrees with honors, four Google certificates (two Professional, two Essentials), a Department of Labor apprenticeship, and years of mentoring students.',
  certifications: CERTIFICATIONS,
  skills: SKILLS,
};

export const askSection = {
  heading: 'You get to ask.',
  intro:
    'Ask about my work, my projects or my experience. Answers are written by Claude from my resume and project notes. They can be wrong, so the case studies have the full story.',
  suggestions: [
    'What did Ron do at Lyft?',
    'Which Get2 projects are live?',
    'How was Get2Share tested?',
    'What are his growth areas?',
    'Is Ron open to new roles?',
  ],
};

export const contactSection = {
  question: 'How do I reach him?',
  answer: 'Email me or find me on LinkedIn. I’m open to product and AI roles.', // COPY, from contact.ts
};

// Header nav: the questions, shortened.
export const nav = [
  { href: '/#lyft', label: 'Lyft', id: 'lyft' },
  { href: '/#work', label: 'Work', id: 'work' },
  { href: '/#experience', label: 'Experience', id: 'experience' },
  { href: '/#ask', label: 'Ask', id: 'ask' },
];
