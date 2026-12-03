# 养育知间 · Baby Knowledge
中文养育知识网站与多人协作内容后台。视觉参考 SoulTrace 的浅网格、简洁卡片与深色按钮，使用原创品牌和图形。

## 独立部署（Railway）

保留 Sites 构建，另提供 Next.js / Node.js 24 版本。独立版本使用真实 SQLite 持久数据库和邮箱密码登录，不依赖 ChatGPT 站点网关；没有公开注册入口。

1. 在 Railway 连接私密仓库 `Murphy456/baby-knowledge`，分支 `main`，Root Directory 设为 `/website`，配置文件位置为 `/website/railway.json`。Dockerfile 会自动构建独立版本。
2. 为同一个服务创建持久卷并挂载到 `/data`；保持单实例。不要将数据库写到容器临时目录。
3. 配置运行环境：`DATABASE_PATH=/data/cms.sqlite`、`OWNER_EMAIL=首位管理员邮箱`、`SETUP_TOKEN=随机初始化凭证`（至少 32 字符，建议随机 32 字节）。初始化凭证由托管平台秘密值保存，不能写进仓库。
4. 为服务生成 HTTPS 域名，设置 `APP_ORIGIN=https://实际域名`（不带路径）。也支持 Railway 自动提供的 `RAILWAY_PUBLIC_DOMAIN`。正式网址用于核对提交来源，避免转发服务器的内部地址导致正常登录失败。
5. 部署后 `/api/health` 应返回 `{ "ok": true }`。首次访问 `/account#setup=初始化凭证`，由所有者设置自己的密码并导入原始资料。链接中的凭证仅供本人使用；页面读取后立即从地址栏移除。初始化成功后可删除运行环境中的 `SETUP_TOKEN`。
6. 在 `/admin` 的“团队成员”添加协作者，将生成的专属邀请链接私下发给对应成员。链接有效期 48 小时，仅能用一次；成员自行设置密码，不发送邮件。管理员可以重新生成密码重设链接；建议保留两名可信管理员，便于账号恢复。

`npm run dev:node` 用于本地独立开发。`npm run build:node` 构建，`npm run start:node` 启动；生产启动需配置上述环境值。本地默认数据库为忽略提交的 `.standalone/cms.sqlite`。`node standalone/smoke.mjs` 在一次性本地数据库上检查正式构建、权限和重启后的持久性，测试账号仅使用 `example.test`。

独立版密码以 scrypt 存储；会话和邀请仅保存摘要，Cookie 使用 HttpOnly、SameSite 和生产环境 Secure。暂停成员会撤销现有会话及未使用邀请。邀请和初始化凭证位于链接片段，不进入服务器请求日志。网站内容仍需专业审校后发布；部署成功不会自动发布草稿。

Railway 的账号连接、可用额度和持久卷尚需在实际托管账号中确认；`railway.json` 和 Dockerfile 属于部署准备，不能代替线上部署成功的验证。容器构建纳入 GitHub 自动检查，托管状态应以实际部署记录为准。

## 使用
- 首页：月龄导航、专题分类、标题/正文搜索。
- 阅读页：章节目录、引用来源、关联文章。
- 后台 /admin：文章新增/编辑、阅读预览、提交审核、审校发布、下架、归档/恢复、修改记录、来源维护、成员邀请/停用、内容 JSON 备份。
- 管理员可以发布和管理成员；编辑可以维护内容并提交审核。
- 团队预览地址 /?preview=1，只对后台成员开放；预览不改变发布状态。

首次进入后台，用站点所有者的 ChatGPT 账号登录并初始化，即可导入 39 篇原始文章和 55 条来源。后续导入不会覆盖已编辑记录。源自 Murphy456/baby-knowledge；导入文件 data/catalog.json 已去除重复的检索文本，保留原始正文、元数据和来源登记。

## 发布规则
导入文章全部保持未发布、待专业审校。只有管理员填写审校者和有效审校日期后，才会进入前台。正文或标题等内容修改后自动下架并重新进入待审校状态。公开接口只返回已审校、已发布、未归档文章；仅额外返回收录总数。

文章用版本号阻止旧修改覆盖新修改；发生冲突会提示重新打开。修改已发布文章引用的来源时，需先下架相关文章再修改与审校。未读取/访问受阻的来源保留原状态和原因，不能作为文章证据。

## 协作
在“团队成员”添加对方的 ChatGPT 登录邮箱，选择编辑或管理员。首次登录将绑定稳定的账号标识，之后以账号标识授权。邀请仅在站内登记，不发送邮件。

站点访问权限与后台角色分开管理：添加后台成员后，还需在 Sites 分享设置中允许该成员访问。当前部署默认保持所有者私有；完成内容审校后可按需要调整网站访问范围。切勿把后台成员身份当成专业临床资格认证。

## 开发
Node.js 22.13+。运行 npm ci，然后：
- npm run dev：本地开发（默认 5173）。
- npm test：政策、数据库、来源和阅读行为测试。
- npm run typecheck：类型检查。
- npm run build：正式构建。
- npm start：本地正式构建预览。

技术：React / TypeScript / Vinext，Cloudflare D1，平台 ChatGPT 登录。保留 starter 的 Sites 构建集成与登录 helper。数据库由 db/schema.ts、drizzle/ 迁移维护；本地与线上数据互相独立。

本地数据库首次使用：先构建，再运行
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_needy_felicia_hardy.sql

本地登录：/signin-with-chatgpt?return_to=/admin，测试身份为 seedy@sites.test。此模拟仅在本地开发中启用，不包含在正式构建中。

线上需要在 Sites 运行环境中配置 OWNER_EMAIL（所有者登录邮箱，已作为秘密值配置），用于限制首次管理员初始化。生产登录由平台处理，没有默认密码、客户端密钥或自建 OAuth。环境值不能写入源码或 hosting.json。

## 维护与边界
网站数据库是维护后的内容源；GitHub 仅作为初始导入来源，不会在每次打开页面时覆盖后台修改。建议定期导出内容备份。药物剂量、诊断或个体治疗不由网站生成；原始知识仍需专业审校。页面显示来源不等同于来源机构的合作或背书。
