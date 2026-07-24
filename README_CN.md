<div align="center">

## [🇬🇧 English](./README.md) · [🇨🇳 中文](./README_CN.md)

<img src="public/icons/icon-128.png" width="96" alt="Memora Extension 图标">

# ✨ Memora Extension

### 在标签页消失之前，先记住真正重要的内容。

把正在阅读的网页一键变成干净、可复用的知识卡片——保留来源，并生成摘要、关键洞察、
关键词、笔记和可直接复制的 Markdown。

![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4)
![React](https://img.shields.io/badge/React-19-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6)
![Vite](https://img.shields.io/badge/Vite-7-646CFF)

<p>
  <a href="#-快速开始"><strong>🚀 快速开始</strong></a>
  ·
  <a href="#-技术架构">🏗️ 技术架构</a>
  ·
  <a href="#-隐私与安全">🔐 隐私</a>
  ·
  <a href="https://github.com/qinyh10300/Memora">🧠 Memora</a>
</p>

</div>

> 🧪 **MVP 状态：** v0.1 已可通过“加载已解压扩展”在新版 Chrome 和
> Microsoft Edge 中运行，支持网页提取、Mock 或 OpenAI-compatible 分析、
> Markdown 复制和最近 100 条本地知识记录。当前尚未发布到浏览器应用商店。

## ✨ 产品亮点

- 🪄 **一键捕获** — 将当前文章或网页转换为结构化知识，而不是再保存一个没有上下文的书签。
- 🧹 **干净正文** — 过滤导航、页脚、侧栏、脚本、广告和 Cookie Banner 等常见噪声。
- 🤖 **灵活 AI Provider** — 支持 OpenAI-compatible 服务，也能用内置 Mock Provider
  在完全本地的情况下跑通完整流程。
- 📚 **本地知识库** — 最近 100 张知识卡片保存在 `chrome.storage.local`。
- 📝 **Markdown 就绪** — 一键复制来源、摘要、洞察、关键词与笔记。
- 🔒 **由用户触发** — 只有用户主动打开插件并点击捕获时，才访问当前页面。

## 💫 为什么需要 Memora Extension？

书签记住“内容在哪里”，Memora Extension 帮你记住**它为什么重要**。

不再让好文章沉入“以后再看”的标签页，而是把它转成一个可以检查、复制和继续复用的知识对象：

```text
网页
  → 干净可读正文
  → 摘要 + 关键洞察 + 关键词
  → 本地知识卡片
  → Markdown、笔记或未来的知识系统
```

项目刻意保持小而模块化：提取层不调用 AI，Popup 不实现 Provider，
存储位于独立 repository 边界之后。每个部分都可以独立演进，而不会把扩展变成一段难以测试的巨型脚本。

## 🪄 使用体验

1. 打开一个 HTTP/HTTPS 文章或内容页。
2. 点击 Memora 图标。
3. 检查识别出的标题、来源 URL、作者和可读正文。
4. 点击 **Capture Knowledge**。
5. 阅读生成的摘要、洞察、关键词与可选笔记。
6. 保存到本地知识库，或复制为 Markdown。

Popup 内可以在捕获、历史和 AI 设置之间切换，无需离开当前页面。

## 🧠 网页提取原理

Content Script 先克隆当前文档，再进行清理：

- 移除常见导航、页脚、广告、分享按钮、Cookie、隐藏元素；
- 评估 `article`、`main`、`.post-content` 等常见正文容器；
- 根据可读长度、段落/标题密度与链接密度对候选内容评分；
- 将标题、列表、引用、段落和代码块转换为可读文本；
- 去除重复块并规范化空白；
- 从 metadata、JSON-LD 或可见署名中识别作者；
- 将最终网页内容限制为 50,000 个字符。

这是轻量启发式提取器，并不宣称可以完美适配每一种网站布局。

## 🏗️ 技术架构

```mermaid
flowchart LR
    USER["👤 用户"] --> POPUP["React Popup"]
    POPUP --> CLIENT["Extension Client"]

    CLIENT -->|tabs.sendMessage| CONTENT["Content Script"]
    CONTENT --> EXTRACTOR["网页提取器<br/>清理 + 评分 + 规范化"]

    CLIENT -->|runtime.sendMessage| WORKER["MV3 Service Worker"]
    WORKER --> PROVIDER["AI Provider Factory"]
    PROVIDER --> MOCK["本地 Mock Provider"]
    PROVIDER --> OPENAI["OpenAI-compatible API"]

    POPUP --> STORAGE["Storage Repository"]
    STORAGE --> LOCAL[("chrome.storage.local")]

    EXTRACTOR --> CLIENT
    WORKER --> CLIENT
```

### 模块边界

| 层 | 职责 | 明确不负责 |
| --- | --- | --- |
| `popup` | 展示、用户交互、扩展上下文编排 | 不实现 Provider |
| `content` | 读取并清理当前页面 | 不调用 AI、不持久化 |
| `background` | 在 Service Worker 中编排异步 AI 请求 | 不管理 UI 状态 |
| `api` | Provider 接口、提示词、解析、超时和错误统一 | 不访问网页 DOM |
| `storage` | 设置、结构校验和知识历史 | 不提取网页、不调用 AI |
| `types` | 领域模型与跨上下文消息协议 | 不产生运行时副作用 |

## 🔄 端到端数据流

```mermaid
sequenceDiagram
    participant U as 用户
    participant P as Popup
    participant C as Content Script
    participant B as Service Worker
    participant A as AI Provider
    participant S as 本地存储

    U->>P: 打开扩展
    P->>C: 请求提取当前网页
    C-->>P: 标题、URL、作者、正文
    U->>P: Capture Knowledge
    P->>B: 生成结构化知识
    B->>A: Mock 或 OpenAI-compatible 请求
    A-->>B: 摘要、洞察、关键词、笔记
    B-->>P: 经过校验的知识结果
    U->>P: 保存或复制
    P->>S: 写入本地知识卡片
```

## 🤖 AI Provider 设计

`AiProvider` 只暴露一个小而稳定的契约：

```ts
interface AiProvider {
  generateKnowledge(input: PageContent): Promise<KnowledgeResult>;
}
```

项目内置两个实现：

- **Mock Provider** — 无需 API Key 或网络请求，根据网页句子和关键词频率生成确定性预览。
- **OpenAI Compatible Provider** — 调用兼容 Chat Completions 的端点，
  请求并校验 JSON；当服务不支持 JSON mode 时自动降级，并设置 45 秒超时。

提示词要求 Provider 保留原文语言、保持简洁，并且不得虚构事实。

## 🔐 隐私与安全

| 数据 | 去向 |
| --- | --- |
| 当前网页内容 | 除非用户主动发起 AI 分析，否则只在扩展内部 |
| Mock Provider 输入 | 完全本地处理，不发起网络请求 |
| OpenAI-compatible 输入 | 用户点击捕获后发送到其自行配置的 Provider |
| 知识历史 | 保存在 `chrome.storage.local` |
| AI 设置与 API Key | 保存在当前浏览器 Profile 的 `chrome.storage.local` |
| 源码与 Git 历史 | 不允许出现真实 API Key |

MVP 将用户提供的 API Key 保存在扩展本地存储中。它比提交到代码仓库安全，
但**不是**服务端密钥保险库。正式分发应采用可信后端代理、短期令牌，
或经过明确设计的 BYOK（用户自带密钥）方案。

权限保持最小且用途明确：

- `activeTab` — 用户主动操作后访问当前标签页；
- `scripting` — 为已打开的支持页面补注入提取脚本；
- `storage` — 保存设置和最近知识卡片；
- HTTP/HTTPS host permissions — 提取网页并连接用户配置的 Provider。

`chrome://`、`edge://` 和浏览器扩展商店等受保护页面无法捕获。

## 📦 项目结构

```text
memora-extension/
├── public/icons/             # 扩展图标
├── src/
│   ├── api/                  # AI Provider 接口与实现
│   ├── background/           # Manifest V3 Service Worker
│   ├── components/           # Popup UI 组件
│   ├── content/              # DOM 提取与清理
│   ├── popup/                # React 入口、编排与视图状态
│   ├── storage/              # 本地设置与知识 Repository
│   └── types/                # 领域类型与消息契约
├── manifest.json             # Chrome/Edge Manifest V3 定义
├── popup.html                # Popup 入口
├── vite.config.ts            # 扩展多入口构建
├── tsconfig*.json            # 严格 TypeScript 配置
└── package.json              # 可复现开发命令
```

## 🚀 快速开始

### 环境要求

- Node.js 20.19+ 或 22.12+
- npm 10+
- 新版 Chrome 或 Microsoft Edge

### 安装与构建

```bash
npm ci
npm run typecheck
npm run build
```

生产扩展会生成在 `dist/`。

### 加载到 Chrome

1. 打开 `chrome://extensions/`。
2. 开启**开发者模式**。
3. 点击**加载已解压的扩展程序**。
4. 选择本仓库的 `dist/` 目录。
5. 打开一个 HTTP/HTTPS 内容页，点击工具栏中的 Memora 图标。

重新构建后，在扩展卡片上点击**重新加载**。如果目标网页在扩展重载前就已打开，
且浏览器限制按需注入，请刷新该页面。

### 加载到 Microsoft Edge

1. 打开 `edge://extensions/`。
2. 开启**开发人员模式**。
3. 点击**加载解压缩的扩展**。
4. 选择 `dist/`。

## ⚙️ 配置 AI Provider

默认 Mock Provider 不需要密钥，也不会产生网络请求。

如需使用外部模型，请打开 Popup 设置，选择 **OpenAI Compatible** 并填写：

- **Base URL** — 例如 `https://api.openai.com/v1`；
- **Model** — 例如 `gpt-4o-mini`，或其他兼容模型；
- **API Key** — 由对应 Provider 提供的密钥。

扩展会发送：

```text
POST {baseUrl}/chat/completions
```

如果 Base URL 已以 `/chat/completions` 结尾，则不会重复拼接。

## ✅ 开发工作流

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 严格按 `package-lock.json` 安装依赖 |
| `npm run dev` | 以 Vite 页面运行 Popup，快速调试 UI |
| `npm run typecheck` | 运行严格 TypeScript 项目检查 |
| `npm run build` | 类型检查并创建生产扩展 |
| `npm run preview` | 预览生产 Popup 构建 |

项目目前尚未建立自动化测试与 CI。在补齐之前，`npm run typecheck` 和
`npm run build` 是最低合并门禁，随后需要在 Chrome 与 Edge 手工验证捕获、设置、
历史和 Markdown 复制。

## 📚 知识数据模型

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

数据结构保持小而可迁移，使存储 Repository 未来可以切换为 IndexedDB、加密同步、
向量数据库或 Agent Tool，而无需重写提取层和 UI。

## ⚠️ 当前限制

- 正文提取基于启发式规则，无法覆盖所有复杂网站。
- 提取文本最多 50,000 字符，发送给 AI 的内容最多 30,000 字符。
- 本地知识库只保留最近 100 张卡片。
- 暂不支持历史搜索、编辑、删除、导出与云同步。
- 扫描 PDF、付费墙、登录墙和封闭 Shadow DOM 可能无法提取有效内容。
- 浏览器商店打包与自动化跨浏览器测试尚未完成。

## 🗺️ 路线图

- [x] 面向 Chrome 和 Edge 的 Manifest V3 捕获流程
- [x] 可读正文提取和作者识别
- [x] Mock 与 OpenAI-compatible Provider
- [x] 本地知识库与 Markdown 复制
- [ ] IndexedDB Repository 与历史全文搜索
- [ ] Embedding 与跨网页 RAG
- [ ] 面向实体和引用关系的知识图谱
- [ ] 加密账户同步与冲突合并
- [ ] 供 Agent 主动检索和复用的 Tool 接口
- [ ] 自动化测试、CI 与浏览器商店打包

## 🔗 相关项目

[Memora](https://github.com/qinyh10300/Memora)
是面向个人与团队想法的服务端权限感知记忆系统。当前扩展是独立捕获实验；
未来集成时应继续遵守 Memora 默认私有与回答带证据的设计。

## 🤝 参与贡献

欢迎提交 Issue 和技术建议。请保持模块边界清晰，不要把 Provider 或存储逻辑塞进
React 组件，不要提交 API Key，并在发起 PR 前运行最低合并门禁。

## 📄 许可证

项目目前尚未声明开源许可证。源码公开用于查看与协作，但在正式添加许可证前，
不应默认拥有复制、修改或分发权限。
