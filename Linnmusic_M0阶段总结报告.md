# Linnmusic M0 阶段总结报告

> **项目名称：** Linnmusic — 全球跨平台聚合音乐播放器桌面客户端  
> **当前阶段：** M0（项目初始化与技术验证）  
> **阶段状态：** 已完成全部 M0 工程搭建与基线验证；**暂未启动下一阶段（等待项目负责人确认）**  
> **报告日期：** 2026-12-28  
> **技术负责人 / 桌面端负责人：** Google Antigravity  
> **专项工程协作方：** DeepSeek Harness  
> **文档编码：** UTF-8

---

## 一、阶段目标与已完成任务清单

围绕启动指令规定的 12 项 M0 任务，已完成全部结构搭建、规范制定、运行验证与根目录基线同步：

| 序号 | M0 任务项                                      | 完成状态 | 关键交付物 / 说明                                                                           |
| :--- | :--------------------------------------------- | :------- | :------------------------------------------------------------------------------------------ |
| 1    | 创建完整的项目目录结构                         | 已完成   | `apps/desktop`、`packages/*`、`docs/`、`tests/`、`scripts/`、`.github/`                     |
| 2    | 初始化 Electron + Vue 3 + TypeScript + Vite    | 已完成   | Electron `45.8.2` + Vue `3.5.48` + TypeScript `5.9.3` + Vite `8.4.5`                        |
| 3    | 配置 pnpm 工作区                               | 已完成   | `pnpm-workspace.yaml`（`pnpm@12.30.1`）、`pnpm-lock.yaml`、`allowBuilds` 白名单             |
| 4    | 建立 Electron Main、Preload、Renderer 三层结构 | 已完成   | `apps/desktop/src/main/`、`preload/`、`renderer/` 严格隔离边界                              |
| 5    | 配置安全 IPC                                   | 已完成   | 10 个白名单通道、发送方同源校验、Zod 入参校验、`safeStorage` 主进程凭据封装                 |
| 6    | 配置 ESLint、Prettier、TypeScript              | 已完成   | ESLint v10 扁平配置（含跨层导入限制）、Prettier、`tsc -b` 与 `vue-tsc`                      |
| 7    | 配置 Vitest 和 Playwright                      | 已完成   | `vitest.config.ts`（单元/组件测试）与 `playwright.config.ts`（Electron E2E）                |
| 8    | 建立基础 UI 设计系统                           | 已完成   | `tokens.css`（Obsidian Dark / Light Mist）、`AppShell` 四区域布局及 7 个 M0 页面壳层        |
| 9    | 创建架构、API、IPC 与设计规范文档              | 已完成   | `docs/ARCHITECTURE.md`、`REQUIREMENTS.md`、`API_SPEC.md`、`IPC_SPEC.md`、`DESIGN_SYSTEM.md` |
| 10   | 为 DeepSeek Harness 准备独立模块与接口契约     | 已完成   | `@linnmusic/shared` 冻结契约、7 个独立子包骨架、`docs/DEEPSEEK_HARNESS_HANDOFF.md`          |
| 11   | 编写 Windows 开发环境配置说明                  | 已完成   | `docs/WINDOWS_DEV_SETUP.md`                                                                 |
| 12   | 确保项目能够在 Windows 10/11 正常启动          | 已完成   | 已完成构建并通过 Playwright Electron 实机启动与交互验证                                     |
| 补充 | 根目录文件同步（数据库改用 MySQL）             | 已完成   | 同步修订 `Linnmusic_项目立项书.md` 与 `Linnmusic_正式开发任务分工与实施方案.md`             |

---

## 二、项目目录树与模块所有权

### 2.1 当前项目目录树（不含构建产物与依赖目录）

