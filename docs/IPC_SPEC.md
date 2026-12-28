# Linnmusic 安全 IPC 规范（IPC_SPEC）

> **契约定义：** `packages/shared/src/contracts/ipc.ts`
> **Preload 桥接：** `apps/desktop/src/preload/index.ts`（暴露为 `window.linnmusic`）
> **Main 守卫：** `apps/desktop/src/main/security/ipc-guard.ts`

## 1. 安全原则

1. **禁止暴露通用 IPC**：Preload 不得向 Renderer 暴露 `ipcRenderer.invoke`、`ipcRenderer.send` 或 `ipcRenderer.on`。
2. **白名单通道**：只有注册在 `ALLOWED_IPC_CHANNELS` 中的通道允许由 Main 注册与响应。
3. **来源校验**：`verifySenderFrameUrl` 检查 `event.senderFrame?.url`，仅放行生产构建的本地 `file:` 页面或开发模式下的 `VITE_DEV_SERVER_URL` 同源页面。
4. **参数校验**：每个通道均绑定 Zod Schema（`IPC_REQUEST_SCHEMAS`），无效载荷直接返回 `INVALID_INPUT`。
5. **凭据零穿透**：任何 OAuth Token、Client Secret 或加密数据均不通过 IPC 传入 Renderer。

## 2. 已注册通道清单（M0 + M1）

本地数据持久化使用嵌入式 SQLite（`node:sqlite`，2026-12-28 决策替代 MySQL），数据库文件位于 `userData/linnmusic.db`，仅 Main 进程打开。

| 通道名                       | 请求载荷                                       | 返回类型 (`IpcResult<T>`)                                    | M0 实现状态                                                                                                    |
| :--------------------------- | :--------------------------------------------- | :----------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------- |
| `system:getInfo`             | `undefined`                                    | `SystemInfo`（版本、OS、安全标志、`safeStorage` 状态）       | 已实现                                                                                                         |
| `system:openExternal`        | `{ url: string }`                              | `{ opened: boolean }`（仅允许 `https:` 且无内嵌凭据）        | 已实现                                                                                                         |
| `system:setTitleBarTheme`    | `{ theme: 'dark' \| 'light' }`                 | `{ applied: boolean }`                                       | 已实现                                                                                                         |
| `settings:get`               | `undefined`                                    | `AppSettings`                                                | 已实现                                                                                                         |
| `settings:update`            | `AppSettingsPatch`                             | `AppSettings`（持久化至 `userData/linnmusic-settings.json`） | 已实现                                                                                                         |
| `platform:listCapabilities`  | `undefined`                                    | `PlatformStatusSummary[]`                                    | 已实现（返回真实 `unverified` 矩阵）                                                                           |
| `search:query`               | `{ keyword: string, options?: SearchOptions }` | `AggregatedSearchResponse`                                   | M0 占位返回 `NOT_IMPLEMENTED`                                                                                  |
| `player:getState`            | `undefined`                                    | `PlayerState`                                                | 已实现（返回真实 `idle` 初始状态）                                                                             |
| `player:playTrack`           | `{ track: UnifiedTrack }`                      | `PlayResult`                                                 | M0 占位返回 `NOT_IMPLEMENTED`                                                                                  |
| `library:getOverview`        | `undefined`                                    | `LibraryOverview`                                            | 已实现（SQLite 真实计数，`databaseReady: true`）                                                               |
| `library:pickAndScanFolders` | `undefined`                                    | `LocalScanResult`（含主进程签发的 `file:` 播放 URL）         | M1 已实现：主进程弹原生目录选择框，仅扫描用户刚选的文件夹，Renderer 不能传任意路径；扫描结果入库并标记缺失文件 |
| `library:listLocalTracks`    | `undefined`                                    | `ScannedLocalTrack[]`                                        | M1 已实现：重启恢复本地索引，播放 URL 由主进程按索引签发                                                       |
| `library:listFavorites`      | `undefined`                                    | `FavoriteWithPlayback[]`                                     | M1 已实现：本地曲目附带主进程签发的播放 URL（索引中不存在/缺失则不签发）                                       |
| `library:toggleFavorite`     | `{ track: UnifiedTrack }`                      | `{ favorited: boolean }`                                     | M1 已实现                                                                                                      |
| `library:listPlaylists`      | `undefined`                                    | `Playlist[]`                                                 | M1 已实现                                                                                                      |
| `library:createPlaylist`     | `{ name, description? }`                       | `Playlist`                                                   | M1 已实现                                                                                                      |
| `library:renamePlaylist`     | `{ playlistId, name, description? }`           | `Playlist`                                                   | M1 已实现，不存在返回 `NOT_FOUND`                                                                              |
| `library:deletePlaylist`     | `{ playlistId }`                               | `{ deleted: boolean }`                                       | M1 已实现（级联删除歌单曲目）                                                                                  |
| `library:listPlaylistTracks` | `{ playlistId }`                               | `TrackWithPlayback[]`                                        | M1 已实现                                                                                                      |
| `library:addToPlaylist`      | `{ playlistId, track }`                        | `{ added: boolean }`                                         | M1 已实现，重复添加只刷新元数据                                                                                |
| `library:removeFromPlaylist` | `{ playlistId, trackId }`                      | `{ removed: boolean }`                                       | M1 已实现                                                                                                      |
| `library:reorderPlaylist`    | `{ playlistId, trackIds }`                     | `{ reordered: boolean }`                                     | M1 已实现                                                                                                      |
| `library:listHistory`        | `{ limit? }`                                   | `HistoryWithPlayback[]`                                      | M1 已实现                                                                                                      |
| `library:recordPlay`         | `{ track }`                                    | `{ recorded: boolean }`                                      | M1 已实现：Renderer 在切歌播放时上报                                                                           |
| `library:listSearchHistory`  | `undefined`                                    | `SearchHistoryEntry[]`                                       | M1 已实现                                                                                                      |
| `library:recordSearch`       | `{ keyword }`                                  | `SearchHistoryEntry`                                         | M1 已实现：同关键词去重并刷新时间                                                                              |
| `library:clearSearchHistory` | `undefined`                                    | `{ cleared: boolean }`                                       | M1 已实现                                                                                                      |

## 3. 扩展规则

- 后续里程碑新增通道时，必须先在 `packages/shared/src/contracts/ipc.ts` 更新 `IPC_CHANNELS`、`IPC_REQUEST_SCHEMAS` 与 `LinnmusicBridgeApi`，评审后再于 `apps/desktop/src/main/ipc/` 与 `preload/index.ts` 实现。

## 4. M1 本地播放说明

- 本地音频由 Renderer 的 `HTMLAudioElement` 播放，队列与播放策略由 `@linnmusic/player-core` 的 `PlayerEngine` 管理。
- CSP 仅新增 `media-src 'self' file: blob:`，用于播放用户经原生对话框选定文件夹内的本地文件；脚本、连接等其它指令不变。
- `player:playTrack` 仍为在线/混合播放预留，M1 未改变其 `NOT_IMPLEMENTED` 语义，不模拟平台播放。
