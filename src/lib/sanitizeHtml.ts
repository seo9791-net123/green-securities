const ALLOWED_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'SPAN', 'A', 'BR', 'FONT']);
const ALLOWED_STYLE_PROPS = new Set([
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'text-decoration',
]);

function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeStyle(styleText: string): string {
  const safeRules: string[] = [];
  const declarations = styleText.split(';');
  for (const decl of declarations) {
    const idx = decl.indexOf(':');
    if (idx === -1) continue;
    const prop = decl.slice(0, idx).trim().toLowerCase();
    const val = decl.slice(idx + 1).trim();
    if (!ALLOWED_STYLE_PROPS.has(prop)) continue;
    if (/expression|javascript:|url\(/i.test(val)) continue;
    safeRules.push(`${prop}: ${val}`);
  }
  return safeRules.join('; ');
}

export function sanitizeCmsHtml(dirtyHtml: string): string {
  if (!dirtyHtml) return '';
  if (typeof DOMParser === 'undefined') {
    return dirtyHtml.replace(/<[^>]*>/g, '');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${dirtyHtml}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return '';

  const cleanNode = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(node.textContent || '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }

    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (!ALLOWED_TAGS.has(tag)) {
      const frag = document.createDocumentFragment();
      el.childNodes.forEach((child) => {
        const cleaned = cleanNode(child);
        if (cleaned) frag.appendChild(cleaned);
      });
      return frag;
    }

    const cleanEl = document.createElement(tag.toLowerCase());

    if (tag === 'A') {
      const href = el.getAttribute('href') || '';
      if (isSafeUrl(href)) {
        cleanEl.setAttribute('href', href.trim());
        if (/^https?:/i.test(href.trim())) {
          cleanEl.setAttribute('target', '_blank');
          cleanEl.setAttribute('rel', 'noopener noreferrer');
        }
        cleanEl.className = 'underline text-[#10B981] hover:opacity-80';
      }
    }

    if (tag === 'FONT') {
      const face = el.getAttribute('face');
      const color = el.getAttribute('color');
      const size = el.getAttribute('size');
      if (face) cleanEl.style.fontFamily = face;
      if (color && !/expression|url\(/i.test(color)) cleanEl.style.color = color;
      if (size) {
        const map: Record<string, string> = {
          '1': '12px',
          '2': '14px',
          '3': '16px',
          '4': '18px',
          '5': '24px',
          '6': '32px',
          '7': '42px',
        };
        if (map[size]) cleanEl.style.fontSize = map[size];
      }
    }

    const rawStyle = el.getAttribute('style');
    if (rawStyle) {
      const safeStyle = sanitizeStyle(rawStyle);
      if (safeStyle) cleanEl.setAttribute('style', safeStyle);
    }

    el.childNodes.forEach((child) => {
      const cleaned = cleanNode(child);
      if (cleaned) cleanEl.appendChild(cleaned);
    });

    return cleanEl;
  };

  const container = document.createElement('div');
  root.childNodes.forEach((child) => {
    const cleaned = cleanNode(child);
    if (cleaned) container.appendChild(cleaned);
  });

  return container.innerHTML;
}
