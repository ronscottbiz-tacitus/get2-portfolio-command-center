// How to reach Ron. Shown on the site and given to the chatbot. Ron supplied the email and the
// availability line (Dec 2026). No phone number, anywhere: not on the site, not in grounding.
export const SITE_URL = 'https://portfolio.get2.one';
export const EMAIL = 'ronaldscott.ca@gmail.com';
export const LINKEDIN = 'https://linkedin.com/in/ronaldscott';
export const AVAILABILITY = 'Open to product & AI roles';
// Set at build time: null until public/ron-scott-resume.pdf exists.
export const RESUME_PATH: string | null = __HAS_RESUME__ ? '/ron-scott-resume.pdf' : null;
export const RESUME_URL = RESUME_PATH ? SITE_URL + RESUME_PATH : null;
