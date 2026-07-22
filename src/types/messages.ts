import type { KnowledgeResult, PageContent } from './knowledge';

export type ExtensionRequest =
  | { type: 'EXTRACT_PAGE' }
  | { type: 'GENERATE_KNOWLEDGE'; payload: PageContent }
  | { type: 'PING' };

export type ExtensionResponse<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type ExtractPageResponse = ExtensionResponse<PageContent>;
export type GenerateKnowledgeResponse = ExtensionResponse<KnowledgeResult>;
