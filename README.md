<div align="center">

## [🇬🇧 English](./README.md) · [🇨🇳 中文](./README_CN.md)

<img src="public/icons/icon-128.png" width="96" alt="Memora Extension icon">

# ✨ Memora Extension

### Remember the Web before the tab disappears.

Turn the page you are reading into a clean, reusable knowledge card—with the
source, summary, key insights, keywords, notes, and Markdown ready to go.

![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4)
![React](https://img.shields.io/badge/React-19-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6)
![Vite](https://img.shields.io/badge/Vite-7-646CFF)

<p>
  <a href="#-quick-start"><strong>🚀 Quick Start</strong></a>
  ·
  <a href="#-architecture">🏗️ Architecture</a>
  ·
  <a href="#-privacy-and-security">🔐 Privacy</a>
  ·
  <a href="https://github.com/qinyh10300/Memora">🧠 Memora</a>
</p>

</div>

> 🧪 **MVP status:** v0.1 works as an unpacked extension in current Chrome and
> Microsoft Edge. It supports page extraction, Mock or OpenAI-compatible
> analysis, Markdown copy, and a local library of the latest 100 captures. It
> has not been published to a browser store yet.

## ✨ Product at a glance

- 🪄 **One-click capture** — convert the active article or page into structured
  knowledge instead of saving another context-free bookmark.
- 🧹 **Readable extraction** — remove navigation, footers, sidebars, scripts,
  ads, cookie banners, and other common page noise.
- 🤖 **Provider-flexible AI** — use an OpenAI-compatible endpoint, or run the
  complete workflow locally with the built-in Mock Provider.
- 📚 **Local knowledge library** — keep the latest 100 cards in
  `chrome.storage.local`.
- 📝 **Markdown-ready output** — copy a card with its source, summary, insights,
  keywords, and notes.
- 🔒 **User-triggered access** — read the active page only when the user opens
  the extension and asks it to capture.

## 💫 Why Memora Extension?

Bookmarks remember where something was. Memora Extension helps you remember
**why it mattered**.

Instead of leaving a useful article inside “tabs I will read later,” the
extension turns it into a compact knowledge object you can inspect, copy, and
reuse:

```text
Web page
  → clean readable content
  → summary + key insights + keywords
  → local knowledge card
  → Markdown, notes, or a future knowledge system
```

The project is intentionally small and modular. The extraction layer does not
call AI. The popup does not contain provider logic. Storage is behind a
repository boundary. Each part can evolve without turning the extension into a
single untestable script.

## 🪄 User experience

1. Open an HTTP/HTTPS article or content page.
2. Click the Memora icon.
3. Review the detected title, source URL, author, and readable content.
4. Click **Capture Knowledge**.
5. Inspect the generated summary, insights, keywords, and optional notes.
6. Save it to the local library or copy the card as Markdown.

The popup also lets users switch between capture, history, and AI settings
without leaving the active page.

## 🧠 How page extraction works

The content script clones the current document before cleaning it. It then:

- removes known navigation, footer, advertising, sharing, cookie, and hidden
  elements;
- evaluates common content containers such as `article`, `main`, and
  `.post-content`;
- scores candidates using readable length, paragraph/headline density, and link
  density;
- converts headings, lists, quotes, paragraphs, and code-like blocks into
  readable text;
- deduplicates repeated blocks and normalizes whitespace;
- extracts authors from metadata, JSON-LD, or visible bylines;
- limits the final page payload to 50,000 characters.

This is a lightweight heuristic extractor, not a claim of perfect readability
for every site.

## 🏗️ Architecture

```mermaid
flowchart LR
    USER["👤 User"] --> POPUP["React popup"]
    POPUP --> CLIENT["Extension client"]

    CLIENT -->|tabs.sendMessage| CONTENT["Content script"]
    CONTENT --> EXTRACTOR["Page extractor<br/>clean + score + normalize"]

    CLIENT -->|runtime.sendMessage| WORKER["MV3 service worker"]
    WORKER --> PROVIDER["AI provider factory"]
    PROVIDER --> MOCK["Local Mock Provider"]
    PROVIDER --> OPENAI["OpenAI-compatible API"]

    POPUP --> STORAGE["Storage repository"]
    STORAGE --> LOCAL[("chrome.storage.local")]

    EXTRACTOR --> CLIENT
    WORKER --> CLIENT
```

### Execution boundaries

| Layer | Responsibility | Explicit non-responsibility |
| --- | --- | --- |
| `popup` | rendering, user interaction, extension-context orchestration | no provider implementation |
| `content` | read and clean the current page | no AI calls or persistence |
| `background` | own asynchronous AI requests in the service worker | no UI state |
| `api` | provider interface, prompt, parsing, timeout, error normalization | no page DOM access |
| `storage` | settings, schema validation, card history | no extraction or AI |
| `types` | domain models and cross-context message protocols | no runtime side effects |

## 🔄 End-to-end data flow

```mermaid
sequenceDiagram
    participant U as User
    participant P as Popup
    participant C as Content Script
    participant B as Service Worker
    participant A as AI Provider
    participant S as Local Storage

    U->>P: Open extension
    P->>C: Request current-page extraction
    C-->>P: Title, URL, author, readable content
    U->>P: Capture Knowledge
    P->>B: Generate structured knowledge
    B->>A: Mock or OpenAI-compatible request
    A-->>B: Summary, insights, keywords, notes
    B-->>P: Validated knowledge result
    U->>P: Save or copy
    P->>S: Store latest knowledge card
```

## 🤖 AI provider design

`AiProvider` exposes one small contract:

```ts
interface AiProvider {
  generateKnowledge(input: PageContent): Promise<KnowledgeResult>;
}
```

Two implementations are included:

- **Mock Provider** — works without an API key or network request. It builds a
  deterministic preview from page sentences and keyword frequency.
- **OpenAI Compatible Provider** — calls a Chat Completions-compatible endpoint,
  requests JSON output, validates the response, falls back when JSON mode is
  unsupported, and enforces a 45-second timeout.

The prompt asks the provider to preserve the source language, stay concise, and
avoid inventing facts.

## 🔐 Privacy and security

| Data | Where it goes |
| --- | --- |
| Current page content | stays inside the extension unless the user starts AI analysis |
| Mock Provider input | processed locally without a network request |
| OpenAI-compatible input | sent to the user-configured provider after capture is requested |
| Knowledge history | stored locally in `chrome.storage.local` |
| API settings and key | stored in the current browser profile's `chrome.storage.local` |
| Source code and Git history | must never contain real API keys |

The MVP stores a user-supplied API key in extension-local storage. This is more
private than committing it, but it is **not** a server-side secret vault.
Production distribution should use a trusted backend proxy, short-lived tokens,
or a deliberate bring-your-own-key model.

Required permissions are intentionally scoped:

- `activeTab` — access the current tab after a user gesture;
- `scripting` — inject the extractor into an already-open supported page;
- `storage` — keep settings and recent knowledge cards;
- HTTP/HTTPS host permissions — extract supported Web pages and reach the
  user-configured provider.

Protected pages such as `chrome://`, `edge://`, and browser extension stores
cannot be captured.

## 📦 Project structure

```text
memora-extension/
├── public/icons/             # Extension artwork
├── src/
│   ├── api/                  # AI provider interface and implementations
│   ├── background/           # Manifest V3 service worker
│   ├── components/           # Popup UI components
│   ├── content/              # DOM extraction and cleanup
│   ├── popup/                # React entry, orchestration, view state
│   ├── storage/              # Local settings and knowledge repository
│   └── types/                # Domain types and message contracts
├── manifest.json             # Chrome/Edge Manifest V3 definition
├── popup.html                # Extension popup entry
├── vite.config.ts            # Multi-entry extension build
├── tsconfig*.json            # Strict TypeScript configuration
└── package.json              # Reproducible developer commands
```

## 🚀 Quick start

### Requirements

- Node.js 20.19+ or 22.12+
- npm 10+
- Current Chrome or Microsoft Edge

### Install and build

```bash
npm ci
npm run typecheck
npm run build
```

The production extension is generated in `dist/`.

### Load into Chrome

1. Open `chrome://extensions/`.
2. Enable **Developer mode**.
3. Select **Load unpacked**.
4. Choose this repository's `dist/` directory.
5. Open an HTTP/HTTPS content page and click the Memora toolbar icon.

After rebuilding, click **Reload** on the extension card. If a target page was
already open before the extension reload, refresh that page if on-demand script
injection is blocked.

### Load into Microsoft Edge

1. Open `edge://extensions/`.
2. Enable **Developer mode**.
3. Select **Load unpacked**.
4. Choose `dist/`.

## ⚙️ Configure a provider

The default Mock Provider needs no key and sends no network traffic.

To use an external model, open the popup settings and select
**OpenAI Compatible**, then configure:

- **Base URL** — for example `https://api.openai.com/v1`;
- **Model** — for example `gpt-4o-mini`, or another compatible model;
- **API Key** — a key issued by that provider.

The extension sends:

```text
POST {baseUrl}/chat/completions
```

If the Base URL already ends in `/chat/completions`, the path is not appended
again.

## ✅ Developer workflow

| Command | Purpose |
| --- | --- |
| `npm ci` | install exactly what is recorded in `package-lock.json` |
| `npm run dev` | run the popup as a Vite page for fast UI iteration |
| `npm run typecheck` | run strict TypeScript project checks |
| `npm run build` | typecheck and create the production extension bundle |
| `npm run preview` | preview the production popup build |

There is no automated test suite or CI workflow yet. Until those are added,
`npm run typecheck` and `npm run build` are the minimum merge gate, followed by
manual Chrome and Edge checks for capture, settings, history, and Markdown copy.

## 📚 Knowledge model

```ts
interface KnowledgeItem {
  id: string;
  title: string;
  url: string;
  author?: string;
  summary: string;
  keyInsights: string[];
  keywords: string[];
  notes?: string;
  createdAt: string;
}
```

The schema is intentionally small and portable so the storage repository can
later move to IndexedDB, encrypted sync, a vector database, or an Agent tool
without rewriting extraction and UI code.

## ⚠️ Current limits

- Extraction is heuristic and cannot cover every complex site.
- Extracted text is capped at 50,000 characters; AI input at 30,000.
- The local library keeps the latest 100 cards.
- History search, edit, delete, export, and cloud sync are not implemented yet.
- Scanned PDFs, paywalls, login walls, and closed Shadow DOM may not expose
  useful content.
- Browser-store packaging and automated cross-browser tests are still pending.

## 🗺️ Roadmap

- [x] Manifest V3 capture flow for Chrome and Edge
- [x] Readable-content extraction and author discovery
- [x] Mock and OpenAI-compatible providers
- [x] Local knowledge library and Markdown copy
- [ ] IndexedDB repository and full-text history search
- [ ] Embeddings and cross-page RAG
- [ ] Knowledge graph for entities and citations
- [ ] Encrypted account sync and conflict handling
- [ ] Agent Tool interface for active retrieval and reuse
- [ ] Automated tests, CI, and browser-store packaging

## 🔗 Related project

[Memora](https://github.com/qinyh10300/Memora) is the server-backed,
permission-aware memory system for personal and team ideas. This extension is a
standalone capture experiment today; future integration should preserve
Memora's private-by-default and evidence-backed design.

## 🤝 Contributing

Issues and technical proposals are welcome. Keep modules narrow, avoid putting
provider or storage logic into React components, never commit API keys, and run
the minimum merge gate before opening a pull request.

## 📄 License

No open-source license has been declared yet. The source is public for
inspection and collaboration, but reuse rights should not be assumed until a
license is added.