```text
Linnmusic/
├── .github/
│   ├── workflows/ci.yml
│   └── PULL_REQUEST_TEMPLATE.md
├── .vscode/
│   ├── extensions.json
│   └── settings.json
├── apps/
│   └── desktop/
│       ├── scripts/
│       │   ├── build.mjs
│       │   └── dev.mjs
│       ├── src/
│       │   ├── main/
│       │   │   ├── ipc/
│       │   │   │   ├── index.ts
│       │   │   │   ├── library.ipc.ts
│       │   │   │   ├── platform.ipc.ts
│       │   │   │   ├── player.ipc.ts
│       │   │   │   ├── search.ipc.ts
│       │   │   │   ├── settings.ipc.ts
│       │   │   │   └── system.ipc.ts
│       │   │   ├── security/
│       │   │   │   ├── credential-vault.ts
│       │   │   │   ├── ipc-guard.ts
│       │   │   │   └── url-guard.ts
│       │   │   ├── services/
│       │   │   │   └── settings.service.ts
│       │   │   ├── index.ts
│       │   │   └── window.ts
│       │   ├── preload/
│       │   │   └── index.ts
│       │   └── renderer/
│       │       ├── src/
│       │       │   ├── components/
│       │       │   │   ├── layout/ (AppShell.vue, TopBar.vue, SidebarNav.vue, NowPlayingPanel.vue, PlayerBar.vue)
│       │       │   │   └── ui/ (GlassPanel.vue, IconButton.vue, StatusBadge.vue)
│       │       │   ├── pages/ (DiscoverPage.vue, SearchPage.vue, LibraryPage.vue, PlaylistsPage.vue, LocalMusicPage.vue, PlayerPage.vue, SettingsPage.vue)
│       │       │   ├── router/index.ts
│       │       │   ├── services/bridge.ts
│       │       │   ├── stores/ (app.store.ts, player.store.ts)
│       │       │   ├── styles/ (tokens.css, main.css)
│       │       │   ├── App.vue
│       │       │   ├── env.d.ts
│       │       │   └── main.ts
│       │       └── index.html
│       ├── electron-builder.yml
│       ├── package.json
│       ├── tsconfig.json
│       ├── tsconfig.main.json
│       ├── tsconfig.preload.json
│       ├── tsconfig.renderer.json
│       ├── vite.config.ts
│       ├── vite.main.config.ts
│       └── vite.preload.config.ts
├── docs/
│   ├── TEST_REPORTS/.gitkeep
│   ├── API_SPEC.md
│   ├── ARCHITECTURE.md
│   ├── DEEPSEEK_HARNESS_HANDOFF.md
│   ├── DESIGN_SYSTEM.md
│   ├── IPC_SPEC.md
│   ├── PLATFORM_CAPABILITY_MATRIX.md
│   ├── REQUIREMENTS.md
│   └── WINDOWS_DEV_SETUP.md
├── packages/
│   ├── database/ (package.json, tsconfig.json, README.md, src/index.ts)
│   ├── library/ (package.json, tsconfig.json, README.md, src/index.ts)
│   ├── platform-adapters/
│   │   ├── adapter-contract/ (package.json, tsconfig.json, README.md, src/index.ts)
│   │   ├── apple-music/ (package.json, tsconfig.json, src/index.ts)
│   │   ├── kugou/ (package.json, tsconfig.json, src/index.ts)
│   │   ├── netease/ (package.json, tsconfig.json, src/index.ts)
│   │   ├── qq-music/ (package.json, tsconfig.json, src/index.ts)
│   │   └── spotify/ (package.json, tsconfig.json, src/index.ts)
│   ├── player-core/ (package.json, tsconfig.json, README.md, src/index.ts)
│   ├── search-engine/ (package.json, tsconfig.json, README.md, src/index.ts)
│   └── shared/
│       ├── src/
│       │   ├── constants/platforms.ts
│       │   ├── contracts/ (ipc-channels.ts, ipc.ts, library.ts, platform.ts, player.ts, settings.ts, track.ts)
│       │   ├── errors/app-error.ts
│       │   └── index.ts
│       ├── package.json
│       └── tsconfig.json
├── scripts/verify-m0.mjs
├── tests/
│   ├── e2e/desktop-launch.spec.ts
│   └── unit/ (renderer-smoke.test.ts, security-guards.test.ts, shared-contracts.test.ts)
├── .editorconfig
├── .gitignore
├── .npmrc
├── .prettierignore
├── .prettierrc.json
├── eslint.config.mjs
├── Linnmusic_M0阶段总结报告.md
├── Linnmusic_项目立项书.md
├── Linnmusic_正式开发任务分工与实施方案.md
├── package.json
├── playwright.config.ts
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── README.md
├── tsconfig.base.json
├── tsconfig.json
└── vitest.config.ts
```

### 2.2 模块所有权边界

- **Google Antigravity**：`apps/desktop/src/main/**`、`apps/desktop/src/preload/**`、`apps/desktop/src/renderer/**`、`docs/**`（统筹）。
- **DeepSeek Harness**：`packages/search-engine/**`、`packages/platform-adapters/**`、`packages/player-core/**`、`packages/library/**`、`packages/database/**`、`tests/unit/**`（业务单元与集成测试）。
- **共同维护（变更前须先评审）**：`packages/shared/**`。

---

## 三、技术架构、安全基线与决策变更

### 3.1 Electron 安全与进程隔离

