# Linnmusic M1 进度报告（第一批）

> 日期：2026-12-28
> 分支：`feature/m1-local-player`（基于 `develop` / M0 基线 `3013201`）
> 说明：原 Antigravity / DeepSeek 分工已作废，全部模块由同一团队维护；模块边界与安全基线不变。

## 1. M0 基线验证（接管时复跑）

环境：Linux VM，Node v24.22.1，pnpm 12.30.1（与 `packageManager` 锁定一致）。

| 检查           | 结果                                                                    |
| -------------- | ----------------------------------------------------------------------- |
| `pnpm install` | 成功，521 个包，lockfile 未漂移                                         |
| `verify:m0`    | 通过（25 个核心文件与安全基线）                                         |
| `format:check` | 通过                                                                    |
| `lint`         | 通过，0 错误 0 警告                                                     |
| `typecheck`    | 通过（packages + main/preload/renderer）                                |
| `test:unit`    | 通过，3 文件 12 项                                                      |
| `build`        | 通过（renderer/preload/main）                                           |
| `test:e2e`     | 无显示环境时因缺 X server 失败；`xvfb-run -a pnpm test:e2e` 下 1/1 通过 |

## 2. M1 第一批已完成

### 2.1 `packages/player-core`：播放队列与状态机

- 新增 `src/player-engine.ts`：`PlayerEngine` 纯逻辑类，不依赖 Electron/DOM。
- 队列：`setQueue / enqueue / insertNext / removeAt / move / clearQueue`，删除/移动时正确维护当前下标与随机历史。
- 播放：`play / pause / resume / stop / next / previous / handleEnded / seek / setVolume / setMuted`。
- 模式：顺序、随机（每轮不重复、可注入 RNG 便于测试、上一首可回溯）、单曲循环、列表循环；手动下一首与自然播完（auto）语义分开。
- 事件：`state-changed / track-changed / queue-changed` 订阅接口，供 Renderer 绑定音频后端。

### 2.2 `packages/library`：本地音乐扫描与索引

- 新增 `src/scanner.ts`：递归扫描文件夹，识别 mp3/flac/wav/aac/m4a/ogg，跳过隐藏目录，文件数上限保护（默认 20000），不可读文件夹记入 `errors` 而不中断。
- 元数据：引入 `music-metadata@13.9.0`（维护活跃的纯 JS 标签库，支持上述全部格式）读取标题/艺人/专辑/专辑艺人/流派/年份/音轨号/碟号/时长；标签损坏时回退到文件名，不丢文件。
- 稳定 ID：由绝对路径 SHA-256 派生；`localTrackToUnified` 映射到共享 `UnifiedTrack`（`platform: 'local'`）。
- `InMemoryLocalLibrary`：内存索引与概览计数。**持久化未做**，等数据库决策（见第 4 节）。

### 2.3 桌面端接线

- IPC 新增白名单通道 `library:pickAndScanFolders`：主进程弹原生目录选择框，**只扫描用户刚选的文件夹**，Renderer 不能传任意路径；返回曲目元数据与主进程签发的 `file:` 播放 URL。契约、Zod Schema、桥接 API 与 `docs/IPC_SPEC.md` 已同步。
- `shared` 的 `LocalTrackMeta` 增加可选字段（albumArtist/genre/year/trackNo/discNo/fileSizeBytes/modifiedAt），向后兼容。
- Renderer `player.store` 接入 `PlayerEngine` + `HTMLAudioElement`：扫描、点选播放、播放/暂停、上一首/下一首、进度拖动、音量/静音、随机、循环模式、播完自动下一首、播放失败提示。
- `PlayerBar` 从禁用壳层改为可用控制栏；`LocalMusicPage` 可选文件夹扫描并列出/播放曲目。
- CSP 仅新增 `media-src 'self' file: blob:`（本地文件播放必需），其余安全基线（contextIsolation、sandbox、白名单 IPC、零模拟数据）不变。
- `player:playTrack`（在线/混合播放）保持 `NOT_IMPLEMENTED`，不模拟平台播放。

### 2.4 测试

- 新增 `tests/unit/player-core.test.ts`（8 项）：队列增删移、播放/暂停/seek/音量钳制、上一首回退规则、三循环模式、随机整轮不重复与回溯、事件订阅。
- 新增 `tests/unit/library-scanner.test.ts`（4 项）：扩展名识别、递归扫描跳过隐藏目录与非音频、真实 WAV 时长解析、损坏文件回退、不可读文件夹报错、内存索引去重与概览。
- 全量：单测 5 文件 24 项通过；lint/typecheck/build 通过；E2E 在 xvfb 下 1/1 通过。

## 3. 未完成（下一批）

1. 收藏、歌单、播放/搜索历史的持久化（依赖第 4 节决策）。
2. 本地索引持久化与增量扫描、文件缺失检测、封面图提取与展示。
3. 沉浸播放页与队列面板 UI、系统托盘、全局快捷键、媒体键。
4. Windows 安装包（`package:dir` / NSIS）实机验证。
5. M2 统一搜索引擎与平台能力核实（官方接口调研）。

## 4. 数据库决策建议：MySQL vs 嵌入式

原决策为 MySQL。桌面单机应用的实际约束如下：

