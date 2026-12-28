# Linnmusic 需求基线（REQUIREMENTS）

> **来源基线：** `Linnmusic_项目立项书.md` 与 `Linnmusic_正式开发任务分工与实施方案.md`
> **核心定位：** One Search, All Music. — 全球化、跨平台、可扩展的聚合音乐桌面客户端。

## 1. 已确认决策

1. **混合播放模式**：具备合法内嵌播放授权的歌曲在应用内播放；仅支持检索或外部播放的内容提供官方客户端/网页跳转入口。
2. **Windows 首发，预留跨平台**：优先完成 Windows 10/11 启动、系统集成与安装体验，架构层面保留 macOS 与 Linux 扩展能力。
3. **数据存储决策（2026-12-28 再次变更）**：本地数据改用嵌入式 **SQLite**（Node 内置 `node:sqlite`，数据库文件位于 Electron `userData`，仅 Main 进程打开，Renderer 不直接访问）。此前 2026-12-24 曾决策改用 MySQL，因单机桌面应用要求用户另装常驻 MySQL 服务门槛过高而撤销；未来若做云同步，服务端可再使用 MySQL。
4. **严格合规**：只采用官方 API、官方 SDK、OAuth 及官方深度链接；严禁破解接口、绕过 DRM、抓取受保护音频流或用模拟数据冒充真实平台接入。

## 2. MVP 范围（M0 — M5）

- **M0（当前阶段）**：项目骨架、pnpm 工作区、Electron + Vue 3 + Vite + TS、安全 IPC、Lint/Typecheck/Vitest/Playwright、基础设计系统、文档与 DeepSeek Harness 契约交接。
- **M1**：桌面主窗口与导航完善、本地音乐扫描与播放、队列状态机、嵌入式 SQLite 持久化（本地索引/收藏/歌单/历史）。
- **M2**：统一搜索引擎（`PlatformRegistry`、`SearchDispatcher`、并发调度、去重归并、超时隔离与缓存）。
- **M3**：首批核实具备合法接口的平台适配器接入、OAuth 授权与混合播放控制。
- **M4**：个人音乐中心（收藏、歌单、历史）、歌词系统、沉浸式播放页、主题与快捷键。
- **M5**：全面自动化测试、Windows 实机兼容性及安装包验收发布。

## 3. 非功能与安全验收底线

- 不存在明文存储的用户密码或平台 OAuth 凭据。
- 单一平台超时或故障不得导致全局搜索或应用崩溃。
- 不支持能力必须返回明确状态（如 `unsupported` / `external_only` / `NOT_IMPLEMENTED`），不得虚构结果或伪造外部播放进度。
