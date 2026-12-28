# Linnmusic 需求基线（REQUIREMENTS）

> **来源基线：** `Linnmusic_项目立项书.md` 与 `Linnmusic_正式开发任务分工与实施方案.md`
> **核心定位：** One Search, All Music. — 全球化、跨平台、可扩展的聚合音乐桌面客户端。

## 1. 已确认决策

1. **混合播放模式**：具备合法内嵌播放授权的歌曲在应用内播放；仅支持检索或外部播放的内容提供官方客户端/网页跳转入口。
2. **Windows 首发，预留跨平台**：优先完成 Windows 10/11 启动、系统集成与安装体验，架构层面保留 macOS 与 Linux 扩展能力。
3. **数据存储决策（2026-12-24 变更确认）**：经项目负责人审批确认，后续 M1 阶段数据持久化引擎由 SQLite 调整为 **MySQL**（由 Electron Main 侧连接管理，Renderer 不直接访问数据库）。
4. **严格合规**：只采用官方 API、官方 SDK、OAuth 及官方深度链接；严禁破解接口、绕过 DRM、抓取受保护音频流或用模拟数据冒充真实平台接入。

## 2. MVP 范围（M0 — M5）

- **M0（当前阶段）**：项目骨架、pnpm 工作区、Electron + Vue 3 + Vite + TS、安全 IPC、Lint/Typecheck/Vitest/Playwright、基础设计系统、文档与 DeepSeek Harness 契约交接。
- **M1**：桌面主窗口与导航完善、本地音乐扫描与播放、队列状态机、MySQL 持久化。
- **M2**：统一搜索引擎（`PlatformRegistry`、`SearchDispatcher`、并发调度、去重归并、超时隔离与缓存）。
- **M3**：首批核实具备合法接口的平台适配器接入、OAuth 授权与混合播放控制。
- **M4**：个人音乐中心（收藏、歌单、历史）、歌词系统、沉浸式播放页、主题与快捷键。
- **M5**：全面自动化测试、Windows 实机兼容性及安装包验收发布。

## 3. 非功能与安全验收底线

- 不存在明文存储的用户密码或平台 OAuth 凭据。
- 单一平台超时或故障不得导致全局搜索或应用崩溃。
- 不支持能力必须返回明确状态（如 `unsupported` / `external_only` / `NOT_IMPLEMENTED`），不得虚构结果或伪造外部播放进度。
