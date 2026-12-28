# @linnmusic/database

- **默认负责人**: DeepSeek Harness（数据迁移需 Antigravity 审批）
- **目标引擎**: MySQL（2026-12-24 经项目负责人确认由 SQLite 调整为 MySQL）
- **目标里程碑**: M1
- **安全约束**: 严禁将平台 OAuth Token、平台账号密码等敏感凭据明文写入 MySQL；数据库连接密码与平台 OAuth 凭据必须由 Main 进程 `credential-vault` 通过操作系统安全存储管理，严禁透传至 Renderer。
- **M0 状态**: 已预留 MySQL 连接参数与版本化迁移接口契约，待 DeepSeek Harness 在 Windows 上完成 `mysql2` / Drizzle ORM 连接与迁移方案验证。
