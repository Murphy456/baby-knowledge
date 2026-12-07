# 网站维护指南

网站以 GitHub Pages 静态页面发布，内容在 GitHub 中维护，合并主分支后自动更新。不需要网站管理员密码、数据库或托管平台账号。

## 修改已有资料

1. 在文章页点击“在 GitHub 编辑本页”，登录自己的 GitHub 账号。
2. 修改 Markdown 正文及顶部元数据，保留资料来源和适用月龄。
3. 选择创建分支、提出 Pull Request，请另一位维护者检查修改及引用。
4. 自动检查通过后，由有权限的维护者合并到 main。Actions 中的“GitHub Pages”成功后，线上页面更新。

公开仓库的访客可提出修改建议；写入和合并由 GitHub 协作者权限控制。仓库设置中添加 Collaborators 后，他们可直接参与分支协作。本次迁移不会自动邀请或改变现有成员权限。建议团队约定作者不审核自己的修改；若需要平台强制审查，可由仓库所有者另行设置分支保护。

## 新增资料

在 content/first-year/topics/ 新建 .md 文件，复制现有文章的 JSON front matter，并设置唯一 id、title、language、age_months、tags、source_ids、content_type、updated、review_status 和 publish。月龄区间采用左闭右开，例如 [0,13] 代表 0–12 个月。source_ids 必须已登记在 sources/source-register.yml；访问受阻的来源不能作为正文证据。

普通新草稿保持 publish=false、review_status=needs_clinical_review，不会自动出现在网站。希望将资料作为“待审校整理”公开时，在同一 Pull Request 的 website/static-site/publication.json 的 collectionIds 中明确加入文章 id。这是公开决定，不等于完成临床审校。删除白名单 id 可撤下未正式发布的资料；archived=true 可使文章无论在哪个名单中都不进入静态站。

2026-12-03 已获所有者许可公开的 39 篇初稿已列入白名单。其原始 publish=false 和待审校状态保持不变，首页、卡片和正文显示待审校说明。完成真实专业审校后，按下方完整记录流程提交；不能只改状态和日期。修改正文、摘要、月龄、标签、关联文章、求助标题或证据依据后，应先撤销原审校记录，再重新审核。

## 数据与发布规则

- content/**/*.md 和 sources/source-register.yml 是唯一内容来源；不必手动编辑两份 catalog.json。
- Actions 先运行 scripts/build_catalog.py，再构建网站。无效元数据、重复 id、月龄、未知或 blocked 来源、原文断链会使检查失败。
- Pull Request 只检查，不部署。main 合并或从 main 手动运行 GitHub Pages 工作流才正式发布。
- 构建只打包获准公开且未归档的文章，以及这些文章引用的来源；不包含后台、API、登录信息或数据库。
- 构建失败时，之前成功发布的网站保留；在 Actions 查看失败步骤，修正后重新提交。撤回网站修改可 Revert 相应提交并再次构建。
- GitHub Pages 是公开网站。公开仓库中的原始文件和历史也可以被查看；从网站撤下资料不等于擦除仓库历史。

## 本地检查

需要 Node.js 24 和 Python 3。在仓库根目录运行：

```sh
python scripts/build_catalog.py
cd website
npm ci
npm test
npm run typecheck
PAGES_CATALOG_PATH=../data/catalog.json npm run build:pages
npm run test:pages
npm run preview:pages
```

Windows PowerShell 设置目录路径可用 $env:PAGES_CATALOG_PATH='../data/catalog.json'，然后运行 npm run build:pages。预览地址为 http://127.0.0.1:3042/baby-knowledge/。

GitHub 仓库 Settings → Pages → Build and deployment 应选择 GitHub Actions。默认网站地址为 https://murphy456.github.io/baby-knowledge/；更改仓库名或域名时，需要同步 website/static-site/publication.json 的 basePath，并重新验证内部链接。

## 既有服务端版本

website 中保留此前的服务端源码以供回溯，但 Pages 使用独立静态入口。旧后台的数据不会自动合入 Markdown；如以后需要恢复已有数据库内容，须先从原后台导出并审核，再以 GitHub 修改提交。本次不继续创建 Render、Turso 或 Railway 资源。

## 本轮编辑规范

每篇维护独立 summary，说明适用情境和能完成的事。月龄页先写本月关注与今天一件事，再给主要说明和问答，继续阅读放在正文末尾。制作指令留在维护文档，安全规则和示例在专题中单点维护。related_ids 最多三条，有序且不能自引；help_heading 精确对应唯一 H2，不靠关键词猜急症。

## 真实专业审校记录

1. 编辑改稿时保持 review_status=needs_clinical_review、publish=false，清空旧 reviewer、reviewer_qualification、reviewed_at、review_scope 和 reviewed_content_sha256。AI 的资料比对不算专业临床审校。
2. 合格审校人审核整篇最终内容及引用的适用地区、版本和边界，保留真实姓名、资格及审核依据。把正文自身的“尚未经专业审校”说明改为与实际审核一致的表述；这一步属于待审核的正文，不得在签署后静默改写。
3. 在待审状态运行 python scripts/build_catalog.py，从 data/catalog.json 中找到该 id 的 content_sha256。指纹覆盖最终正文、标题、摘要、月龄、标签、求助标题、关联顺序及证据 URL、地区、evidence_version。
4. 对同一最终版本填写 reviewer、reviewer_qualification、reviewed_at（真实日期，不晚于当前日期）、review_scope=full_article、reviewed_content_sha256（刚生成的指纹），再设置 review_status=reviewed。publish=true 是另一个公开决定；白名单中的审校文章可继续保持 publish=false。
5. 重新运行全部检查，在同一个 Pull Request 中提交正文、完整记录及生成数据。指纹不一致、未来日期或正文仍自称待审会阻止导出。不要用虚构审核人或测试记录绕过检查。

指纹协议将 CRLF/CR 统一成 LF，正文两端仅裁去 ASCII 空白 U+0009–U+000D、U+0020；保留 BOM、NEL 等其他字符。无序标签和来源 ID 按 Unicode 码点排序，关联文章保留原顺序。Python 与 Node 共用固定样例验证。

来源 retrieval_status 仅允许 read、search_excerpt、blocked、unread、editor_entered。由 search_excerpt 升级为 read 时保留 original_retrieval_status，并补 verified_at 和 verification_method=full_text；首次查阅、最近核验和原文更新日期各自记录，不知道的值留空。
