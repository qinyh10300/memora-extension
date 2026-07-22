import { generateKnowledge } from '../api/aiClient';
import { getAiSettings } from '../storage/storage';
import type {
  ExtensionRequest,
  ExtensionResponse,
  GenerateKnowledgeResponse,
} from '../types/messages';

chrome.runtime.onInstalled.addListener(() => {
  console.info('Memora is ready to capture knowledge.');
});

chrome.runtime.onMessage.addListener(
  (request: ExtensionRequest, _sender, sendResponse: (response: ExtensionResponse) => void) => {
    if (request.type === 'PING') {
      sendResponse({ ok: true, data: { status: 'ready' } });
      return false;
    }

    if (request.type !== 'GENERATE_KNOWLEDGE') return undefined;

    void (async () => {
      try {
        const result = await generateKnowledge(request.payload, await getAiSettings());
        sendResponse({ ok: true, data: result } satisfies GenerateKnowledgeResponse);
      } catch (error) {
        sendResponse({
          ok: false,
          error: error instanceof Error ? error.message : 'Unable to generate knowledge.',
        } satisfies GenerateKnowledgeResponse);
      }
    })();

    return true;
  },
);
