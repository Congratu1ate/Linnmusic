# 音乐平台接入能力矩阵（PLATFORM_CAPABILITY_MATRIX）

> **当前维护阶段：** M2（2026-12-28 依据官方文档核验）
> **核心原则：** 只记录经官方开发者文档确认的能力；查不到官方依据的一律标 `unverified`，不猜测、不引用逆向/第三方接口。
> **合规基线：** 仅使用官方 API / SDK / OAuth / 公开深链；不破解接口、不绕 DRM、不提取受保护音频流、不绕会员或地区限制。

## 1. 能力总表

| 平台          | 适配器包                         | 优先级 | 官方 API/SDK 是否开放                                                                                | 是否支持搜索                                                                      | OAuth / 授权方式                                                                                                                     | 播放方式                                                                                                                                       | 申请门槛                                                                                | 结论                                                  | 核验日期   |
| :------------ | :------------------------------- | :----- | :--------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------- | :---------------------------------------------------- | :--------- |
| Spotify       | `@linnmusic/adapter-spotify`     | P1     | 开放：Spotify Web API + Web Playback SDK + iOS/Android SDK                                           | 支持：`GET /v1/search`                                                            | OAuth 2.0；桌面端使用 Authorization Code with PKCE                                                                                   | 应用内：Web Playback SDK（需 Spotify Premium，移动端专属 Premium 除外）；深链：open.spotify.com                                                | 免费注册开发者账号，Dashboard 创建应用；个人应用受配额/限流                             | **可接**（应用内需用户 Premium）                      | 2026-12-28 |
| Apple Music   | `@linnmusic/adapter-apple-music` | P1     | 开放：Apple Music API + MusicKit（Apple 平台 Swift / Web / Android）                                 | 支持：`GET /v1/catalog/{storefront}/search`；MusicKit `MusicCatalogSearchRequest` | Developer Token（JWT ES256，需 Apple Developer Program 会员）+ Music User Token（Apple 平台/Web 由 MusicKit 自动管理，Android 手动） | 应用内：MusicKit（`ApplicationMusicPlayer`）；完整播放需用户 Apple Music 订阅；深链：music.apple.com                                           | 需 Apple Developer Program 会员；创建 MusicKit identifier 与 private key                | **可接**（需 Apple Developer 会员，应用内需用户订阅） | 2026-12-28 |
| QQ 音乐       | `@linnmusic/adapter-qq-music`    | P1/P2  | 有官方开发者平台（QPlay Auth、QPlay 协议、多终端接入），需申请审核                                   | unverified（公开文档未见面向第三方的搜索 API）                                    | QPlay Auth（通过微信 / QQ / QQ 音乐 APP 授权）                                                                                       | 应用内：QPlay 合作接入（获取并控制 QQ 音乐 APP 音乐流）；深链：y.qq.com                                                                        | 需向 QQ 音乐提交申请获取 AppID / 私钥 / 包名；面向合作方，个人桌面端可接入性 unverified | **仅深链**（应用内需合作申请）                        | 2026-12-28 |
| 网易云音乐    | `@linnmusic/adapter-netease`     | P1/P2  | 有官方开放平台（移动应用 / IoT / 网页应用 / 活动接入）；在线播放 API 仅面向合作方                    | unverified（公开文档未见搜索 API）                                                | unverified（官方文本未确认 OAuth 具体方式）                                                                                          | 应用内：合作方在线播放 API（openapi.music.163.com，appId / sign / bizId）；深链：music.163.com                                                 | 合作方 / 商务授权（分配 appId、bizId、签名）；个人申请门槛 unverified                   | **仅深链**（应用内需商务合作）                        | 2026-12-28 |
| 酷狗音乐      | `@linnmusic/adapter-kugou`       | P2     | 开放：酷狗开放平台（酷狗小程序 / 听歌识曲 / 酷狗曲库开放组件）；酷狗曲库开放计划提供 Android/iOS SDK | 支持：酷狗曲库开放组件提供搜索 API                                                | unverified（未见官方 OAuth 文档）                                                                                                    | 应用内：酷狗曲库开放组件（Android / iOS / H5 网页 / 微信小程序，在线播放）；曲库开放计划 SDK（Android / iOS，无界面在线播放）；深链：kugou.com | 需申请 / 商务合作；曲库开放计划按调用次数计费（费用咨询客户经理）                       | **仅深链**（应用内需商务合作 + 按量计费）             | 2026-12-28 |
| Deezer        | 预留（M2/M3 按需新增）           | P2     | 待核实                                                                                               | 待核实                                                                            | 待核实                                                                                                                               | 待核实                                                                                                                                         | 待核实                                                                                  | unverified                                            | 未核验     |
| YouTube Music | 预留（M2/M3 按需新增）           | P2     | 待核实                                                                                               | 待核实                                                                            | 待核实                                                                                                                               | 待核实                                                                                                                                         | 待核实                                                                                  | unverified                                            | 未核验     |

