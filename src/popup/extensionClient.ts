import type { KnowledgeResult, PageContent } from '../types/knowledge';
import type { ExtractPageResponse, GenerateKnowledgeResponse } from '../types/messages';

function supportedPage(url?: string): boolean {
  return Boolean(url && /^https?:\/\//i.test(url));
}

async function requestExtraction(tabId: number): Promise<ExtractPageResponse> {
  return chrome.tabs.sendMessage(tabId, { type: 'EXTRACT_PAGE' }) as Promise<ExtractPageResponse>;
}

export async function getActivePage(): Promise<PageContent> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !supportedPage(tab.url)) {
    throw new Error('Open a regular web page to capture it with Memora.');
  }

  let response: ExtractPageResponse;
  try {
    response = await requestExtraction(tab.id);
  } catch {
    // Existing tabs do not receive new content scripts after an extension reload.
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content/extractor.js'],
    });
    response = await requestExtraction(tab.id);
  }

  if (!response.ok) throw new Error(response.error);
  return response.data;
}

export async function requestKnowledge(page: PageContent): Promise<KnowledgeResult> {
  const response = (await chrome.runtime.sendMessage({
    type: 'GENERATE_KNOWLEDGE',
    payload: page,
  })) as GenerateKnowledgeResponse;

  if (!response?.ok) throw new Error(response?.error || 'Memora could not reach the AI provider.');
  return response.data;
}
