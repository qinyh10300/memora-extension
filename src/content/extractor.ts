import type { ExtensionRequest, ExtractPageResponse } from '../types/messages';
import type { PageContent } from '../types/knowledge';

const MAX_CONTENT_LENGTH = 50_000;
const MIN_USEFUL_CONTENT_LENGTH = 120;

const NOISE_SELECTORS = [
  'script',
  'style',
  'noscript',
  'template',
  'svg',
  'canvas',
  'iframe',
  'nav',
  'footer',
  'aside',
  'form',
  '[role="navigation"]',
  '[role="banner"]',
  '[role="contentinfo"]',
  '[aria-hidden="true"]',
  '[hidden]',
  '.nav',
  '.navbar',
  '.navigation',
  '.menu',
  '.sidebar',
  '.footer',
  '.advertisement',
  '.sponsored',
  '[class~="ad"]',
  '[id~="ad"]',
  '[data-ad]',
  '[data-ad-slot]',
  '.cookie-banner',
  '.newsletter',
  '.share-buttons',
  '.social-share',
].join(',');

const CONTENT_SELECTORS = [
  'article',
  'main',
  '[role="main"]',
  '.post-content',
  '.article-content',
  '.entry-content',
  '.content-body',
  '.markdown-body',
];

function normalizeText(value: string): string {
  return value
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function removeNoise(root: ParentNode): void {
  root.querySelectorAll(NOISE_SELECTORS).forEach((element) => element.remove());
}

function linkDensity(element: Element): number {
  const textLength = normalizeText(element.textContent ?? '').length;
  if (!textLength) return 1;

  const linkLength = Array.from(element.querySelectorAll('a')).reduce(
    (total, link) => total + normalizeText(link.textContent ?? '').length,
    0,
  );

  return linkLength / textLength;
}

function scoreCandidate(element: Element): number {
  const textLength = normalizeText(element.textContent ?? '').length;
  const paragraphCount = element.querySelectorAll('p').length;
  const headingCount = element.querySelectorAll('h1, h2, h3').length;
  const densityPenalty = Math.min(linkDensity(element), 0.8);

  return (textLength + paragraphCount * 80 + headingCount * 30) * (1 - densityPenalty);
}

function selectMainContent(root: HTMLElement): Element {
  const candidates = CONTENT_SELECTORS.flatMap((selector) =>
    Array.from(root.querySelectorAll(selector)),
  ).filter((element) => normalizeText(element.textContent ?? '').length >= MIN_USEFUL_CONTENT_LENGTH);

  return candidates.sort((left, right) => scoreCandidate(right) - scoreCandidate(left))[0] ?? root;
}

function blockText(element: Element): string {
  const tag = element.tagName.toLowerCase();
  const text = normalizeText(element.textContent ?? '');
  if (!text) return '';

  if (/^h[1-3]$/.test(tag)) return `## ${text}`;
  if (tag === 'li') return `- ${text}`;
  if (tag === 'blockquote') return `> ${text}`;
  return text;
}

function extractReadableText(element: Element): string {
  const blocks = Array.from(element.querySelectorAll('h1, h2, h3, p, li, blockquote, pre'));
  if (!blocks.length) {
    return normalizeText(element.textContent ?? '').slice(0, MAX_CONTENT_LENGTH);
  }

  const seen = new Set<string>();
  const content = blocks
    .map(blockText)
    .filter((text) => {
      if (!text || seen.has(text)) return false;
      seen.add(text);
      return true;
    })
    .join('\n\n');

  return normalizeText(content).slice(0, MAX_CONTENT_LENGTH);
}

function getMetaContent(selectors: string[]): string | undefined {
  for (const selector of selectors) {
    const content = document.querySelector<HTMLMetaElement>(selector)?.content.trim();
    if (content) return content;
  }
  return undefined;
}

function authorFromJsonLd(): string | undefined {
  const scripts = document.querySelectorAll<HTMLScriptElement>('script[type="application/ld+json"]');

  for (const script of scripts) {
    try {
      const parsed: unknown = JSON.parse(script.textContent ?? 'null');
      const entries = Array.isArray(parsed) ? parsed : [parsed];

      for (const entry of entries) {
        if (!entry || typeof entry !== 'object' || !('author' in entry)) continue;
        const author = (entry as { author?: unknown }).author;
        const authors = Array.isArray(author) ? author : [author];
        const names = authors
          .map((value) => {
            if (typeof value === 'string') return value;
            if (value && typeof value === 'object' && 'name' in value) {
              return String((value as { name: unknown }).name);
            }
            return '';
          })
          .filter(Boolean);

        if (names.length) return names.join(', ');
      }
    } catch {
      // Invalid JSON-LD is common and should not prevent the page capture.
    }
  }
  return undefined;
}

function extractAuthor(): string | undefined {
  const author =
    getMetaContent([
      'meta[name="author"]',
      'meta[property="article:author"]',
      'meta[name="byl"]',
      'meta[name="parsely-author"]',
    ]) ?? authorFromJsonLd();

  if (author) return normalizeText(author).slice(0, 160);

  const visibleAuthor = document.querySelector<HTMLElement>(
    '[rel="author"], .byline, [class~="author"], [itemprop="author"]',
  )?.innerText;
  const normalized = normalizeText(visibleAuthor ?? '');
  return normalized && normalized.length <= 160 ? normalized : undefined;
}

export function extractPageContent(): PageContent {
  const clonedBody = document.body.cloneNode(true) as HTMLElement;
  removeNoise(clonedBody);
  const content = extractReadableText(selectMainContent(clonedBody));

  if (content.length < MIN_USEFUL_CONTENT_LENGTH) {
    throw new Error('This page does not contain enough readable text to capture.');
  }

  return {
    title: normalizeText(document.title) || 'Untitled page',
    url: window.location.href,
    author: extractAuthor(),
    content,
  };
}

chrome.runtime.onMessage.addListener(
  (request: ExtensionRequest, _sender, sendResponse: (response: ExtractPageResponse) => void) => {
    if (request.type !== 'EXTRACT_PAGE') return undefined;

    try {
      sendResponse({ ok: true, data: extractPageContent() });
    } catch (error) {
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : 'Failed to extract this page.',
      });
    }
    return false;
  },
);
