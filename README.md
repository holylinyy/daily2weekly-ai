# Daily2Weekly AI (AI 周报助手)

**Daily2Weekly AI** 是一个智能化的周报生成工具，旨在帮助开发者和职场人士将碎片化的每日工作记录（Daily Logs）自动整理成逻辑清晰、重点突出、语言专业的周报（Weekly Report）。

它利用本地运行的 LLM (通过 Ollama) 来理解你的工作内容，进行智能聚合与润色，彻底告别痛苦的周报撰写过程。

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-green.svg)

## ✨ 核心功能

*   **📝 便捷日报记录**：支持快速录入每日工作内容，打标签，标记风险项。
*   **📅 日历视图**：直观的日历视图查看过往工作记录。
*   **🤖 AI 智能生成**：
    *   **智能聚合**：自动识别同一项目的分散记录并合并。
    *   **专业润色**：将口语化表达转化为职场专业术语。
    *   **结构化输出**：自动生成包含"已完成"、"进行中"、"问题与挑战"、"下周计划"的标准周报格式。
*   **⏰ 定时任务**：每周五下午 17:00 自动生成本周周报草稿。
*   **🏷️ 标签管理**：自定义项目或任务类型标签。
*   **🔒 数据安全**：所有数据存储在本地 (LowDB JSON)，AI 模型可完全本地运行 (Ollama)，无需上传敏感数据到公有云。

## 🛠️ 技术栈

*   **前端**：Vue 3, Element Plus, UnoCSS, Vite
*   **后端**：Node.js, Koa, LowDB (本地 JSON 数据库)
*   **AI 服务**：Ollama (默认适配 DeepSeek 模型)
*   **包管理**：pnpm (Monorepo 架构)

## 🚀 快速开始

### 前置要求

*   [Node.js](https://nodejs.org/) >= 18.0.0
*   [pnpm](https://pnpm.io/)
*   [Ollama](https://ollama.com/) (需已安装并下载模型，如 `deepseek-r1:1.5b`)

### 1. 安装依赖

```bash
git clone <repository-url>
cd daily2weekly-ai
pnpm install
```

### 2. 配置环境

在项目根目录或 `apps/server` 下创建 `.env` 文件（参考 `apps/server/env.example`）：

```env
PORT=3005
# Ollama 服务地址
OLLAMA_HOST=http://localhost:11434
# 使用的模型名称
OLLAMA_MODEL=deepseek-r1:1.5b
# 允许跨域的域名
CORS_ORIGIN=*
# 数据库文件路径 (可选，默认在 apps/data/db.json)
# DB_FILE=../../data/db.json
```

### 3. 启动开发环境

同时启动前端和后端服务：

```bash
pnpm dev
```

*   Web 界面: `http://localhost:5173`
*   API 服务: `http://localhost:3005`

---

## 📦 部署指南

本项目提供了完整的构建脚本，可以将前端和后端打包成一个独立的 `dist` 目录，方便部署。

### 1. 构建项目

在项目根目录运行：

```bash
pnpm build
```

构建完成后，会生成 `dist` 目录，包含：
*   `server/index.js`: 打包后的服务端单文件。
*   `public/`: 前端静态资源。
*   `ecosystem.config.cjs`: PM2 配置文件。
*   `package.json`: 生产环境依赖描述。

### 2. 部署到服务器

1.  将 `dist` 目录上传到服务器。
2.  在 `dist` 同级目录下（或根据 `.env` 配置）确保有 `data` 目录用于存放数据和日志。
    *   推荐目录结构：
        ```text
        /app/
          ├── dist/           # 上传的构建产物
          └── data/           # 数据存储 (自动生成)
              ├── db.json     # 数据库
              └── log/        # 日志文件
        ```
3.  在 `dist` 目录下配置 `.env` 文件（可重命名 `.env.template`）。

### 3. 启动服务

**方式一：直接启动**

```bash
cd dist
npm start
```

**方式二：使用 PM2 (推荐)**

```bash
cd dist
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 save
```

## 📖 使用说明

### 日志文件
服务运行日志默认保存在 `data/log` 目录下，按日期轮转：
*   `combined-YYYY-MM-DD.log`: 所有日志
*   `error-YYYY-MM-DD.log`: 错误日志

### 定时任务
系统内置定时任务服务 (`apps/server/src/services/scheduler.ts`)：
*   **默认时间**：每周五下午 17:00
*   **行为**：自动读取本周（周一至周日）的日报，调用 AI 生成周报。
*   **逻辑**：如果本周已生成过且状态为 `completed`，则跳过；否则生成或覆盖。

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 License

MIT
