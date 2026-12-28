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

## 2. M0 已注册通道清单

| 通道名                      | 请求载荷                                       | 返回类型 (`IpcResult<T>`)                                    | M0 实现状态                                  |
| :-------------------------- | :--------------------------------------------- | :----------------------------------------------------------- | :------------------------------------------- |
| `system:getInfo`            | `undefined`                                    | `SystemInfo`（版本、OS、安全标志、`safeStorage` 状态）       | 已实现                                       |
| `system:openExternal`       | `{ url: string }`                              | `{ opened: boolean }`（仅允许 `https:` 且无内嵌凭据）        | 已实现                                       |
| `system:setTitleBarTheme`   | `{ theme: 'dark' \| 'light' }`                 | `{ applied: boolean }`                                       | 已实现                                       |
| `settings:get`              | `undefined`                                    | `AppSettings`                                                | 已实现                                       |
| `settings:update`           | `AppSettingsPatch`                             | `AppSettings`（持久化至 `userData/linnmusic-settings.json`） | 已实现                                       |
| `platform:listCapabilities` | `undefined`                                    | `PlatformStatusSummary[]`                                    | 已实现（返回真实 `unverified` 矩阵）         |
| `search:query`              | `{ keyword: string, options?: SearchOptions }` | `AggregatedSearchResponse`                                   | M0 占位返回 `NOT_IMPLEMENTED`                |
| `player:getState`           | `undefined`                                    | `PlayerState`                                                | 已实现（返回真实 `idle` 初始状态）           |
| `player:playTrack`          | `{ track: UnifiedTrack }`                      | `PlayResult`                                                 | M0 占位返回 `NOT_IMPLEMENTED`                |
| `library:getOverview`       | `undefined`                                    | `LibraryOverview`                                            | 已实现（返回 `0` 与 `databaseReady: false`） |

## 3. 扩展规则

- 后续里程碑新增通道时，必须先在 `packages/shared/src/contracts/ipc.ts` 更新 `IPC_CHANNELS`、`IPC_REQUEST_SCHEMAS` 与 `LinnmusicBridgeApi`，经双方评审后再于 `apps/desktop/src/main/ipc/` 与 `preload/index.ts` 实现。
