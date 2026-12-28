# Linnmusic 正式开发任务分工与实施方案

> 项目：Linnmusic\
> 版本：V1.0\
> 日期：2026-12-22\
> 编码：UTF-8\
> 技术决策：混合播放模式；Windows 优先，后续扩展 macOS / Linux\
> 协作工具：Google Antigravity + DeepSeek Harness

---

## 1. 项目目标

Linnmusic
是一款全球跨平台聚合音乐桌面客户端。用户通过统一入口搜索多个已合法接入的音乐服务，查看歌曲来源、版本和播放可用状态，并根据授权情况选择内嵌播放或打开官方平台。

### 1.1 已确认决策

- **混合播放模式**：具备合法内嵌播放权限的内容在 Linnmusic
  内播放；仅支持检索或外部播放的内容打开官方客户端/网页。
- **Windows 优先**：首发版本优先完成 Windows 10/11
  的安装、运行、更新和系统集成。
- **跨平台预留**：使用 Electron，后续分别验证 macOS 和 Linux
  的构建及系统行为。
- **本地优先**：首期不建设大型云端后端，优先使用本地数据库和桌面服务。
- **合规接入**：使用官方
  API、SDK、OAuth、授权合作及官方深度链接。不破解接口、不绕过
  DRM、不提取受保护音频流、不规避会员或地区限制。

### 1.2 MVP 范围

首期必须完成： 1. Windows 桌面客户端及安装包。 2.
主界面、搜索页、播放页、音乐库、设置页。 3. 本地音乐导入与播放。 4.
至少两个已核实具备合法检索路径的平台适配器。 5.
统一搜索、来源标识、结果标准化和官方跳转。 6.
收藏、播放历史、搜索历史、本地歌单。 7. 混合播放状态和授权提示。 8.
自动化测试、错误日志和基本隐私保护。

首期不承诺所有平台歌曲均可内嵌播放，也不承诺所有平台收藏/歌单双向同步。

---

## 2. 技术栈与架构

### 2.1 技术栈

模块 技术 用途

---

桌面容器 Electron Windows 首发、后续跨平台
前端 Vue 3 + TypeScript UI 与交互
构建 Vite 前端开发构建
状态管理 Pinia 搜索、播放和界面状态
样式 Tailwind CSS + CSS Variables 设计系统、主题
动画 CSS Animation / Motion 页面与微交互
数据库 MySQL 收藏、歌单、历史
ORM Drizzle ORM（可选） 数据访问和迁移
本地音频 HTMLAudioElement + Web Audio API 本地音频播放
数据校验 Zod 运行时校验
测试 Vitest + Playwright 单元、集成、E2E
打包 electron-builder Windows 安装包
版本管理 Git + GitHub 分支、审查、发布

首期不建议同时引入大型独立后端。平台访问和敏感凭据由 Electron
主进程侧服务管理；Renderer 只负责界面和受控调用。

### 2.2 系统结构

```text
Linnmusic Desktop
├── Renderer（Vue 3）
│   ├── 页面与 UI 组件
│   ├── Pinia Stores
│   └── Renderer Services
├── Preload（安全桥接）
│   └── 白名单 IPC API
├── Electron Main
│   ├── Window / Tray / Shortcut
│   ├── IPC Handlers
│   ├── Secure Credential Storage
│   └── Application Services
├── Core Packages
│   ├── Search Engine
│   ├── Platform Adapters
│   ├── Player Core
│   ├── Library Service
│   └── Database
└── External Services
    ├── Official Music APIs / SDKs
    ├── OAuth Providers
    └── Official Platform Links
```

### 2.3 安全要求

- Renderer 不持有平台密钥或长期凭据。
- `contextIsolation: true`。
- `nodeIntegration: false`。
- Preload 只暴露经过审核的窄范围 API。
- IPC 使用白名单通道，校验参数和调用来源。
- OAuth 优先采用官方授权流程及 PKCE（平台支持时）。
- 凭据使用操作系统安全存储，不明文写入 MySQL、日志或配置文件。
- 外部 URL 进行协议和域名校验。
- 不可信远程页面不得获得 Node.js 或本地文件系统权限。

