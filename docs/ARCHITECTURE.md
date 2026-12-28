# Linnmusic 系统架构说明（ARCHITECTURE）

> **版本：** V1.0（M0 冻结基线）
> **负责人：** Google Antigravity（技术负责人、桌面端负责人）
> **适用阶段：** M0 — M5

## 1. 架构目标与原则

1. **严格进程隔离与最小权限**：Electron Renderer 保持沙箱化（`contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`），严禁直接访问 Node.js、文件系统、本地 SQLite 数据库、第三方平台密钥或未授权网络接口。
2. **契约先行，模块解耦**：公共类型、错误处理与 IPC 协议集中在 `@linnmusic/shared`，由 Antigravity 与 DeepSeek Harness 共同维护；业务核心包拆分为独立工作区包，避免耦合。
3. **混合播放与合规优先**：搜索能力、元数据与播放授权分离管理；不伪造平台数据，不绕过 DRM 或平台会员/地区限制。
4. **Windows 优先，跨平台预留**：首发验证 Windows 10/11，窗口外观、应用路径、外部链接、凭据存储及构建配置均通过平台判断抽象封装，便于后续扩展 macOS 与 Linux。

## 2. 分层结构

```text
apps/desktop/src/renderer (Vue 3 + Pinia + Vue Router + Tailwind CSS)
        │  仅通过 window.linnmusic 窄接口调用
        ▼
apps/desktop/src/preload (contextBridge 白名单桥接)
        │  ipcRenderer.invoke(ALLOWED_IPC_CHANNELS)
        ▼
apps/desktop/src/main (BrowserWindow / 安全守卫 / OS safeStorage / IPC 路由)
        │  调用本地服务与 Core Packages
        ▼
packages/
├── shared                     # 冻结的数据契约、Zod 校验、IPC 通道与错误定义
├── search-engine              # 统一搜索引擎（M2，DeepSeek Harness）
├── platform-adapters/         # 平台适配器契约及各平台独立包（M2/M3，DeepSeek Harness）
├── player-core                # 播放状态机、队列与播放适配器（M1/M3，DeepSeek Harness）
├── library                    # 本地音乐扫描、收藏、歌单与历史（M1/M4，DeepSeek Harness）
└── database                   # 嵌入式 SQLite 存储与迁移（M1，node:sqlite）
```

## 3. 安全边界

- **Renderer 边界**：ESLint `no-restricted-imports` 禁止 Renderer 导入 `electron`、`node:*`、`fs`、`@linnmusic/database` 等模块。
- **Preload 边界**：Vite 将 `apps/desktop/src/preload/index.ts` 打包为独立 CJS 入口，仅依赖 `electron` 与静态通道常量，完整兼容 `sandbox: true`。
- **Main IPC 守卫**：`apps/desktop/src/main/security/ipc-guard.ts` 校验 `event.senderFrame.url` 来源与白名单通道，并使用 Zod 对每次请求载荷执行运行时校验。
- **外部 URL 守卫**：`apps/desktop/src/main/security/url-guard.ts` 仅允许 `https:` 且无内嵌凭据的外部链接交由 `shell.openExternal`。
- **凭据隔离**：`apps/desktop/src/main/security/credential-vault.ts` 封装 Electron `safeStorage`（Windows DPAPI / macOS Keychain / Linux Secret Service），仅限 Main 进程内部使用，永不暴露给 Renderer 或普通配置文件。

## 4. 目录所有权摘要

| 目录                            | 默认负责人       | 修改协作规则                |
| :------------------------------ | :--------------- | :-------------------------- |
| `apps/desktop/src/renderer/**`  | Antigravity      | DeepSeek Harness 提 PR/建议 |
| `apps/desktop/src/main/**`      | Antigravity      | 服务契约变更需双方评审      |
| `apps/desktop/src/preload/**`   | Antigravity      | 安全敏感，必须审核          |
| `packages/shared/**`            | 共同维护         | 修改前必须先评审            |
| `packages/search-engine/**`     | DeepSeek Harness | Antigravity 审查            |
| `packages/platform-adapters/**` | DeepSeek Harness | Antigravity 审查            |
| `packages/player-core/**`       | DeepSeek Harness | 双方联合评审                |
| `packages/library/**`           | DeepSeek Harness | Antigravity 审查            |
| `packages/database/**`          | DeepSeek Harness | 数据迁移需审批              |
| `docs/**`                       | Antigravity 维护 | 双方协同更新                |

## 5. 跨平台预留策略

- **Windows 10/11**：使用 `app.setAppUserModelId('com.linnmusic.desktop')`、`titleBarStyle: 'hidden'` + `titleBarOverlay` 动态跟随明暗主题；打包目标为 NSIS 与 Portable。
- **macOS（预留）**：窗口配置保留 `titleBarStyle: 'hiddenInset'` 分支，`TopBar.vue` 已预留左侧交通灯安全内边距；构建占位 `dmg`/`zip`。
- **Linux（预留）**：保留标准系统窗口边框与 `AppImage`/`deb` 构建配置占位。
