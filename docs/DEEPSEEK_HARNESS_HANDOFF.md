# DeepSeek Harness 下一批开发任务交接文档

> **发件人：** Google Antigravity（项目技术负责人、桌面端负责人）
> **收件人：** DeepSeek Harness（专项工程实现负责人）
> **前置基线：** M0 工程骨架、共享契约（`@linnmusic/shared`）、安全 IPC 与设计系统已就绪

---

## Task M0-DS-01：公共契约评审、核心依赖技术验证与首批平台官方接口调研

### 任务目标

1. 审核 M0 冻结的 `@linnmusic/shared` 契约与 `docs/API_SPEC.md`、`docs/IPC_SPEC.md`。
2. 在 Windows 环境下评估并验证 MySQL 数据库连接/迁移方案（如 `mysql2`、`drizzle-orm/mysql2`）与本地音频元数据读取方案。
3. 调研首批目标平台的官方开发者文档、接入准入条件、搜索能力、播放授权限制及 OAuth 流程，更新 `docs/PLATFORM_CAPABILITY_MATRIX.md`。

### 背景

根据《正式开发任务分工与实施方案》阶段 0 要求，在进入 M1（本地播放器与数据库）及 M2/M3（聚合搜索与平台适配）前，需先完成底层依赖可行性验证与真实平台政策核验，避免后期返工或合规风险。

### 允许修改的目录

- `packages/database/**`
- `packages/library/**`
- `packages/player-core/**`
- `packages/search-engine/**`
- `packages/platform-adapters/**`
- `docs/PLATFORM_CAPABILITY_MATRIX.md`
- `docs/TEST_REPORTS/**`
- `tests/unit/**`

### 禁止修改的目录

- `apps/desktop/src/renderer/**`
- `apps/desktop/src/main/**`
- `apps/desktop/src/preload/**`
- `packages/shared/**`（若需变更公共契约，请先提交评审提案，不得直接覆盖）

### 接口契约

- 引用 `docs/API_SPEC.md` 与 `packages/shared/src/contracts/*`
- 引用 `packages/platform-adapters/adapter-contract/src/index.ts`

### 验收标准

1. 输出 `@linnmusic/shared` 契约评审意见（确认无缺失字段或提出明确变更建议）。
2. 提交 Windows 10/11 下 MySQL 驱动与连接方案验证结论（重点评估 `mysql2/promise` 连接池管理、断线重连、连接配置安全存储与 Drizzle ORM `mysql2` 兼容性，以及 MySQL 服务未启动时的降级提示策略）。
3. 提交本地音频标签读取库选型结论（覆盖 MP3/FLAC/WAV/AAC/M4A/OGG）。
4. 更新 `docs/PLATFORM_CAPABILITY_MATRIX.md`：至少完整核验 Spotify、Apple Music、QQ 音乐、网易云音乐、酷狗音乐、Deezer、YouTube Music 的官方接入路径与限制，并给出首期建议接入的 1 个国际平台与 1 个国内平台评估结论。
5. 提交技术风险清单（限流、地区限制、MySQL 服务连通性与凭据保管边界、Token 刷新边界）。

### 测试要求

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test:unit`

### 交付格式

- 修改文件清单
- 依赖与平台调研结论说明
- 测试结果
- 已知问题
- 风险与回滚建议

---

## Task M1-DS-01（待用户批准进入 M1 后启动）：数据库迁移、本地音乐索引与播放器核心状态机

### 任务目标

1. 在 `packages/database` 实现版本化 MySQL Schema（`utf8mb4`）与迁移机制（收藏、本地曲目、歌单、历史记录；严禁明文存储用户平台密码或 OAuth Token，数据库连接凭据仅限 Main 进程通过安全存储注入）。
2. 在 `packages/library` 实现指定目录扫描、音频元数据读取与文件缺失检测。
3. 在 `packages/player-core` 实现播放队列与 `PlayerService` 状态机（本地合法音频播放与外部跳转结果分离）。

### 允许修改的目录

- `packages/database/**`
- `packages/library/**`
- `packages/player-core/**`
- `tests/unit/**`
- `docs/TEST_REPORTS/**`

### 禁止修改的目录

- `apps/desktop/src/**`（需由 Antigravity 通过 IPC 集成）
- `packages/shared/**`（仅可通过评审变更）

### 验收标准

1. 本地扫描测试可正确解析测试音频元数据并识别缺失文件。
2. 播放状态机与队列单元测试（顺序、随机、单曲循环、上一首/下一首、失败处理）全部通过。
3. MySQL 迁移脚本、版本记录与回滚逻辑测试在 Windows 上通过（明确区分纯 Mock 单元测试与真实 MySQL 实例集成测试）。