---

## 3. AI 职责分工

### 3.1 Google Antigravity：技术负责人、桌面端负责人

**主要职责：**

1.  维护需求基线、技术架构和模块边界。
2.  负责品牌视觉、UI/UX、设计系统。
3.  负责 Vue 3 Renderer 页面和组件。
4.  负责 Electron Main、Preload、安全 IPC 和桌面系统能力。
5.  负责前后端集成、代码审查和版本合并。
6.  使用浏览器/界面自动化验证 UI 和交互。
7.  维护架构文档、开发计划和集成记录。
8.  负责 Windows 安装包的集成验收。

**交付物：**

- `docs/ARCHITECTURE.md`
- `docs/REQUIREMENTS.md`
- `docs/API_SPEC.md`
- `docs/IPC_SPEC.md`
- `docs/DESIGN_SYSTEM.md`
- Renderer 与 Electron Main 代码
- 集成测试和验收报告

### 3.2 DeepSeek Harness：专项工程实现负责人

**主要职责：**

1.  实现统一音乐搜索引擎。
2.  实现平台适配器注册与能力声明。
3.  实现搜索结果标准化、去重、匹配和排序。
4.  实现请求超时、限流、重试和错误隔离。
5.  实现播放器核心状态机和播放队列。
6.  实现本地音乐索引、收藏、歌单和历史持久化。
7.  编写单元测试、模块集成测试。
8.  核验第三方平台官方接口能力及限制。
9.  输出模块实现说明、测试报告和遗留问题。

**交付物：**

- `packages/search-engine/`
- `packages/platform-adapters/`
- `packages/player-core/`
- `packages/library/`
- `packages/database/`
- `tests/unit/`
- `docs/PLATFORM_CAPABILITY_MATRIX.md`
- `docs/TEST_REPORTS/`

### 3.3 项目负责人（用户）

- 确认产品需求及优先级。
- 确认品牌视觉方向和关键页面。
- 审批架构重大变更。
- 提供必要的平台开发者账号或授权条件。
- 验收阶段成果并决定是否进入下一阶段。
- 审核正式发布版本。

### 3.4 责任矩阵

工作 用户 Antigravity DeepSeek Harness

---

需求确认 A R C
总体架构 A R C
UI/UX A R C
Renderer I A/R C
Electron Main / Preload I A/R C
搜索引擎 I A（审核） R
平台适配器 I A（审核） R
播放核心 I A（集成） R
数据库 I A（审核） R
测试 I A（验收） R
正式发布 A R C

A = 最终负责/批准；R = 执行；C = 咨询协作；I = 知会。

---

## 4. 代码目录与所有权

### 4.1 推荐目录

