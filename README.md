# Linnmusic

> **One Search, All Music.** — 全球化、跨平台、可扩展的聚合音乐桌面客户端。

## 项目状态

当前处于 **M0：项目初始化与技术验证** 阶段。已完成 Electron + Vue 3 + TypeScript + Vite 桌面工程、pnpm 工作区、安全 IPC 边界、基础设计系统、Vitest + Playwright 测试基线及 DeepSeek Harness 模块契约准备。

## 核心目录结构

- `apps/desktop/`：Electron Main、Preload 与 Vue 3 Renderer 桌面应用（Antigravity 负责）
- `packages/shared/`：全局冻结的数据模型、Zod 校验与 IPC 契约（共同维护）
- `packages/search-engine/`：统一聚合搜索引擎（DeepSeek Harness 负责）
- `packages/platform-adapters/`：平台适配器契约与各平台模块（DeepSeek Harness 负责）
- `packages/player-core/`：播放器核心状态机与队列（DeepSeek Harness 负责）
- `packages/library/`：本地音乐扫描、收藏与歌单服务（DeepSeek Harness 负责）
- `packages/database/`：MySQL 数据访问与迁移（DeepSeek Harness 负责）
- `docs/`：架构、需求、API、IPC、设计规范、Windows 开发环境与任务交接文档
- `tests/`：Vitest 单元测试与 Playwright Electron E2E 测试

## 快速开始（Windows 10/11）

详细步骤请阅读 [docs/WINDOWS_DEV_SETUP.md](./docs/WINDOWS_DEV_SETUP.md)。

```powershell
pnpm install
pnpm typecheck
pnpm lint
pnpm test:unit
pnpm build
pnpm test:e2e
pnpm dev
```

## 文档索引

- [项目架构说明](./docs/ARCHITECTURE.md)
- [需求基线](./docs/REQUIREMENTS.md)
- [API 接口契约](./docs/API_SPEC.md)
- [安全 IPC 规范](./docs/IPC_SPEC.md)
- [UI 设计系统规范](./docs/DESIGN_SYSTEM.md)
- [Windows 开发环境配置](./docs/WINDOWS_DEV_SETUP.md)
- [平台能力矩阵](./docs/PLATFORM_CAPABILITY_MATRIX.md)
- [DeepSeek Harness 任务交接](./docs/DEEPSEEK_HARNESS_HANDOFF.md)
