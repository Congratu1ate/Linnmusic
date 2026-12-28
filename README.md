# Linnmusic

> **One Search, All Music.** — 全球化、跨平台、可扩展的聚合音乐桌面客户端。

## 项目状态

当前处于 **M1：桌面 UI 与本地播放器** 阶段（两批均已完成）。M0 已完成 Electron + Vue 3 + TypeScript + Vite 桌面工程、pnpm 工作区、安全 IPC 边界、基础设计系统与测试基线；M1 已实现播放队列/状态机（`packages/player-core`）、本地音乐文件夹扫描与标签索引（`packages/library`，基于 music-metadata），以及基于嵌入式 SQLite（`node:sqlite`，2026-12-28 决策替代 MySQL）的本地曲目索引、收藏、歌单与播放/搜索历史持久化，重启后自动恢复。详见 [M1 进度报告](./docs/M1_PROGRESS_REPORT.md)。

## 核心目录结构

- `apps/desktop/`：Electron Main、Preload 与 Vue 3 Renderer 桌面应用
- `packages/shared/`：全局冻结的数据模型、Zod 校验与 IPC 契约
- `packages/search-engine/`：统一聚合搜索引擎
- `packages/platform-adapters/`：平台适配器契约与各平台模块
- `packages/player-core/`：播放器核心状态机与队列
- `packages/library/`：本地音乐扫描、收藏与歌单服务
- `packages/database/`：嵌入式 SQLite 数据访问与迁移（`node:sqlite`，主进程独占）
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
- [DeepSeek Harness 任务交接](./docs/DEEPSEEK_HARNESS_HANDOFF.md)（历史文档）
- [M1 进度报告](./docs/M1_PROGRESS_REPORT.md)
