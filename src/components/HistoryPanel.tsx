import type { KnowledgeItem } from '../types/knowledge';
import { BookmarkIcon } from './Icons';

interface HistoryPanelProps {
  items: KnowledgeItem[];
  error?: string;
}

function domainFor(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function HistoryPanel({ items, error }: HistoryPanelProps) {
  return (
    <section className="panel-section">
      <div className="section-heading">
        <span className="eyebrow">Your memory</span>
        <h1>Knowledge library</h1>
        <p>{items.length ? `${items.length} captured page${items.length === 1 ? '' : 's'}` : 'Everything you save will appear here.'}</p>
      </div>

      {error ? <div className="error-box" role="alert"><strong>Library unavailable</strong><p>{error}</p></div> : null}

      {items.length ? (
        <div className="history-list">
          {items.map((item) => (
            <article className="history-item" key={item.id}>
              <div className="history-mark"><BookmarkIcon /></div>
              <div>
                <h2>{item.title}</h2>
                <p>{item.summary}</p>
                <span>{domainFor(item.url)} · {new Date(item.createdAt).toLocaleDateString()}</span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span><BookmarkIcon width={22} height={22} /></span>
          <h2>No saved knowledge yet</h2>
          <p>Capture a page, then save its knowledge card for later.</p>
        </div>
      )}
    </section>
  );
}
