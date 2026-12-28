# @linnmusic/database

- **引擎**: 嵌入式 SQLite，经 Node 内置 `node:sqlite`（`DatabaseSync`）访问
- **决策记录**: 2026-12-24 曾决策本地数据使用 MySQL；2026-12-28 项目负责人确认改回嵌入式 SQLite（单机桌面应用不要求用户另装常驻 MySQL 服务）。未来云同步服务端可再使用 MySQL，本地仓储接口已抽象隔离。
- **选型理由**: Electron 45 内置 Node 24，`node:sqlite` 开箱可用、无原生模块重编译（无 electron-rebuild / pnpm allowBuilds 负担）、asar 打包安全。`node:sqlite` 上游仍标记 experimental，本包是唯一触点，后续如需切换 better-sqlite3 只改本包。
- **位置与边界**: 数据库文件 `userData/linnmusic.db`，仅 Electron Main 进程打开；Renderer 只能经白名单 IPC 访问，拿不到路径与 SQL。
- **Schema**: 版本化迁移（`DATABASE_MIGRATIONS` + `schema_migrations` 表 + `PRAGMA user_version`），WAL 日志、外键开启。表：`local_tracks`、`scan_folders`、`favorites`、`playlists`、`playlist_tracks`、`play_history`、`search_history`。
- **安全约束**: 严禁将平台 OAuth Token、平台账号密码等敏感凭据明文写入数据库；凭据由 Main 进程 `credential-vault` 通过操作系统安全存储管理。
