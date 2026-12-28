# Linnmusic 基础 UI 设计系统规范（DESIGN_SYSTEM）

> **设计方向：** 现代数字艺术 + 极简音乐空间（Modern Digital Art + Minimalist Music Space）
> **实现位置：** `apps/desktop/src/renderer/src/styles/tokens.css` 与 `main.css`

## 1. 主题与色彩令牌

- **默认主题：Obsidian Dark（`[data-theme="dark"]`）**
  - 画布底色：`--bg-canvas: #0b0d13`
  - 表面层级：`--bg-surface: #121520` / `--bg-surface-elevated: #181c2b`
  - 玻璃质感：`--bg-surface-glass: rgba(20, 24, 37, 0.72)` + `backdrop-filter: blur(18px)`
  - 主文本 / 次文本 / 弱化文本：`#eceef6` / `#a2a9c0` / `#6f7690`
  - 克制强调色：`--accent-primary: #7c6cf0`（低饱和紫靛），`--accent-secondary: #4ea8de`（雾青蓝）
- **浅色主题：Light Mist（`[data-theme="light"]`）**
  - 画布底色：`--bg-canvas: #f5f6fa`
  - 表面层级：`#ffffff` / `#eef0f7`
  - 主强调色：`#5b4ad6` / `#2b7bb9`

## 2. 空间结构（AppShell）

依据《项目立项书》5.1 建立四区域桌面布局：

1. **TopBar (`44px`)**：品牌标识、搜索快捷入口、主题切换、右侧面板折叠与设置入口；Windows 下右侧自动预留原生 `titleBarOverlay` 控制按钮空间，macOS 下左侧预留交通灯空间。
2. **SidebarNav (`224px`)**：探索与检索（首页概览、聚合搜索）、个人空间（我的音乐库、个人歌单、本地音乐）、沉浸播放页与系统设置。
3. **主视口区**：路由切换配合轻量淡入位移过渡（`240ms cubic-bezier(0.22, 1, 0.36, 1)`）。
4. **右侧可折叠面板 (`296px`)**：当前播放封面舞台与队列状态占位。
5. **底部全局播放栏 (`76px`)**：曲目摘要、播放控制区、进度条与音量展示。

## 3. 基础组件原语

- `GlassPanel.vue`：统一卡片与玻璃容器，支持 `glass`、`elevated`、`padded`。
- `StatusBadge.vue`：平台能力、可用状态与模块阶段标识（`neutral` / `accent` / `success` / `warning` / `danger`）。
- `IconButton.vue`：无障碍可聚焦图标按钮（带 `aria-label`、`title` 与键盘焦点轮廓）。

## 4. 无障碍与动效降级

- 支持 `data-reduced-motion="true"` 与系统级 `@media (prefers-reduced-motion: reduce)`，开启后自动将过渡时长降至 `0.01ms`。
- 禁止依赖纯色差传达状态，所有状态标签均配有语义圆点与明确文字。
