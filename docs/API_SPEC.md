# Linnmusic 核心接口契约规范（API_SPEC）

> **契约位置：** `packages/shared/src/`（包名：`@linnmusic/shared`）
> **状态：** M0 已冻结；任何破坏性修改须经 Antigravity 与 DeepSeek Harness 双方评审。

## 1. 统一歌曲模型（UnifiedTrack）

定义于 `packages/shared/src/contracts/track.ts`：

```typescript
export type PlaybackAvailability = 'playable' | 'external_only' | 'unavailable' | 'unknown';

export interface UnifiedTrack {
  id: string;
  title: string;
  artists: string[];
  album?: string;
  coverUrl?: string;
  durationMs?: number;
  platform: PlatformId;
  platformTrackId: string;
  platformUrl?: string;
  availability: PlaybackAvailability;
  version?: string;
  isrc?: string;
}
```

运行时校验由 `UnifiedTrackSchema`（Zod）提供。同一首歌在不同平台合并展示时，必须综合歌手、专辑、时长、ISRC 与 `version` 字段，禁止仅按歌名误合并。

## 2. 平台适配器契约（PlatformAdapter）

定义于 `packages/shared/src/contracts/platform.ts`，基类位于 `@linnmusic/adapter-contract`：

```typescript
export interface PlatformCapabilities {
  searchTracks: boolean;
  searchArtists: boolean;
  searchAlbums: boolean;
  searchPlaylists: boolean;
  metadata: boolean;
  playback: boolean;
  oauth: boolean;
}

export interface PlatformAdapter {
  readonly id: PlatformId;
  readonly name: string;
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

- 默认能力通过 `createUnverifiedCapabilities()` 生成（全部为 `false`）。
- 仅在平台官方接口核验通过并完成实现后，方可将对应布尔字段设为 `true`。

## 3. 搜索引擎契约（SearchEngine）

定义于 `packages/search-engine/src/index.ts`：

- `registerAdapter(adapter: PlatformAdapter): void`
- `listAdapters(): readonly PlatformAdapter[]`
- `search(keyword: string, options?: SearchOptions): Promise<AggregatedSearchResponse>`

## 4. 播放核心契约（PlayerService）

定义于 `packages/shared/src/contracts/player.ts` 与 `packages/player-core/src/index.ts`：

- `play(track: UnifiedTrack): Promise<PlayResult>`
- `pause(): Promise<void>`
- `resume(): Promise<void>`
- `next(): Promise<void>`
- `previous(): Promise<void>`
- `seek(positionMs: number): Promise<void>`
- `setVolume(volume: number): Promise<void>`
- `getState(): PlayerState`

`PlayResult.status` 明确区分：`playing_embedded`、`requires_external`、`unavailable`、`failed`。

## 5. 统一错误模型（AppError & IpcResult）

定义于 `packages/shared/src/errors/app-error.ts`：

- 错误码枚举 `AppErrorCode`：`NOT_IMPLEMENTED`、`INVALID_INPUT`、`UNAUTHORIZED_IPC_SENDER`、`UNSAFE_EXTERNAL_URL`、`PLATFORM_UNVERIFIED`、`PLATFORM_UNAVAILABLE`、`PLAYBACK_UNAVAILABLE`、`EXTERNAL_ONLY`、`CREDENTIAL_UNAVAILABLE`、`INTERNAL_ERROR`。
- 所有跨进程响应使用 `IpcResult<T> = { ok: true; data: T } | { ok: false; error: SerializedAppError }`。