> 说明：
>
> - 「结论」取值为 **可接 / 仅深链 / 暂不可接**。本表中 QQ、网易云、酷狗三家在无商务合作的前提下只能「仅深链」；拿到官方合作授权后可再评估应用内播放。
> - 深链 / 官方跳转均以各平台官网公开页面为准；**App 自定义 URL Scheme 未在官方文档中核实（unverified）**，不得自行编造。
> - 表中 `unverified` 表示本次未在官方文档中找到依据，不代表平台一定不支持。

## 2. 分平台核验详情与来源

### 2.1 Spotify（结论：可接）

- **官方 API/SDK：** Spotify Web API（REST，`https://api.spotify.com`）；Web Playback SDK（客户端 JavaScript 库，可在浏览器内创建本地 Spotify Connect 设备并流式播放/获取元数据）；另有 iOS、Android SDK。
- **搜索：** 支持。`GET https://api.spotify.com/v1/search`（Search for Item），可搜索 albums / artists / playlists / tracks / shows / episodes / audiobooks。
- **OAuth：** 支持三种流程：Client Credentials、Authorization Code、Authorization Code with PKCE。官方文档明确：**桌面应用（无法保密 Client Secret）应使用 Authorization Code with PKCE**。Access Token 有效期 1 小时；Refresh Token 生命周期可在 Dashboard 查看（部分应用为 6 个月）。
- **播放：** 应用内使用 Web Playback SDK，官方要求 **Spotify Premium**（移动端专属 Premium 订阅被排除）。也可通过官方 `open.spotify.com` 链接跳转。
- **申请门槛：** 注册 Spotify 开发者账号，在 Developer Dashboard 创建应用取得 Client ID；个人应用受配额系统与速率限制（超限返回 429，需按 `Retry-After` 处理）。
- **来源：**
  - Authorization（OAuth 流程选择）：https://developer.spotify.com/documentation/web-api/concepts/authorization
  - Authorization Code with PKCE：https://developer.spotify.com/documentation/web-api/concepts/authorization-code-pkce-flow
  - Search for Item（`GET /v1/search`）：https://developer.spotify.com/documentation/web-api/reference/search
  - Web Playback SDK（需 Premium）：https://developer.spotify.com/documentation/web-playback-sdk
  - Quotas & Rate Limits：https://developer.spotify.com/documentation/web-api/concepts/rate-limits-personal
  - Developer Dashboard：https://developer.spotify.com/dashboard

### 2.2 Apple Music（结论：可接）

- **官方 API/SDK：** Apple Music API（REST，`https://api.music.apple.com`）；MusicKit 框架（Swift，Apple 平台）、MusicKit on the Web、MusicKit for Android。
- **搜索：** 支持。Apple Music API `GET https://api.music.apple.com/v1/catalog/{storefront}/search`（Search for Catalog Resources）；MusicKit 提供 `MusicCatalogSearchRequest`。
- **OAuth / 授权：** 每个 Apple Music API 请求都需要 `Authorization: Bearer <developer token>`。官方文档要求开发者是 **Apple Developer Program 会员**；Developer Token 为 JWT，仅支持 `ES256` 签名，由 MusicKit identifier + private key 签发（最长 6 个月）。用户级数据/播放需 **Music User Token**：Apple 平台与 Web 由 MusicKit 自动管理，Android 需手动获取并放入 `Music-User-Token` 头。应用内还需通过 `MusicAuthorization` 请求用户授权。
- **播放：** 应用内由 MusicKit 提供播放能力（如 `ApplicationMusicPlayer` / `MusicPlayer`）；完整播放要求用户具备有效的 Apple Music 订阅（未授权或无订阅时只能播放预览）。官网跳转：`music.apple.com`。
- **申请门槛：** 需 Apple Developer Program 付费会员；在开发者账号创建 MusicKit identifier 与 private key；受请求速率限制（超限返回 429）。
- **来源：**
  - Apple Music API：https://developer.apple.com/documentation/applemusicapi/
  - Generating Developer Tokens（会员 + JWT ES256）：https://developer.apple.com/documentation/applemusicapi/generating-developer-tokens
  - Search for Catalog Resources：https://developer.apple.com/documentation/applemusicapi/search-for-catalog-resources-(by-type)
  - MusicKit（搜索 + 播放）：https://developer.apple.com/documentation/musickit
  - User Authentication for MusicKit（Music User Token）：https://developer.apple.com/documentation/applemusicapi/user-authentication-for-musickit
  - MusicKit on the Web：https://developer.apple.com/musickit/web/
  - MusicKit for Android：https://developer.apple.com/musickit/android/

### 2.3 QQ 音乐（结论：仅深链）