- **BrowserWindow 安全配置**（`apps/desktop/src/main/window.ts`）：强制开启 `contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`、`webSecurity: true`、`allowRunningInsecureContent: false`、`webviewTag: false`。
- **导航与弹窗限制**：`setWindowOpenHandler` 一律拒绝弹窗；`will-navigate` 仅允许本地构建 `file:` 源或开发态 `VITE_DEV_SERVER_URL` 同源页面；默认拒绝权限请求并配置生产严格 CSP。
- **Preload 极简化桥接**（`apps/desktop/src/preload/index.ts`）：Vite 独立打包为 `1.21 kB` CJS 产物，仅依赖 `electron` 与 `@linnmusic/shared/ipc-channels`，通过 `contextBridge` 暴露 `window.linnmusic` 窄接口，不暴露通用 `ipcRenderer`。
- **IPC 守卫与静态边界**：`ipc-guard.ts` 校验证书化白名单通道、发送方 `senderFrame.url` 同源性及 Zod 请求载荷；ESLint `no-restricted-imports` 在编译前禁止 Renderer 导入 `electron`、`node:*`、`fs` 或内部核心包。
- **凭据隔离**：`credential-vault.ts` 封装 Electron `safeStorage.isAsyncEncryptionAvailable()` 与加解密能力，仅限 Main 进程内部使用，严禁进入 Renderer 或明文配置文件。
- **外部 URL 校验**：`url-guard.ts` 仅允许无内嵌账号密码的 `https:` 链接交由 `shell.openExternal`。

### 3.2 冻结契约与合规约束

- `@linnmusic/shared` 已冻结 `UnifiedTrack`、`PlaybackAvailability`、`PlatformCapabilities`、`PlatformAdapter`、`PlayerService`、`PlayerState`、`PlayResult`、`AppSettings`、`LibraryOverview` 与 `IPC_CHANNELS`（`system:*`、`settings:*`、`platform:*`、`search:*`、`player:*`、`library:*` 共 10 个通道）。
- **零模拟数据原则**：M0 阶段 5 个平台适配器占位类能力全部声明为 `false`（`unverified`），`search:query` 与 `player:playTrack` 明确返回 `NOT_IMPLEMENTED`，不使用模拟数据冒充真实平台接入。

### 3.3 数据库方案决策变更（SQLite → MySQL）

- 经项目负责人（用户）确认，后续 M1 阶段数据存储引擎由 **SQLite** 统一调整为 **MySQL**。
- 已同步修订根目录 `Linnmusic_项目立项书.md`、`Linnmusic_正式开发任务分工与实施方案.md`，以及 `docs/ARCHITECTURE.md`、`docs/REQUIREMENTS.md`、`docs/DEEPSEEK_HARNESS_HANDOFF.md`、`packages/database/src/index.ts`、`packages/database/README.md`、`README.md` 与桌面端占位界面文案。

### 3.4 跨平台预留

- **Windows 10/11 优先**：设置 `AppUserModelId`、自适应主题 `titleBarOverlay` 及 NSIS / Portable 打包配置（`apps/desktop/electron-builder.yml`）。
- **macOS / Linux 预留**：窗口配置保留 `darwin` `hiddenInset` 分支与顶栏交通灯安全留白，保留 Linux 标准边框及 `dmg`/`zip`/`AppImage`/`deb` 构建目标占位。

---

## 四、基础 UI 设计系统摘要

- **设计语言**：现代数字艺术 + 极简音乐空间（`Obsidian Dark` 默认深色主题与 `Light Mist` 浅色主题），支持 `reducedMotion` 与系统 `prefers-reduced-motion` 动效降级，支持简体中文 / 英文切换。
- **界面骨架**：`AppShell`（`TopBar` 44px、`SidebarNav` 224px、主内容区、`NowPlayingPanel` 296px 可折叠面板、`PlayerBar` 76px 全局控制栏）。
- **页面与原语**：`GlassPanel`、`StatusBadge`、`IconButton` 与 7 个路由页面（Discover / Search / Library / Playlists / LocalMusic / Player / Settings）。

---

## 五、运行、构建与验证命令

| 命令                | 用途                                                                    |
| :------------------ | :---------------------------------------------------------------------- |
| `pnpm install`      | 安装全部工作区依赖与 Electron 运行时                                    |
| `pnpm dev`          | 启动 Vite Renderer HMR + Main/Preload 监听并拉起 Electron 窗口          |
| `pnpm verify:m0`    | 校验核心文件清单与 Electron 安全配置基线                                |
| `pnpm format:check` | 检查全仓 Prettier 格式一致性                                            |
| `pnpm lint`         | 运行 ESLint 代码规范与架构导入边界检查                                  |
| `pnpm typecheck`    | 编译 `packages/*` 类型声明并校验 Main / Preload / Renderer（`vue-tsc`） |
| `pnpm test:unit`    | 运行 Vitest 单元测试与组件冒烟测试                                      |
| `pnpm build`        | 构建所有工作区包与桌面端生产产物（Renderer / Preload / Main）           |
| `pnpm test:e2e`     | 启动真实 Electron 窗口并运行 Playwright 端到端测试（需先 `pnpm build`） |
| `pnpm package:dir`  | 运行 `electron-builder --dir` 生成 Windows 未打包目录验证产物           |

---

## 六、测试与构建验证结果

