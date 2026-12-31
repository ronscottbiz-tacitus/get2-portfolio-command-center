// Fallback answers: used when no ANTHROPIC_API_KEY is configured or the API call fails.
// Keep this in sync with grounding.ts's knowledge base.

import { GET2_PROJECTS } from './projects';
import { CERTIFICATIONS } from './profile';
import { EMAIL, LINKEDIN, RESUME_URL, AVAILABILITY } from './contact';

interface FallbackSection {
  id: string;
  tags: string[];
  content: string;
}

const projectsSection = GET2_PROJECTS.map((p) => {
  const linkParts = [
    p.liveUrl ? `[live](${p.liveUrl})` : null,
    p.caseStudyUrl ? `[case study](${p.caseStudyUrl})` : null,
  ].filter(Boolean);
  const link = linkParts.length ? ` — ${linkParts.join(' · ')}` : '';
  const note = p.note ? ` *(${p.note})*` : '';
  return `* **${p.name}**${link} (${p.status}): ${p.description}${note}`;
}).join('\n');

const certsSection = CERTIFICATIONS.map((c) => `* **${c.name}** — ${c.issuer}`).join('\n');

export const FALLBACK_SECTIONS: FallbackSection[] = [
  {
    // Before 'projects', so "did he build Amplify?" lands here rather than on the build tag.
    id: 'lyft',
    tags: ['lyft', 'amplify', 'champion', 'ai literacy', 'ai-literacy', 'jasmine', 'sabrina'],
    content: `### 🚗 Lyft: AI Transformation Lead / Project Specialist (Apprentice), Aug 2025 to Aug 2026
Ron joined Lyft's Culture & Belonging team through a **U.S. Department of Labor Registered Apprenticeship** and helped take an enterprise AI-literacy program from zero to every business unit.

* **Amplify AI Champions:** co-built end to end, first with his manager, **Jasmine**, then with **Sabrina** when she took over the role: the intake model, a prioritization framework, a three-tier credential system, playbooks and tracking.
* **His part:** he created most of the program's assets and handled much of the day-to-day work behind it.
* **Results:** 879+ nominations processed, 91% conversion rate, 279 verified Champions, 100% of business units reached.`,
  },
  {
    id: 'projects',
    tags: ['project', 'build', 'built', 'get2', 'app', 'product', 'portfolio', 'game', 'puzzle', 'pinochle', 'board', 'grocery'],
    content: `### 🛠️ Get2 Projects and Client Work\n${projectsSection}`,
  },
  {
    id: 'experience',
    tags: ['experience', 'work', 'job', 'career', 'history', 'employer', 'lyft', 'crop', 'urban alchemy', 'tutor', 'aspire'],
    content: `### 💼 Professional Experience Summary
* **Lyft — AI Transformation Lead / Project Specialist (Apprentice)** (Aug 2025 – Aug 2026): Through a U.S. Department of Labor Registered Apprenticeship, helped take an enterprise AI-literacy program from zero to every business unit. Co-built the Amplify AI Champions program, first with his manager, Jasmine, then with Sabrina, and created most of its assets: 879+ nominations processed, 279 verified Champions.
* **Get2 — Founder & Product Builder** (Jun 2023 – Present): Solo-built ${GET2_PROJECTS.filter((p) => !p.client).length} consumer products spanning games, civic tech, and retail tech — from live launches to early-stage concepts.
* **Urban Alchemy — Care Coordinator & Data Systems** (Dec 2023 – Aug 2025): Field coordination and case-data systems work across Salesforce and municipal HMIS platforms.
* **CROP Organization — UX/UI Design & Development Intern/Fellow** (Mar 2023 – Apr 2024): Featured on the Figma blog and spoke at Figma's global headquarters.`,
  },
  {
    id: 'certifications',
    tags: ['certification', 'credential', 'google', 'workato', 'course', 'degree', 'education', 'college', 'gpa', 'apprenticeship', 'dol'],
    content: `### 🎓 Education & Credentials\n${certsSection}`,
  },
  {
    id: 'skills',
    tags: ['skill', 'stack', 'tech', 'technical', 'design', 'figma', 'ai', 'prompt', 'react', 'code', 'development'],
    content: `### ⚙️ Core Skills
* **Product & Design:** 0-to-1 consumer product design, UX research, Figma/Framer, accessibility (WCAG)
* **AI & Emerging Tech:** AI literacy program design, LLM evaluation, prompt engineering, agentic AI frameworks
* **Development:** HTML/CSS/JavaScript, React, TypeScript, Vite, embedded prototyping (ESP32)`,
  },
  {
    id: 'contact',
    tags: ['contact', 'reach', 'email', 'hire', 'hiring', 'available', 'availability', 'open to', 'role', 'linkedin', 'connect', 'resume', 'résumé', 'cv'],
    content: `### 📬 Get in Touch
**${AVAILABILITY.replace('&', 'and')}.** Reach him by email at **[${EMAIL}](mailto:${EMAIL})** or on **[LinkedIn](${LINKEDIN})**.${RESUME_URL ? ` His résumé is here: [Résumé (PDF)](${RESUME_URL}).` : ''}`,
  },
];

export function getFallbackAnswer(message: string): string {
  const m = message.toLowerCase();
  for (const section of FALLBACK_SECTIONS) {
    if (section.tags.some((tag) => m.includes(tag))) {
      return section.content;
    }
  }
  return `### 👋 Welcome
I can tell you about Ron's Get2 projects, his experience at Lyft and elsewhere, his skills, certifications, or how to get in touch. What would you like to know?`;
}
