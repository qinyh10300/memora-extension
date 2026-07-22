import type { AiSettings, KnowledgeResult, PageContent } from '../types/knowledge';

const MAX_AI_CONTENT_LENGTH = 30_000;
const REQUEST_TIMEOUT_MS = 45_000;

export const DEFAULT_AI_SETTINGS: AiSettings = {
  provider: 'mock',
  apiKey: '',
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
};

export interface AiProvider {
  generateKnowledge(input: PageContent): Promise<KnowledgeResult>;
}

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string } }>;
  error?: { message?: string };
}

const STOP_WORDS = new Set([
  'about',
  'after',
  'also',
  'and',
  'are',
  'been',
  'but',
  'can',
  'for',
  'from',
  'has',
  'have',
  'into',
  'its',
  'more',
  'not',
  'that',
  'the',
  'their',
  'this',
  'through',
  'use',
  'using',
  'was',
  'were',
  'will',
  'with',
  'you',
  'your',
]);

function cleanSentence(value: string): string {
  return value.replace(/^#+\s*|^[-*>]\s*/g, '').replace(/\s+/g, ' ').trim();
}

function mockKeywords(input: PageContent): string[] {
  const source = `${input.title} ${input.content.slice(0, 8_000)}`;
  const counts = new Map<string, number>();
  const words = source.match(/[A-Za-z][A-Za-z0-9-]{2,}/g) ?? [];

  words.forEach((word) => {
    const normalized = word.toLowerCase();
    if (STOP_WORDS.has(normalized)) return;
    counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
  });

  const english = [...counts.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 6)
    .map(([word]) => word.replace(/\b\w/g, (letter) => letter.toUpperCase()));
  const chinese = source.match(/[\p{Script=Han}]{2,6}/gu)?.slice(0, 6) ?? [];

  return [...new Set([...english, ...chinese])].slice(0, 6);
}

class MockProvider implements AiProvider {
  async generateKnowledge(input: PageContent): Promise<KnowledgeResult> {
    const sentences = input.content
      .split(/(?<=[.!?。！？])\s*|\n{2,}/)
      .map(cleanSentence)
      .filter((sentence) => sentence.length >= 35);
    const fallback = cleanSentence(input.content).slice(0, 320);
    const selected = sentences.length ? sentences : [fallback];

    return {
      summary: selected.slice(0, 2).join(' ').slice(0, 600),
      keyInsights: selected.slice(0, 4).map((sentence) => sentence.slice(0, 280)),
      keywords: mockKeywords(input),
      notes: 'Preview generated locally with the Mock Provider. Configure an API key for AI analysis.',
    };
  }
}

function completionEndpoint(baseUrl: string): string {
  const normalized = baseUrl.trim().replace(/\/+$/, '');
  if (!normalized) throw new Error('AI base URL is required.');
  return normalized.endsWith('/chat/completions') ? normalized : `${normalized}/chat/completions`;
}

function parseKnowledgeResult(raw: string): KnowledgeResult {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const candidate = fenced ?? raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
  let parsed: unknown;

  try {
    parsed = JSON.parse(candidate.trim());
  } catch {
    throw new Error('The AI returned an invalid JSON response. Please try again.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('The AI response did not contain a knowledge object.');
  }

  const value = parsed as Partial<KnowledgeResult>;
  const keyInsights = Array.isArray(value.keyInsights)
    ? value.keyInsights.filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
    : [];
  const keywords = Array.isArray(value.keywords)
    ? value.keywords.filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
    : [];

  if (typeof value.summary !== 'string' || !value.summary.trim() || !keyInsights.length) {
    throw new Error('The AI response is missing a summary or key insights.');
  }

  return {
    summary: value.summary.trim(),
    keyInsights: keyInsights.map((item) => item.trim()).slice(0, 8),
    keywords: keywords.map((item) => item.trim()).slice(0, 12),
    notes: typeof value.notes === 'string' && value.notes.trim() ? value.notes.trim() : undefined,
  };
}

class OpenAiCompatibleProvider implements AiProvider {
  constructor(private readonly settings: AiSettings) {}

  async generateKnowledge(input: PageContent): Promise<KnowledgeResult> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const messages = [
      {
        role: 'system',
        content:
          'You are Memora, an expert knowledge analyst. Return only valid JSON with: summary (string), keyInsights (string[]), keywords (string[]), and notes (optional string). Preserve the source language. Be concise, specific, and do not invent facts.',
      },
      {
        role: 'user',
        content: [
          `Title: ${input.title}`,
          `URL: ${input.url}`,
          input.author ? `Author: ${input.author}` : '',
          '',
          'Page content:',
          input.content.slice(0, MAX_AI_CONTENT_LENGTH),
        ]
          .filter(Boolean)
          .join('\n'),
      },
    ];

    const sendRequest = (jsonMode: boolean) =>
      fetch(completionEndpoint(this.settings.baseUrl), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.settings.apiKey}`,
        },
        body: JSON.stringify({
          model: this.settings.model,
          temperature: 0.2,
          ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
          messages,
        }),
        signal: controller.signal,
      });

    try {
      let response = await sendRequest(true);
      let payload = (await response.json().catch(() => ({}))) as ChatCompletionResponse;

      // Some compatible providers implement Chat Completions but not JSON mode.
      if (!response.ok && (response.status === 400 || response.status === 422)) {
        response = await sendRequest(false);
        payload = (await response.json().catch(() => ({}))) as ChatCompletionResponse;
      }

      if (!response.ok) {
        throw new Error(payload.error?.message || `AI request failed with status ${response.status}.`);
      }

      const content = payload.choices?.[0]?.message?.content;
      if (!content) throw new Error('The AI returned an empty response.');
      return parseKnowledgeResult(content);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new Error('The AI request timed out. Please try again.');
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
}

export function createAiProvider(settings: AiSettings): AiProvider {
  if (settings.provider === 'mock' || !settings.apiKey.trim()) return new MockProvider();
  return new OpenAiCompatibleProvider(settings);
}

export async function generateKnowledge(
  input: PageContent,
  settings: AiSettings = DEFAULT_AI_SETTINGS,
): Promise<KnowledgeResult> {
  return createAiProvider(settings).generateKnowledge(input);
}
