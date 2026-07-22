import { useMemo, useState } from 'react';
import { Brand } from '../components/Brand';
import { HistoryPanel } from '../components/HistoryPanel';
import { KnowledgeCard } from '../components/KnowledgeCard';
import { RefreshIcon, SettingsIcon, SparklesIcon } from '../components/Icons';
import { PagePreview } from '../components/PagePreview';
import { SettingsPanel } from '../components/SettingsPanel';
import { useMemora } from './useMemora';
import { useAiSettings, useKnowledgeLibrary } from './useStorage';
import './popup.css';

type View = 'capture' | 'library' | 'settings';

function knowledgeAsMarkdown(title: string, url: string, summary: string, insights: string[], keywords: string[], notes?: string): string {
  return [
    `# ${title}`,
    `[Source](${url})`,
    '',
    '## Summary',
    summary,
    '',
    '## Key Insights',
    ...insights.map((insight, index) => `${index + 1}. ${insight}`),
    '',
    '## Keywords',
    keywords.join(', '),
    ...(notes ? ['', '## Notes', notes] : []),
  ].join('\n');
}

export function Popup() {
  const { page, knowledge, status, error, capture, loadPage } = useMemora();
  const [view, setView] = useState<View>('capture');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string>();
  const { items, savedItemId, storageError, saving, saveCapture, resetSaved } = useKnowledgeLibrary();
  const { settings, settingsSaved, settingsError, updateSettings, saveSettings } = useAiSettings();
  const isLoading = status === 'loading-page';
  const isAnalyzing = status === 'analyzing';
  const providerName = settings.provider === 'mock' || !settings.apiKey.trim()
    ? 'Mock'
    : settings.model || 'AI';

  const captureLabel = useMemo(() => {
    if (isAnalyzing) return 'Building your knowledge card…';
    return 'Capture Knowledge';
  }, [isAnalyzing]);

  const copyKnowledge = async () => {
    if (!page || !knowledge) return;
    try {
      await navigator.clipboard.writeText(
        knowledgeAsMarkdown(page.title, page.url, knowledge.summary, knowledge.keyInsights, knowledge.keywords, knowledge.notes),
      );
      setCopyError(undefined);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1_600);
    } catch {
      setCopyError('Clipboard access was denied. Please try again.');
    }
  };

  if (view === 'settings') {
    return (
      <div className="app-shell">
        <SettingsPanel
          settings={settings}
          saved={settingsSaved}
          error={settingsError}
          onChange={updateSettings}
          onSave={() => void saveSettings()}
          onBack={() => setView('capture')}
        />
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Brand />
        <div className="topbar-actions">
          <span className="provider-badge"><i />{providerName}</span>
          <button className="icon-button" onClick={() => setView('settings')} aria-label="AI settings"><SettingsIcon /></button>
        </div>
      </header>

      <nav className="tabs" aria-label="Memora sections">
        <button className={view === 'capture' ? 'active' : ''} onClick={() => setView('capture')}>Capture</button>
        <button className={view === 'library' ? 'active' : ''} onClick={() => setView('library')}>Library<span>{items.length}</span></button>
      </nav>

      {view === 'library' ? <HistoryPanel items={items} error={storageError} /> : (
        <main className="capture-view">
          {status === 'complete' && page && knowledge ? (
            <>
              <KnowledgeCard
                page={page}
                knowledge={knowledge}
                copied={copied}
                saved={Boolean(savedItemId)}
                saving={saving}
                onCopy={() => void copyKnowledge()}
                onSave={() => void saveCapture(page, knowledge)}
              />
              {storageError ? <div className="error-box compact" role="alert"><strong>Save failed</strong><p>{storageError}</p></div> : null}
              {copyError ? <div className="error-box compact" role="alert"><strong>Copy failed</strong><p>{copyError}</p></div> : null}
              <button className="text-button" onClick={() => { setCopyError(undefined); resetSaved(); void loadPage(); }}><RefreshIcon />Capture again</button>
            </>
          ) : (
            <>
              <section className="hero-copy">
                <span className="eyebrow"><SparklesIcon width={14} height={14} />AI knowledge capture</span>
                <h1>Remember what<br />matters.</h1>
                <p>Turn this page into a clear summary, key insights, and reusable knowledge.</p>
              </section>

              {isLoading ? (
                <div className="page-card skeleton-card" aria-label="Reading current page">
                  <span className="skeleton square" />
                  <div><span className="skeleton short" /><span className="skeleton long" /><span className="skeleton medium" /></div>
                </div>
              ) : page ? <PagePreview page={page} /> : null}

              {error ? (
                <div className="error-box" role="alert">
                  <strong>Capture unavailable</strong>
                  <p>{error}</p>
                  <button onClick={() => void loadPage()}><RefreshIcon />Try again</button>
                </div>
              ) : null}

              <button className="primary-button capture-button" disabled={!page || isLoading || isAnalyzing} onClick={() => void capture()}>
                {isAnalyzing ? <span className="spinner" /> : <SparklesIcon />}
                {captureLabel}
              </button>

              <p className="privacy-note">Page content stays local unless you connect an AI provider.</p>
            </>
          )}
        </main>
      )}
    </div>
  );
}