- **官方 API/SDK：** 存在官方 QQ 音乐开发者平台（`y.qq.com/music_developer` / `developer.y.qq.com`），提供登录授权（QPlay Auth）、QPlay 协议与多终端接入能力（移动应用、网站/小程序、智能硬件、车载应用、公播盒子）。官方 Tencent Music GitHub 示例要求使用开发者平台申请得到的 AppID、合作方 RSA 私钥，并按约定包名接入。
- **搜索：** unverified（本次未查到官方公开的搜索 API 文档）。
- **OAuth / 授权：** **QPlay Auth**——通过微信、QQ 或 QQ 音乐 APP 对合作方产品授权；授权后可获取 QQ 音乐 APP 的音乐流并控制播放，或配合基础音乐服务访问在线音乐服务。
- **播放：** 应用内依赖 QPlay 合作接入（获取并控制 QQ 音乐 APP 音乐流）；无合作时仅能跳转官方页面 `y.qq.com`。**App 自定义深链 scheme unverified。**
- **申请门槛：** 需向 QQ 音乐提交申请获取 AppID、私钥、包名等（官方云小微/QQ 音乐授权文档亦要求向 QQ 音乐部门申请）；面向合作方，个人/桌面播放器可接入性 unverified。
- **来源：**
  - QQ 音乐开发者平台：https://y.qq.com/music_developer/
  - QQ 音乐开发者平台（developer）：https://developer.y.qq.com/
  - 官方 OpenAPI 文档入口：https://developer.y.qq.com/docs/openapi
  - QQ 音乐授权（需申请 AppID/私钥/包名）：https://dingdang.qq.com/doc/page/353
  - Tencent Music 官方示例（QPlay AIDL/OpenID）：https://github.com/tencentmusic/QQMusic_Innovation_QPlay_AIDL_OpenID_Demo

### 2.4 网易云音乐（结论：仅深链）

- **官方 API/SDK：** 存在官方开放平台（`music.163.com/st/developer`、`developer.music.163.com`），公开定位包含移动应用、IoT 设备、网易云认证、网页应用接入、活动接入（JS-SDK / URL 转发）。另有「在线播放接入」文档，API 域名为 `openapi.music.163.com`，面向**合作方**，使用分配的 appId、签名（sign）与业务 id（bizId）。
- **搜索：** unverified（本次未查到官方公开的搜索 API 文档）。
- **OAuth / 授权：** unverified（本次抓取的官方页面为动态渲染，未能确认具体 OAuth 流程/端点）。
- **播放：** 应用内在线播放为**合作方接入**能力（文档含获取歌单播放地址等接口，需 appId / sign / bizId 与用户标识）；无合作时仅能跳转官方页面 `music.163.com`。**App 自定义深链 scheme unverified。**
- **申请门槛：** 需商务合作/授权（分配 appId、bizId 与签名）；个人开发者能否申请以及具体门槛 unverified。
- **来源：**
  - 网易云音乐开放平台：https://music.163.com/st/developer
  - 网易云音乐开放平台（developer）：https://developer.music.163.com/st/developer/
  - 文档中心：https://developer.music.163.com/st/developer/document
  - 在线播放接入（合作方）：https://music.163.com/st/sublicense-doc/open-doc/online-play/api-interfeace

### 2.5 酷狗音乐（结论：仅深链）

- **官方 API/SDK：** 酷狗开放平台（`open.kugou.com`）提供酷狗小程序、听歌识曲、**酷狗曲库开放组件**；「酷狗曲库开放计划」提供 Android/iOS 客户端 SDK 集成播放器（无界面，仅在线播放）。
- **搜索：** 支持。酷狗曲库开放组件文档称「同时提供搜索 API，支持你的应用中用户搜索要播放的音乐」。
- **OAuth / 授权：** unverified（本次未见官方 OAuth 文档）。
- **播放：** 应用内通过酷狗曲库开放组件（Android / iOS / H5 网页 / 微信小程序）或曲库开放计划 Android/iOS SDK（在线播放）；无合作时仅能跳转官方页面 `kugou.com`。**未见 Windows 桌面原生 SDK；App 自定义深链 scheme unverified。**
- **申请门槛：** 需申请/商务合作；曲库开放计划按调用次数计费，费用需咨询客户经理；具体资质要求 unverified。
- **来源：**
  - 酷狗开放平台：https://open.kugou.com/
  - 酷狗曲库开放计划：https://www.kugou.com/musiclibrary_openplan/
  - 酷狗曲库开放组件（播放器，支持 Android/iOS/H5/微信小程序）：https://open.kugou.com/docs/mini-player/#/README
  - 酷狗曲库开放组件（open-player）：https://open.kugou.com/docs/open-player/#/README

## 3. 未核实项汇总（unverified）

- QQ 音乐：搜索 API、个人桌面端可接入性、App 深链 scheme。
- 网易云音乐：搜索 API、OAuth 具体流程、个人开发者申请门槛、App 深链 scheme。
- 酷狗音乐：OAuth 方式、资质要求、Windows 桌面 SDK、App 深链 scheme。
- Deezer、YouTube Music：本次未核验，保持 unverified。
- 以上均不得在接入实现中假设为已支持；需先取得官方文档或书面确认。

## 4. 备注

- 本文档只记录能力核验结论，不含任何接入代码；实际接入前需另行完成账号注册/商务申请与真实接口往返验证。
