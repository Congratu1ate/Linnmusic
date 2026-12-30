# Linnmusic Windows 10/11 开发环境配置说明

## 1. 基础环境要求

- **操作系统**：Windows 10 (64-bit) 或 Windows 11 (64-bit)
- **Node.js**：`>= 22.0.0`（当前验证版本：`v22.20.0`）
- **pnpm**：`>= 10.0.0`（当前验证版本：`12.30.1`）
- **Git**：`>= 2.40`

## 2. 安装与配置步骤

### 2.1 安装 Node.js 与 pnpm

1. 安装 Node.js 22 LTS。
2. 安装或启用 `pnpm`（二选一）：
   - 方式 A（推荐，无需管理员权限写全局目录时先确认 `npm config get prefix`）：
     ```powershell
     npm install -g pnpm
     pnpm -v
     ```
   - 方式 B（Corepack）：
     ```powershell
     corepack enable
     corepack prepare pnpm@12.30.1 --activate
     ```

### 2.2 仓库克隆与依赖安装

```powershell
git clone git@github.com:Congratu1ate/Linnmusic.git
cd Linnmusic
pnpm install
```

> **中国大陆网络 / Electron 二进制下载提示**：
> `pnpm-workspace.yaml` 已通过 `allowBuilds` 放行 `electron` 与 `esbuild` 的安装脚本。如遇 `electron` 二进制下载缓慢或超时，可在安装前设置镜像环境变量：
>
> ```powershell
> $env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
> $env:ELECTRON_BUILDER_BINARIES_MIRROR="https://npmmirror.com/mirrors/electron-builder-binaries/"
> pnpm install
> ```

### 2.3 VS Code 推荐扩展

打开仓库后，VS Code 会自动读取 `.vscode/extensions.json`，建议安装：

- Vue - Official (`vue.volar`)
- ESLint (`dbaeumer.vscode-eslint`)
- Prettier (`esbenp.prettier-vscode`)
- Tailwind CSS IntelliSense (`bradlc.vscode-tailwindcss`)

## 3. 常用开发与验证命令

| 命令                | 用途                                                                    |
| :------------------ | :---------------------------------------------------------------------- |
| `pnpm dev`          | 启动 Vite Renderer HMR + Electron 主进程监听并打开桌面窗口              |
| `pnpm typecheck`    | 构建内部包声明并执行 Main / Preload / Renderer (`vue-tsc`) 类型检查     |
| `pnpm lint`         | 运行 ESLint 代码与架构边界检查                                          |
| `pnpm format:check` | 检查 Prettier 代码格式                                                  |
| `pnpm test:unit`    | 运行 Vitest 单元测试                                                    |
| `pnpm build`        | 构建全部 workspace 包与 Electron Desktop 生产产物                       |
| `pnpm test:e2e`     | 运行 Playwright Electron 端到端启动与安全基线测试（需先 `pnpm build`）  |
| `pnpm package:dir`  | 使用 `electron-builder` 生成 Windows 未打包目录验证产物（不生成安装器） |

## 4. Windows 常见问题排查

1. **PowerShell 执行策略阻止 `pnpm.ps1`**：
   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
   ```
2. **IDE 终端中启动 Electron 却只以 Node 模式退出**：
   检查是否存在环境变量 `ELECTRON_RUN_AS_NODE=1`。`apps/desktop/scripts/dev.mjs` 与 `tests/e2e/desktop-launch.spec.ts` 已自动剔除该变量；若手动执行 `electron .`，请先运行 `Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue`。
   同一个变量也会让打包后的 `Linnmusic.exe` 以 Node 模式静默退出（exit 0、无任何输出）。打包产物请用 `pnpm verify:packaged` 验证：该脚本会在子进程环境中剔除 `ELECTRON_RUN_AS_NODE`，启动产物并断言其存活 10 秒后清理进程；或手动移除该环境变量后再启动产物。
3. **Playwright 提示缺少浏览器**：
   本项目 E2E 测试通过 Playwright `_electron.launch` 直接启动本地 `node_modules` 中的 Electron，无需执行 `playwright install` 下载额外浏览器内核。