```text
Linnmusic/
├── apps/
│   └── desktop/
│       ├── src/
│       │   ├── main/
│       │   ├── preload/
│       │   └── renderer/
│       └── electron-builder.yml
├── packages/
│   ├── shared/
│   ├── search-engine/
│   ├── platform-adapters/
│   │   ├── adapter-contract/
│   │   ├── spotify/
│   │   ├── apple-music/
│   │   ├── qq-music/
│   │   ├── netease/
│   │   └── kugou/
│   ├── player-core/
│   ├── library/
│   └── database/
├── docs/
├── tests/
├── scripts/
├── .github/
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

### 4.2 文件所有权

---

路径 默认负责人 修改规则

---

`apps/desktop/src/renderer/**` Antigravity DeepSeek 提 PR 或建议

`apps/desktop/src/main/**` Antigravity 服务契约变更需双方评审

`apps/desktop/src/preload/**` Antigravity 安全敏感，必须审核

`packages/search-engine/**` DeepSeek Harness Antigravity 审查

`packages/platform-adapters/**` DeepSeek Harness Antigravity 审查

`packages/player-core/**` DeepSeek Harness 双方评审

`packages/library/**` DeepSeek Harness Antigravity 审查

`packages/database/**` DeepSeek Harness 数据迁移需审批

`packages/shared/**` 共同维护 修改前必须提出变更

`docs/**` Antigravity 维护 双方提交更新
----------------------------------------------------------------------------------

模块所有权不妨碍另一方读取或提出修改建议，但跨模块修改必须先提出变更并经模块负责人审核。

### 4.3 Git 策略

```text
main
└── develop
    ├── feature/app-shell
    ├── feature/design-system
    ├── feature/search-engine
    ├── feature/platform-adapters
    ├── feature/player-core
    ├── feature/library
    └── feature/qa-release
```

- `main`：稳定、可发布版本。
- `develop`：集成开发分支。
- `feature/*`：独立功能分支。
- 所有功能通过 Pull Request 合并。
- 禁止 Agent 直接向 `main` 推送。
- 公共接口和数据库迁移必须经过审查。
- 大任务优先使用 Git Worktree 隔离工作区。
- 每个 PR 说明变更、测试结果、风险和回滚方式。

---

## 5. 正式开发阶段

### 阶段 0：项目初始化与技术验证

**Antigravity：**

- 初始化 Electron + Vue 3 + Vite + TypeScript。
- 配置路由、Pinia、样式系统和主题变量。
- 建立 Main、Preload、Renderer 边界。
- 配置 ESLint、Prettier、TypeScript。
- 建立设计系统基础。
- 编写架构、API 和 IPC 规范。

**DeepSeek Harness：**

- 评估搜索、播放器、数据库依赖。
- 建立公共数据类型草案。
- 验证 MySQL 连接/迁移与本地音频元数据方案。
- 调研首批平台官方 API、开发者准入和播放授权。
- 提交技术风险清单。

**验收：**

- Windows 本地开发环境可启动应用。
- Main、Preload、Renderer 通信正常。
- Electron 安全配置正确。
- lint、typecheck、test、build 命令可运行。
- 依赖版本锁定。
- 首批平台形成真实能力清单。

### 阶段 1：桌面 UI 与本地播放器

**Antigravity：**

- 主窗口和导航布局。
- 首页、搜索页、播放页、音乐库、设置页。
- 深色主题及基础浅色主题。
- 底部播放栏、系统托盘和窗口行为。
- 响应式布局及关键动效。

**DeepSeek Harness：**

- 本地音乐扫描和索引。
- 音频元数据读取。
- PlayerService。
- 播放队列和播放状态机。
- 收藏、历史、歌单数据结构。
- MySQL 数据访问和迁移。

**验收：**

- 本地音乐可导入并正常播放。
- 播放、暂停、切歌、进度、音量正常。
- 队列、收藏、歌单和历史持久化。
- 重启应用后数据仍存在。
- 核心页面通过视觉和交互验收。

### 阶段 2：统一搜索引擎

**DeepSeek Harness：**

- 定义 PlatformAdapter。
- 实现 PlatformRegistry。
- 实现 SearchDispatcher。
- 实现并发搜索。
- 实现统一歌曲 DTO。
- 实现结果归并、去重、排序。
- 实现超时、限流、重试和缓存。
- 实现平台级错误隔离。

**Antigravity：**

- 搜索页面及筛选交互。
- 搜索输入防抖和状态展示。
- 平台加载、成功、失败和空结果状态。
- 集成 SearchService。
- 验证搜索结果展示体验。

**验收：**

- 一次搜索并发请求多个已接入平台。
- 一个请求超时不阻塞其他平台结果。
- 结果显示平台来源。
- 同名不同版本歌曲不会被错误合并。
- 失败时提供明确提示和重试入口。
- Mock 测试和真实 API 测试明确区分。

### 阶段 3：平台接入与混合播放

**DeepSeek Harness：**

- 按平台能力清单实现适配器。
- 接入官方授权 API。
- 实现 OAuth 或平台要求的授权流程。
- 映射平台歌曲元数据。
- 实现播放可用性检查。
- 实现 ExternalPlaybackAdapter。
- 实现 NativePlaybackAdapter 统一接口。

**Antigravity：**

- 平台管理和连接状态页面。
- 播放方式提示。
- "在 Linnmusic 播放"和"打开官方平台"分开处理。
- 授权失败、登录失效和平台不可用提示。
- 播放控制与 UI 状态联动。

**验收：**

- 每个平台的搜索能力与播放能力分别记录。
- 未授权歌曲不显示为可内嵌播放。
- 外部跳转打开正确的官方链接。
- 外部播放不伪造实时播放进度。
- 凭据不进入 Renderer、普通日志或明文配置。
- 平台不可用时能够降级。

### 阶段 4：个人音乐中心与体验完善

**Antigravity：**

- 个人音乐库、收藏和歌单页面。
- 歌词与沉浸式播放 UI。
- 主题设置、快捷键和托盘交互。
- 键盘操作和无障碍细节。

**DeepSeek Harness：**

- 收藏、歌单服务。
- 搜索历史及播放历史。
- 本地歌曲与在线歌曲关联。
- 在授权条件允许时实现平台数据同步。
- 数据库备份、迁移和异常恢复测试。

**验收：**

- 收藏和歌单稳定持久化。
- 本地文件缺失能正确处理。
- 未获授权的歌词不抓取、不缓存。
- 主题切换和关键设置生效。

### 阶段 5：测试、打包与 Windows 发布

**DeepSeek Harness：**

- 单元测试。
- 搜索聚合测试。
- 平台适配器 Mock 测试。
- 数据库迁移测试。
- 播放状态机测试。
- 异常和边界测试。
- 生成测试报告。

**Antigravity：**

- Windows 实机运行和界面验收。
- 浏览器/界面自动化测试。
- Electron 安全配置检查。
- 安装、卸载、升级测试。
- 系统托盘、快捷键和窗口行为测试。
- 生成 Windows 安装包。

**验收：**

- Windows 安装包可正常安装和卸载。
- 启动、退出和升级流程正常。
- 核心端到端测试通过。
- 无未处理的高优先级安全问题。
- 无明文密钥和未经授权音频资源。
- 发布说明、已知问题和回滚方案齐全。

---

## 6. 平台接入优先级

平台接入以官方接口实际开放能力为依据，不凭平台知名度推断 API 能力。

---

平台 搜索 元数据 内嵌播放 官方跳转 计划优先级

---

Spotify 待核实授权条件 待核实 待核实授权条件 待核实 P1

Apple Music 待核实授权条件 待核实 待核实授权条件 待核实 P1

QQ 音乐 待核实官方开放能力 待核实 待核实 待核实 P1/P2

网易云音乐 待核实官方开放能力 待核实 待核实 待核实 P1/P2

酷狗音乐 待核实官方开放能力 待核实 待核实 待核实 P2

Deezer 待核实授权条件 待核实 待核实 待核实 P2

YouTube 按官方 API 能力核实 待核实 按授权条件核实 待核实 P2
---------------------------------------------------------------------------------------

P1/P2 是产品接入顺序，不代表 API
已获批准。能力矩阵必须记录官方文档、申请状态、地区限制、账号要求、配额、商业使用限制和最后核验日期。

**首批接入策略：**

1.  选择一个官方开发者路径明确的国际平台。
2.  选择一个国内平台，核实官方开放能力。
3.  打通搜索、元数据、官方链接和播放权限状态。
4.  真实验证后才标记为正式可用。
5.  其他平台先实现适配器契约和能力占位，不用模拟数据冒充真实接入。

---

## 7. 核心接口契约

### 7.1 统一歌曲模型

```typescript
type PlaybackAvailability = 'playable' | 'external_only' | 'unavailable' | 'unknown';

interface UnifiedTrack {
  id: string;
  title: string;
  artists: string[];
  album?: string;
  coverUrl?: string;
  durationMs?: number;

  platform: string;
  platformTrackId: string;
  platformUrl?: string;

  availability: PlaybackAvailability;
  version?: string;
  isrc?: string;
}
```

### 7.2 平台适配器

```typescript
interface PlatformCapabilities {
  searchTracks: boolean;
  searchArtists: boolean;
  searchAlbums: boolean;
  searchPlaylists: boolean;
  metadata: boolean;
  playback: boolean;
  oauth: boolean;
}

interface PlatformAdapter {
  id: string;
  name: string;

  getCapabilities(): PlatformCapabilities;

  searchTracks(
    keyword: string,
    options?: SearchOptions,
  ): Promise<PlatformSearchResult<UnifiedTrack>>;

  getTrackDetail?(platformTrackId: string): Promise<UnifiedTrack | null>;

  getPlaybackAvailability?(track: UnifiedTrack): Promise<PlaybackAvailability>;

  getOfficialUrl?(track: UnifiedTrack): Promise<string | null>;
}
```

适配器只声明真实可用的能力。未实现的方法不得用假数据填充。

### 7.3 播放服务

```typescript
interface PlayerService {
  play(track: UnifiedTrack): Promise<PlayResult>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;
  seek(positionMs: number): Promise<void>;
  setVolume(volume: number): Promise<void>;
  getState(): PlayerState;
}
```

`play()`
返回明确结果：内嵌播放成功、需要外部打开、不可用或失败。外部播放的实时状态只有在平台提供授权回调时才能同步。

### 7.4 IPC 契约

Renderer 不直接访问平台适配器或 MySQL。跨进程能力通过 Preload
暴露的白名单 API 调用。

建议领域通道：

- `search:*`
- `player:*`
- `library:*`
- `platform:*`
- `settings:*`
- `system:*`

IPC 参数和返回值使用共享类型，并进行运行时校验。

---

## 8. 任务交接模板

每次 Antigravity 向 DeepSeek Harness 分配任务，应提供：

```markdown
# Task ID

## 任务目标

本次需要完成什么。

## 背景

所属模块及上下游依赖。

## 允许修改的目录

明确文件范围。

## 禁止修改的目录

明确不可触碰的模块。

## 接口契约

引用 API_SPEC / 类型定义。

## 验收标准

可执行、可验证的完成条件。

## 测试要求

必须执行的测试命令。

## 交付格式

- 修改文件
- 实现说明
- 测试结果
- 已知问题
- 风险与回滚建议
```

DeepSeek Harness 交付后，Antigravity 执行 Diff
审查、类型检查、单元测试、接口核对、集成测试，必要时启动应用验证。不能仅凭
Agent 声称"已完成"就合并代码。

---

## 9. 里程碑与建议排期

以下为初步估算，实际进度取决于平台 API 申请和授权审核。

里程碑 主要内容 预计时间

---

M0 初始化、技术验证、架构冻结 第 1 周
M1 桌面 UI、本地播放器、数据库 第 2--3 周
M2 搜索引擎、统一数据模型 第 4--5 周
M3 首批平台接入、混合播放 第 6--7 周
M4 音乐库、歌词、体验完善 第 8 周
M5 测试、优化、Windows 发布 第 9--10 周

平台授权审核应尽早申请，且不应阻塞本地播放器和其他模块。未获权限的平台可暂时提供合规的官方跳转能力，或延后适配。

---

## 10. 质量门禁

每个 PR 合并前必须满足：

- TypeScript 类型检查通过。
- ESLint 检查通过。
- 相关 Vitest 测试通过。
- 关键业务具备测试。
- 没有未经批准的公共接口变更。
- 没有硬编码密钥。
- 没有绕过 DRM 或未经授权的音频实现。
- 必要文档已更新。
- 明确测试环境和未覆盖范围。

每个里程碑验收必须提供：

1.  可运行程序或复现步骤。
2.  功能清单。
3.  变更文件清单。
4.  自动化测试结果。
5.  截图或操作录屏。
6.  已知问题及风险。
7.  下一阶段建议。

---

## 11. Windows 首发与跨平台策略

### Windows

优先完成 Windows 10/11
环境验证、安装卸载升级、系统托盘、快捷键、本地音乐目录扫描、文件权限、系统安全存储、DPI
缩放和多显示器测试。

### macOS

后续验证代码签名与公证、Apple Silicon/Intel
架构需求、系统权限、安全存储、媒体按键、Dock、窗口行为和安装升级体验。

### Linux

后续验证 AppImage/deb
等格式、不同发行版依赖、系统托盘、音频设备、媒体控制、文件权限和桌面集成。

不能只以"Electron
能运行"作为跨平台验收标准，每个平台都要独立构建和系统测试。

---

## 12. 风险管理

风险 处理策略

---

平台没有开放搜索 API 申请官方权限或提供官方搜索入口
搜索权限与播放权限不同 分别维护能力字段和授权状态
OAuth 或地区政策变化 适配器隔离、能力降级、重新授权
两个 Agent 修改同一文件 Worktree、目录所有权、PR
公共类型频繁变化 先冻结契约，再并行开发
数据库结构变更 版本化迁移并备份
Harness 版本快速变化 锁定已验证版本，升级前回归测试
Electron 安全风险 最小权限 IPC、安全配置和依赖审计
搜索结果误合并 ISRC、歌手、专辑、时长和版本综合匹配

---

## 13. 首次启动任务清单

- [x] 用户确认项目根目录和 Git 仓库。
- [x] Antigravity 创建项目工程及基础目录。
- [x] Antigravity 编写
      `ARCHITECTURE.md`、`API_SPEC.md`、`IPC_SPEC.md`。
- [ ] DeepSeek Harness 审核架构和接口契约。
- [ ] 双方确认共享类型和目录所有权。
- [ ] 建立 Git 分支及 PR 规则。
- [x] 配置 lint、typecheck、test、build。
- [x] 验证 Electron 安全配置。
- [ ] DeepSeek Harness 调研首批平台官方接口。
- [ ] 用户审批首批平台接入范围。
- [ ] 开始 M1 桌面 UI 和本地播放器开发。

---

## 14. 项目管理原则

1.  一个项目、一套代码、一份事实来源。需求、接口和技术决策以仓库文档为准。
2.  先契约，后并行。公共类型和接口确定后，双方再分头开发。
3.  模块负责人制度。每个目录有明确负责人，避免无序覆盖。
4.  真实实现优先。Mock 数据必须明确标识，只用于测试和原型。
5.  授权状态透明。不承诺所有平台歌曲都能内嵌播放。
6.  每个任务可验收。必须有测试、截图或可复现步骤。
7.  Windows 优先，但不写死
    Windows。文件路径、系统托盘、凭据存储和打包能力应通过平台抽象封装。
8.  先
    MVP，再扩展。先完成本地播放、统一搜索和官方跳转，再逐步增加授权播放、歌单同步和更多平台。

---

## 15. 最终交付目标

首个正式版本应交付一个真正可用的 Linnmusic Windows 桌面客户端：

- 具有完整且独特的视觉设计。
- 能管理和播放本地音乐。
- 能统一搜索多个已合法接入的音乐平台。
- 能明确展示歌曲来源和播放可用状态。
- 能在授权条件满足时内嵌播放。
- 能在其他情况下打开官方音乐平台。
- 能管理收藏、歌单和播放历史。
- 具有稳定的工程架构和后续跨平台扩展能力。

**Linnmusic --- One Search, All Music.**

让音乐搜索拥有统一入口，让播放方式尊重平台授权，让用户把注意力重新放回音乐本身。
