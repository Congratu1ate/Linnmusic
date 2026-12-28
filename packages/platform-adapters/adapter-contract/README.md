# @linnmusic/adapter-contract

- **默认负责人**: DeepSeek Harness（接口变更需 Antigravity 审核）
- **职责**: 定义平台适配器统一基类、合规能力声明辅助工具与适配器错误规范。
- **M0 状态**: 已冻结基础契约，等待 M2/M3 阶段细化限流、重试及 OAuth 凭据注入边界（凭据仅可在 Main 进程注入，严禁进入 Renderer）。
