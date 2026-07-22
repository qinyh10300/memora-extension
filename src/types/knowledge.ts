export interface PageContent {
  title: string;
  url: string;
  author?: string;
  content: string;
}

export interface KnowledgeResult {
  summary: string;
  keyInsights: string[];
  keywords: string[];
  notes?: string;
}

export interface KnowledgeItem extends KnowledgeResult {
  id: string;
  title: string;
  url: string;
  author?: string;
  createdAt: string;
}

export interface AiSettings {
  provider: 'mock' | 'openai-compatible';
  apiKey: string;
  baseUrl: string;
  model: string;
}
