# @linnmusic/search-engine

- **默认负责人**: DeepSeek Harness（Antigravity 审查）
- **目标里程碑**: M2（统一搜索引擎）
- **当前状态**: M2-2b 已实现纯逻辑聚合引擎；未接真实平台、未接 UI、未改 `@linnmusic/shared` 契约。

## 已实现能力

- `DefaultSearchEngine` / `createSearchEngine(config)`：
  - **并行检索**：同时调用所有已注册且 `getCapabilities().searchTracks === true` 的 `PlatformAdapter`；不满足的适配器记 `unsupported` 且不发起请求。
  - **故障隔离**：单适配器超时（默认 5000ms，可配 `timeoutMs`）记 `timeout`；同步抛错/异步拒绝记 `error`；均不拖垮整体。
  - **去重**：`normalizeText`（NFKC/NFKD、去变音、小写、标点/符号转空格、折叠空白）+ 归一化歌手集合（拆分常见多歌手分隔符、去重排序）；同歌名+歌手归为一组，保留所有平台来源。
  - **相关性排序**：`0.7 * 标题匹配 + 0.3 * 歌手最佳匹配`（匹配分：精确 1 / 前缀 0.9 / 子串 0.75 / 词重叠 ≤0.5），最终 `match * 100 + platformWeight * 10`；平台权重默认按优先级 P1=1、P1/P2=0.9、P2=0.8、未知=0.5，可配置。分数相同时按权重、标题、id 稳定排序。
  - **分页合并**：对全局合并去重后的池子 `slice(offset, offset + limit)`；每个适配器请求 `limit = min(50, offset + limit), offset = 0`（受 shared `SearchOptions` 上限 50 约束），返回 `total`（本次拉取池子的去重总数）与 `hasMore`。
  - **空关键词**：不请求适配器，返回空结果并把已选适配器标为 `error`（`Search keyword is empty.`）。
- 返回值 `SearchEngineResult` 兼容 shared 的 `AggregatedSearchResponse`，额外提供 `groups`（每组含 `track` / `sources` / `platforms` / `score`）、`offset` / `limit` / `total` / `hasMore`。

## 边界

- 不接入真实平台、不发起网络请求；适配器行为由调用方/测试注入。
- 未修改 `@linnmusic/shared` 契约；未改 UI / IPC。
- 单测位于 `tests/unit/search-engine.test.ts`，使用假适配器仅验证引擎行为，不代表任何平台能力已接通。
