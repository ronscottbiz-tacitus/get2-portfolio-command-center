// Minimal, safe markdown → HTML for chat answers. Escapes everything first, then allows:
// ### headings, **bold**, *italic*, [text](https://…) links, "- " / "* " lists, paragraphs.
// Links are limited to http(s) and mailto; nothing else becomes markup.
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(s: string) {
  let out = esc(s);
  out = out.replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)/g, (_m, text, href) => {
    const ext = href.startsWith('http');
    return `<a href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
  });
  // Bare URLs that are not already inside a link.
  out = out.replace(/(^|[\s(])((?:https?:\/\/)[^\s<)]+[^\s<).,;:!?])/g, (_m, pre, url) => `${pre}<a href="${url}" target="_blank" rel="noopener">${url.replace(/^https?:\/\//, '')}</a>`);
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  // House rule: no em/en dashes in visible text.
  out = out.replace(/\s[—–]\s/g, ': ').replace(/[—–]/g, ', ');
  return out;
}

export function renderMarkdown(src: string): string {
  const lines = src.replace(/\r/g, '').split('\n');
  const html: string[] = [];
  let list: string[] | null = null;
  let para: string[] = [];
  const flushPara = () => { if (para.length) { html.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const flushList = () => { if (list) { html.push(`<ul>${list.map((li) => `<li>${inline(li)}</li>`).join('')}</ul>`); list = null; } };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const h = line.match(/^#{1,6}\s+(.*)$/);
    const li = line.match(/^\s*[-*•]\s+(.*)$/);
    if (!line.trim()) { flushPara(); flushList(); continue; }
    if (h) { flushPara(); flushList(); html.push(`<h3>${inline(h[1])}</h3>`); continue; }
    if (li) { flushPara(); (list ??= []).push(li[1]); continue; }
    flushList();
    para.push(line.trim());
  }
  flushPara();
  flushList();
  return html.join('');
}
