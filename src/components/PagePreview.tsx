import type { PageContent } from '../types/knowledge';

interface PagePreviewProps {
  page: PageContent;
}

function domainFor(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function PagePreview({ page }: PagePreviewProps) {
  const domain = domainFor(page.url);

  return (
    <section className="page-card" aria-label="Current page">
      <div className="site-mark" aria-hidden="true">
        {domain.charAt(0).toUpperCase()}
      </div>
      <div className="page-meta">
        <span className="eyebrow">Current page</span>
        <h2 title={page.title}>{page.title}</h2>
        <p>
          {domain}
          {page.author ? <><span className="dot">·</span>{page.author}</> : null}
        </p>
      </div>
    </section>
  );
}
