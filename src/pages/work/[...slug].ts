// The long case studies moved to get2.one. Any old /work/<slug> URL here (with or without a
// trailing slash) gets a permanent redirect to the same case study there, or to get2.one/work.
import type { APIRoute } from 'astro';
import { GET2_PROJECTS } from '../../data/projects';

export const prerender = false;

const slugs = new Set(GET2_PROJECTS.flatMap((p) => (p.caseStudyUrl && !p.client ? [p.caseStudyUrl.split('/work/')[1]] : [])));

export const ALL: APIRoute = ({ params }) => {
  const slug = (params.slug || '').replace(/\/+$/, '');
  const location = slugs.has(slug) ? `https://get2.one/work/${slug}` : 'https://get2.one/work';
  return new Response(null, { status: 301, headers: { location, 'cache-control': 'public, max-age=86400' } });
};
