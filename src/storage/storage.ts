import { DEFAULT_AI_SETTINGS } from '../api/aiClient';
import type { AiSettings, KnowledgeItem, KnowledgeResult, PageContent } from '../types/knowledge';

const MAX_KNOWLEDGE_ITEMS = 100;

export const STORAGE_KEYS = {
  knowledgeItems: 'memora.knowledgeItems',
  aiSettings: 'memora.aiSettings',
} as const;

function isKnowledgeItem(value: unknown): value is KnowledgeItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<KnowledgeItem>;
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    typeof item.url === 'string' &&
    typeof item.summary === 'string' &&
    Array.isArray(item.keyInsights) &&
    Array.isArray(item.keywords) &&
    typeof item.createdAt === 'string'
  );
}

export async function getKnowledgeItems(): Promise<KnowledgeItem[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.knowledgeItems);
  const items = stored[STORAGE_KEYS.knowledgeItems];
  if (!Array.isArray(items)) return [];

  return items
    .filter(isKnowledgeItem)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export function createKnowledgeItem(page: PageContent, result: KnowledgeResult): KnowledgeItem {
  return {
    id: crypto.randomUUID(),
    title: page.title,
    url: page.url,
    author: page.author,
    summary: result.summary,
    keyInsights: result.keyInsights,
    keywords: result.keywords,
    notes: result.notes,
    createdAt: new Date().toISOString(),
  };
}

export async function saveKnowledgeItem(item: KnowledgeItem): Promise<void> {
  const current = await getKnowledgeItems();
  const next = [item, ...current.filter((existing) => existing.id !== item.id)].slice(
    0,
    MAX_KNOWLEDGE_ITEMS,
  );
  await chrome.storage.local.set({ [STORAGE_KEYS.knowledgeItems]: next });
}

export async function removeKnowledgeItem(id: string): Promise<void> {
  const current = await getKnowledgeItems();
  await chrome.storage.local.set({
    [STORAGE_KEYS.knowledgeItems]: current.filter((item) => item.id !== id),
  });
}

export async function getAiSettings(): Promise<AiSettings> {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.aiSettings);
  const value = stored[STORAGE_KEYS.aiSettings] as Partial<AiSettings> | undefined;

  return {
    ...DEFAULT_AI_SETTINGS,
    ...value,
    provider: value?.provider === 'openai-compatible' ? 'openai-compatible' : 'mock',
  };
}

export async function saveAiSettings(settings: AiSettings): Promise<void> {
  if (settings.provider === 'openai-compatible') {
    if (!settings.baseUrl.trim() || !settings.model.trim()) {
      throw new Error('Base URL and model are required for an OpenAI-compatible provider.');
    }
    try {
      const url = new URL(settings.baseUrl);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error();
    } catch {
      throw new Error('Enter a valid HTTP or HTTPS base URL.');
    }
  }

  const normalized: AiSettings = {
    provider: settings.provider,
    apiKey: settings.apiKey.trim(),
    baseUrl: settings.baseUrl.trim().replace(/\/+$/, ''),
    model: settings.model.trim(),
  };
  await chrome.storage.local.set({ [STORAGE_KEYS.aiSettings]: normalized });
}