| 维度       | 本地 MySQL 服务                                 | 嵌入式 SQLite（如 better-sqlite3 / node:sqlite） |
| ---------- | ----------------------------------------------- | ------------------------------------------------ |
| 用户安装   | 需另装并常驻 MySQL 服务，普通用户门槛高、易失败 | 零安装，数据文件随应用走                         |
| 凭据管理   | 需存连接账号密码，增加安全面                    | 无账号概念                                       |
| 备份迁移   | 需导出工具                                      | 拷一个文件即可                                   |
| 并发/规模  | 强，适合多用户/服务端                           | 单机单写足够（收藏/歌单/历史量级很小）           |
| 未来云同步 | 若将来做自建后端，MySQL 经验可复用              | 需另做同步层，但本地模型可映射                   |
| 开发成本   | 驱动+连接池+断连降级+本地实例探测               | 迁移脚本+单文件，简单                            |

**建议**：本地数据改用嵌入式 SQLite（优先评估 Node 内置 `node:sqlite` 的成熟度，其次 `better-sqlite3`），`packages/database` 保留仓储接口抽象，未来若做云端账号/同步再在服务端用 MySQL。理由是本应用是单机桌面客户端，收藏/歌单/历史不需要服务端数据库，而要求用户装 MySQL 会直接挡住绝大多数使用者。

**本批处理方式**：未擅自更改决策，也未引入任何数据库依赖；扫描索引先放内存，接口已按仓储形态预留。等项目负责人确认后，下一批再落持久化。

## 5. 在 Windows 上运行验证

```powershell
git checkout feature/m1-local-player
pnpm install
pnpm typecheck
pnpm lint
pnpm test:unit
pnpm build
pnpm test:e2e
pnpm dev
```

手动验证：打开「本地音乐」页 →「选择文件夹并扫描」→ 选一个含 mp3/flac 等文件的文件夹 → 点击任意歌曲播放 → 在底部控制栏试暂停、切歌、拖进度、音量、随机与循环。

## 6. 新增依赖说明

- `music-metadata@^13.9.0`（`packages/library`）：读取本地音频标签与时长。纯 JS、维护活跃、覆盖 M1 全部目标格式；自研解析 ID3/FLAC/Vorbis/MP4 标签成本与出错面都更高。
- 桌面端新增 workspace 依赖 `@linnmusic/player-core`、`@linnmusic/library`（内部包）。

## 7. M1 第二批：SQLite 持久化（2026-12-28）

### 7.1 决策变更

项目负责人已拍板：**本地数据改用嵌入式 SQLite，替代原 MySQL 决策**（未来云同步服务端可再用 MySQL）。根目录立项书/分工方案为历史文档，未改写正文；`README.md`、`docs/ARCHITECTURE.md`、`docs/REQUIREMENTS.md`、`packages/database/README.md`、`docs/IPC_SPEC.md` 已同步。

### 7.2 选型：`node:sqlite`（而非 better-sqlite3）

- 实测：Electron 45.8.2 内置 Node 24.24.0，`node:sqlite` 的 `DatabaseSync` 在 Electron 运行时（`ELECTRON_RUN_AS_NODE`）与系统 Node 24 下均可直接建表/读写。
- 零原生依赖：无需 electron-rebuild、无 pnpm `allowBuilds` 新增项、asar 打包无 `.node` 文件解包问题，Windows 打包风险最低。
- 风险：`node:sqlite` 上游仍标记 experimental，API 可能调整。缓解：只有 `packages/database` 触碰它，仓储接口已抽象，后续切换 better-sqlite3 只改一个包。`@types/node` 已对齐到 ^24（与 Electron 内置 Node 一致）。
- 数据库文件：`userData/linnmusic.db`，仅 Main 进程打开（WAL + 外键），Renderer 经白名单 IPC 访问，拿不到路径/SQL。

### 7.3 已实现

- `packages/database`：版本化迁移（`DATABASE_MIGRATIONS` + `schema_migrations` + `PRAGMA user_version`，开库自动迁移、幂等）；仓储方法覆盖本地曲目索引 upsert（保留 `addedAt`、按扫描文件夹标记缺失/恢复）、收藏切换、歌单 CRUD/加歌/移除/排序、播放历史、搜索历史（去重刷新）、概览计数。
- `packages/shared`：新增 `SearchHistoryEntry`、`TrackWithPlayback` 等契约与 16 个 `library:*` 白名单通道（Zod 校验，向后兼容），新增 `NOT_FOUND` 错误码。
- 桌面端：扫描结果入库；本地音乐页重启恢复索引、收藏 ♡ 切换、加入歌单下拉；音乐库页展示收藏与最近播放并可播放；歌单页创建/改名/删除/展开/排序（↑↓）/播放全部；搜索页记录并展示搜索历史（可清空）；切歌播放时记录播放历史。播放 URL 只由主进程为索引内本地曲目签发，文件缺失则不签发并标记不可用。
- 测试：新增 `tests/unit/database.test.ts` 6 项（临时库文件：迁移幂等与重开、upsert/缺失标记、收藏、歌单 CRUD/排序/级联删除、历史/搜索历史、跨重启持久化）。全量单测 6 文件 30 项通过；`format:check`、`lint`、`typecheck`、`build` 通过；`xvfb-run -a pnpm test:e2e` 1/1 通过（Electron 内真实打开 SQLite 并完成 IPC 往返）。

### 7.4 仍未完成 / 下一步

1. Windows 实机验证：`pnpm dev` 手动验证扫描→收藏/歌单→重启恢复；`pnpm package:dir` / NSIS 安装包验证（asar 内 `node:sqlite` 为内置模块，预期无额外配置，但需实机确认）。
2. 增量扫描优化（按 mtime/大小跳过未变文件）、封面提取展示、索引清理（删除缺失曲目入口）。
3. 沉浸播放页/队列面板、托盘、快捷键/媒体键。
4. M2 统一搜索引擎与平台官方接口核实。
5. 推送 `feature/m1-local-player` 并开 PR 合入 `develop`（待项目负责人授权 push）。