以下检查均在完成本报告及根目录文件全部修改后执行并通过（退出码 `0`）：

- `pnpm verify:m0`：通过（校验 25 个核心文件与安全配置基线）。
- `pnpm format:check`：通过（全仓库文件符合 Prettier 格式规范）。
- `pnpm lint`：通过（0 错误、0 警告）。
- `pnpm typecheck`：通过（`tsc -b`、`tsconfig.main.json`、`tsconfig.preload.json`、`vue-tsc -p tsconfig.renderer.json --noEmit` 均无报错）。
- `pnpm test:unit`（Vitest `5.1.2`）：**3 个测试文件、12 项测试全部通过**
  - `tests/unit/security-guards.test.ts`：4/4 通过（HTTPS URL 校验、危险协议与内嵌凭据拦截、IPC 发送方同源校验）。
  - `tests/unit/shared-contracts.test.ts`：6/6 通过（`UnifiedTrackSchema`、白名单通道、初始状态及 5 个平台适配器零假数据占位）。
  - `tests/unit/renderer-smoke.test.ts`：2/2 通过（`jsdom` 下设计系统组件渲染与主题/减少动效属性切换）。
- `pnpm build`：通过且无构建告警（`dist/renderer/`、`dist-electron/preload/index.cjs` `1.21 kB`、`dist-electron/main/index.cjs` `101.93 kB`）。
- `pnpm test:e2e`（Playwright）：**1/1 通过**（`tests/e2e/desktop-launch.spec.ts` 在 Windows 上实际拉起 Electron 窗口，验证 `window.linnmusic` 桥接可用、`require`/`process` 未泄漏、`contextIsolation=true`、`nodeIntegration=false`、`sandbox=true`、路由切换、搜索 IPC 返回 `NOT_IMPLEMENTED`、主题切换及 0 控制台/页面报错）。

---

## 七、尚未解决的问题与待确认事项

1. **Git 仓库尚未提交与推送**：本地已初始化 `main` 分支并绑定远端 `git@github.com:Congratu1ate/Linnmusic.git`，但尚未执行首次 commit/push，亦未在 GitHub 上创建 `develop` 分支及 PR 保护规则。
2. **安装器目录构建未执行**：已完成 `apps/desktop/electron-builder.yml` 配置，但 M0 阶段尚未执行 `pnpm package:dir` 或生成 NSIS 安装包。
3. **开发模式热重载复测说明**：`pnpm dev` 的 5 秒启动烟雾检查曾在早先异步 `CredentialVault` 改造前执行过一次；改造并更新文档后完整执行了 `build` 与 `test:e2e`，未再次单独执行 `pnpm dev` 长驻进程烟雾测试。
4. **平台接口能力尚未核验**：`docs/PLATFORM_CAPABILITY_MATRIX.md` 中 7 个目标平台的搜索、元数据、播放与 OAuth 政策仍处于「待核实」状态。
5. **MySQL 驱动与本地实例接入方式待评估**：虽然已确认将数据库改用 MySQL，但驱动选型（`mysql2` / Drizzle ORM）、本地 MySQL 服务依赖形态、连接配置安全存储与断连降级策略尚待 DeepSeek Harness 在 `M0-DS-01` 中完成技术验证。
6. **包管理器与测试工具次要提示**：`pnpm install` 期间 `pnpm@12.30.1` 曾提示 `vue-router skills` 待审批，且 `jsdom@31.3.0` 建议 Node `^22.22.2 || ^24.15.0 || >=26.0.0`（当前主机为 `v22.20.0`），目前对构建及所有单元测试均无影响。

---

## 八、提交给 DeepSeek Harness 的下一批待办任务（暂未启动）

依据《正式开发任务分工与实施方案》与当前指令（**暂不启动下一阶段，待项目负责人批准后再下发**），下一批交接任务详见 `docs/DEEPSEEK_HARNESS_HANDOFF.md`：

1. **Task M0-DS-01（契约评审、MySQL/音频依赖验证与平台官方接口调研）**：
   - 审核 `@linnmusic/shared`、`docs/API_SPEC.md` 与 `docs/IPC_SPEC.md`；
   - 在 Windows 10/11 验证 **MySQL** 驱动与连接方案（如 `mysql2/promise` + `drizzle-orm/mysql2`）及本地音频标签读取库（MP3/FLAC/WAV/AAC/M4A/OGG）；
   - 调研首批目标平台官方开发者准入与授权限制，更新 `docs/PLATFORM_CAPABILITY_MATRIX.md` 并输出技术风险清单。
2. **Task M1-DS-01（待批准进入 M1 后启动）**：
   - 在 `packages/database` 实现版本化 **MySQL** Schema（`utf8mb4`）与迁移机制；
   - 在 `packages/library`、`packages/player-core` 实现本地音乐扫描、元数据索引与播放队列状态机。
