import { useCallback, useEffect, useState } from 'react';
import type { KnowledgeResult, PageContent } from '../types/knowledge';
import { getActivePage, requestKnowledge } from './extensionClient';

export type CaptureStatus = 'loading-page' | 'ready' | 'analyzing' | 'complete' | 'error';

export function useMemora() {
  const [page, setPage] = useState<PageContent>();
  const [knowledge, setKnowledge] = useState<KnowledgeResult>();
  const [status, setStatus] = useState<CaptureStatus>('loading-page');
  const [error, setError] = useState<string>();

  const loadPage = useCallback(async () => {
    setStatus('loading-page');
    setError(undefined);
    setKnowledge(undefined);
    try {
      setPage(await getActivePage());
      setStatus('ready');
    } catch (reason) {
      setPage(undefined);
      setError(reason instanceof Error ? reason.message : 'Unable to read this page.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  const capture = useCallback(async () => {
    if (!page) return;
    setStatus('analyzing');
    setError(undefined);
    try {
      setKnowledge(await requestKnowledge(page));
      setStatus('complete');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to analyze this page.');
      setStatus('error');
    }
  }, [page]);

  return { page, knowledge, status, error, capture, loadPage };
}
