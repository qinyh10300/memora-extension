import type { KnowledgeResult, PageContent } from '../types/knowledge';
import { BookmarkIcon, CheckIcon, CopyIcon } from './Icons';

interface KnowledgeCardProps {
  page: PageContent;
  knowledge: KnowledgeResult;
  copied: boolean;
  saved: boolean;
  saving: boolean;
  onCopy: () => void;
  onSave: () => void;
}

export function KnowledgeCard({
  page,
  knowledge,
  copied,
  saved,
  saving,
  onCopy,
  onSave,
}: KnowledgeCardProps) {
  return (
    <article className="knowledge-card">
      <div className="knowledge-head">
        <div>
          <span className="eyebrow">Knowledge card</span>
          <h2>{page.title}</h2>
        </div>
        <button className="icon-button subtle" onClick={onCopy} aria-label="Copy knowledge card">
          {copied ? <CheckIcon /> : <CopyIcon />}
        </button>
      </div>

      <section className="knowledge-section">
        <h3>Summary</h3>
        <p>{knowledge.summary}</p>
      </section>

      <section className="knowledge-section">
        <h3>Key insights</h3>
        <ol className="insight-list">
          {knowledge.keyInsights.map((insight, index) => (
            <li key={`${index}-${insight}`}>
              <span>{index + 1}</span>
              <p>{insight}</p>
            </li>
          ))}
        </ol>
      </section>

      {knowledge.keywords.length ? (
        <section className="knowledge-section">
          <h3>Keywords</h3>
          <div className="keyword-list">
            {knowledge.keywords.map((keyword) => <span key={keyword}>{keyword}</span>)}
          </div>
        </section>
      ) : null}

      {knowledge.notes ? (
        <section className="knowledge-section notes">
          <h3>Notes</h3>
          <p>{knowledge.notes}</p>
        </section>
      ) : null}

      <button className={`secondary-button save-button${saved ? ' is-saved' : ''}`} onClick={onSave} disabled={saved || saving}>
        {saved ? <CheckIcon /> : <BookmarkIcon />}
        {saved ? 'Saved to library' : saving ? 'Saving…' : 'Save to library'}
      </button>
    </article>
  );
}
