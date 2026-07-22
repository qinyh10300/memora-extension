# Memora Extension

Memora 是一个基于 AI 的网页知识捕获插件。它把当前网页转换为可复用的知识卡片，而不仅仅是保存一个 URL。

当前 MVP 支持 Chrome 与 Microsoft Edge，使用 Manifest V3、TypeScript、React 和 Vite 构建。

## MVP 能力

- 提取网页标题、URL、作者和主要正文
- 过滤导航、页脚、侧栏、广告和页面脚本等噪声
- 通过 OpenAI Compatible API 生成摘要、关键洞察、关键词与可选笔记
- 未配置 API Key 时使用不联网的 Mock Provider
- 将知识卡片复制为 Markdown
- 使用 `chrome.storage.local` 保存最近 100 条知识历史
- 在 Popup 内配置 Base URL、模型和 API Key

## 架构

```text
Popup (React)
  ├─ tabs.sendMessage ──> Content Script ──> Page extractor
  ├─ runtime.sendMessage > Service Worker ──> AI Provider
  └─ Storage repository ────────────────────> chrome.storage.local

Service Worker
  ├─ AI Client ──> Mock Provider
  └─ AI Client ──> OpenAI Compatible API
```

模块职责：

- `popup`：只处理展示、交互状态和扩展上下文调用
- `content`：只读取和清洗当前页面，不调用 AI、不持久化数据
- `background`：编排异步 AI 请求，避免 Provider 逻辑进入 UI
- `api`：提供可替换的 `AiProvider` 接口、响应解析和错误处理
- `storage`：封装存储键、数据校验、知识历史和 AI 设置
- `types`：共享领域模型与跨上下文消息协议

这种边界可以在后续分别接入向量索引、RAG、知识图谱、云同步或 Agent Tool，而不需要重写现有 UI 与提取层。

## 本地开发

环境要求：

- Node.js 20.19+ 或 22.12+
- npm 10+
- Chrome 或 Microsoft Edge 的较新版本

安装并构建：

```bash
npm install
npm run build
```

其他命令：

```bash
npm run typecheck  # TypeScript 严格类型检查
npm run dev        # 启动 Vite 开发服务器（适合调试 Popup 页面）
npm run preview    # 预览生产构建
```

扩展开发中建议运行 `npm run build` 后加载 `dist/`。修改代码后重新构建，并在扩展管理页点击“重新加载”。

## 安装到 Chrome

1. 打开 `chrome://extensions/`。
2. 开启右上角“开发者模式”。
3. 点击“加载已解压的扩展程序”。
4. 选择本项目生成的 `dist/` 目录。
5. 打开任意 HTTP/HTTPS 文章页，点击工具栏中的 Memora。

如果扩展刚刚重新加载，而目标网页已提前打开，Memora 会尝试按需补注入 Content Script；浏览器限制注入时，刷新目标网页即可。

## 安装到 Microsoft Edge

1. 打开 `edge://extensions/`。
2. 开启“开发人员模式”。
3. 点击“加载解压缩的扩展”。
4. 选择 `dist/` 目录。

## 配置 AI Provider

默认使用 Mock Provider，不需要 API Key，也不会发送网络请求。Mock 结果用于验证完整产品流程，不等同于真实模型分析。

点击 Popup 右上角设置按钮，选择 `OpenAI Compatible` 后填写：

- Base URL：例如 `https://api.openai.com/v1`
- Model：例如 `gpt-4o-mini`，也可以使用兼容服务提供的模型名
- API Key：Provider 对应的密钥

客户端会请求：

```text
POST {baseUrl}/chat/completions
```

如果 Base URL 已以 `/chat/completions` 结尾，则不会重复拼接。Provider 应支持 Chat Completions 风格的 `messages`、`model` 与 JSON 响应格式。

> MVP 将 API Key 保存到当前浏览器配置的 `chrome.storage.local`。它不会进入源码或 Git，但并非服务端密钥保险库。正式商业版本建议通过自有后端代理、短期令牌或用户自带密钥方案调用模型。

## 数据结构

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

`notes` 与 `author` 是向后兼容的可选扩展字段。核心字段保持稳定，便于未来迁移到 IndexedDB、云端数据库或向量存储。

## 项目结构

```text
memora-extension/
├── public/
│   └── icons/
├── src/
│   ├── api/
│   │   └── aiClient.ts
│   ├── background/
│   │   └── serviceWorker.ts
│   ├── components/
│   ├── content/
│   │   └── extractor.ts
│   ├── popup/
│   │   ├── Popup.tsx
│   │   ├── extensionClient.ts
│   │   ├── popup.css
│   │   ├── useMemora.ts
│   │   └── useStorage.ts
│   ├── storage/
│   │   └── storage.ts
│   └── types/
├── manifest.json
├── package.json
├── popup.html
├── tsconfig.json
└── vite.config.ts
```

## 权限说明

- `storage`：保存知识历史和 AI 设置
- `activeTab`：在用户主动打开插件时访问当前页面
- `scripting`：扩展更新后为已打开页面补注入提取脚本
- HTTP/HTTPS host permissions：运行网页提取脚本，并连接用户配置的 OpenAI Compatible API

Memora 不支持从 `chrome://`、`edge://`、Chrome Web Store 等浏览器保护页面提取内容。

## 当前限制

- 正文提取采用轻量启发式方案，不覆盖所有复杂页面布局
- 最多提取 50,000 个字符，发送给 AI 的内容最多 30,000 个字符
- 仅保留最近 100 条本地知识记录
- 暂不支持历史搜索、编辑、删除、导出与云同步
- 扫描版 PDF、登录墙和封闭 Shadow DOM 可能无法获取有效正文

## 下一阶段建议

1. 把知识仓库接口迁移到 IndexedDB，并加入全文搜索。
2. 增加 Embedding 与向量索引，提供跨网页 RAG 问答。
3. 为知识实体和引用关系建立 Knowledge Graph。
4. 将知识库暴露为 Agent Tool，让 Agent 主动检索和复用。
5. 增加账户、加密云同步、冲突合并与多设备能力。

