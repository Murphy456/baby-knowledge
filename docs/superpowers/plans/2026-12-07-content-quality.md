# 养育知间内容质量调整 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (- [x]) syntax for tracking. Independent article/evidence and final code reviewers are required; AI review must never be represented as a real clinician's approval.

**Goal:** 完成调整方案 R1–R10，修正高风险照护表述、强化审校与证据记录、整理 39 篇文章，并改善手机目录和后续阅读。

**Architecture:** 在完整内容仓库中修改 Markdown 和来源登记，Python 生成目录，Node 在静态构建边界重算审校指纹，React 只消费经过筛选的公开数据。复用现有静态站与视觉风格，按三批独立提交、整体复核后交付。

**Tech Stack:** 现有 React/Vite、Node 24、Python 标准库、GitHub Actions/GitHub Pages；不增加依赖或服务。

**Spec:** ../specs/2026-12-07-content-quality-design.md

**Status:** 用户于 2026-12-07 确认开始实施。采用三批路线，主执行者串行实施，并安排独立内容与代码复核。

## Global Constraints

- 本次覆盖上轮全部 10 项建议，范围为现有 39 篇文章、55 条来源登记及其静态阅读界面。
- 没有真实临床审校记录的文章，始终保持 needs_clinical_review、publish=false；独立 AI 审阅的结论另行记录，不能改称“已专业审校”。
- 沿用 React/Vite、Node 24、Python 标准库、GitHub Pages 和既有设计语言，不增加依赖或商业服务。
- 不扩大公开白名单、不新增文章、不改变现有稳定 ID/路由，不将真实临床审校当作本轮 AI 能完成的工作。
- 不扩展到药物剂量、个体诊断、全疫苗排程、账户/后台、搜索同义词、SEO、收藏、打印工具或全站视觉改版。
- 不重构历史服务端或新增数据库字段迁移；仅新增的可选 Article/Source 字段不得导致旧服务端测试失败。
- 不自动重写所有医学结论，不伪造核验日期或审校签名，不直接修改生成目录替代原文。
- 本地工作目录 baby-knowledge-site/app 是网站快照，等价于完整仓库的 website/，不含原始 content/、sources/ 或根目录构建脚本。
- 计划交付时不推送、不合并、不发布。实施开始前保留本地已有未提交变更，准备完整隔离副本；所有下述路径均相对于完整仓库根目录。

## Review Focus

1. 只有 reviewed 字符串、过期指纹或不完整日期的输入，不得产生“已完成专业审校”；Python、Node、UI 的规则必须一致。归 Task 1。
2. 中文、CRLF、标签/来源顺序、来源 URL/地区/版本改变时，跨语言指纹必须稳定且能使旧审校失效；Node 加密代码不得进入客户端。归 Task 1、Task 7。
3. 来源全文仍不可读、日期未记录、原始检索为摘要时，不能补写成功历史或使用网页更新时间冒充核验日期；未引用/私有日志不得进入公开包。归 Task 2、Task 3。
4. 求助标题不存在、重名、章节移动或窄屏折叠时，入口不能落空或遮住正文；严重症状不能因测量/记录流程延误求助。归 Task 2、Task 4、Task 5。
5. 人工推荐包含自身、重复、归档/私有文章，或 0/12 月龄缺少邻页时，不得泄漏草稿或错误跳月；固定推荐不受目录顺序影响。归 Task 1、Task 6。

---

## 批次、顺序与文件分工

| 批次 | 任务 | 建议 | 可检查交付 |
|---|---|---|---|
| 准备 | Task 0 | 全部 | 最新完整基线、已有变更映射和可回退起点 |
| A：安全与可信度 | Task 1–3 | R1–R5 | 审校约束、证据日志、安全文章和来源卡 |
| B：文章整理 | Task 4 | R6–R8 | 39 篇摘要与清稿、13 月龄行动入口、统一备餐示例 |
| C：阅读体验 | Task 5–6 | R9–R10 | 手机导航、求助直达、邻月与专题推荐 |
| 统一验收 | Task 7 | 全部 | 独立审阅结果、新构建产物、检查记录与交付差异 |

依赖顺序：0 → 1 → 2 → 3 → 4 → 5 → 6 → 7。按此顺序主执行者串行实施，避免文章标题/元数据与界面并行修改发生漂移；独立审阅者只读检查。

| 路径 | 职责 |
|---|---|
| content/first-year/**/*.md | 唯一正文、摘要、文章关联和求助章节声明 |
| sources/source-register.yml | 来源身份、地域、历史与最新读取状态、证据版本 |
| sources/evidence-review-2026-12-07.json（新增） | 本轮核实依据和结果，非公开站点运行数据 |
| scripts/content_policy.py（新增） | 可测试的根内容校验、指纹和审校规则 |
| scripts/build_catalog.py | 读取正式内容，调用校验，生成目录；保留 CLI 用法 |
| tests/test_content_policy.py、tests/test_content_catalog.py（新增） | 根内容规则与构建集成检查 |
| tests/fixtures/review-fingerprints.json（新增） | Python/Node 共同使用的固定指纹样例 |
| website/scripts/review-integrity.mjs（新增） | 仅 Node 使用的重算与时间检查，禁止导入浏览器 |
| website/lib/review-policy.ts（新增） | 浏览器可用的纯审校状态判断 |
| website/lib/static-publication.ts、lib/types.ts | 新字段的安全公开投影与类型 |
| website/app/components/SourceCards.tsx（新增） | 每篇实际引用来源的登记驱动展示 |
| website/lib/article-headings.ts、app/components/ArticleNavigation.tsx（新增） | 共享标题解析、手机/桌面目录、求助入口 |
| website/lib/related-articles.ts（新增） | 人工优先、规则补足的推荐与邻月选择 |
| website/app/components/{Reader,Library,Markdown}.tsx、app/globals.css | 连接上述能力，保留既有阅读风格 |
| website/tests/*.test.ts、tests/pages-artifact.test.mjs | 新纯逻辑回归与实际静态 HTML/HTTP 验证 |
| .github/workflows/pages.yml、docs/{content-model,website-maintenance,coverage}.md | 校验入口、编辑规则和准确的覆盖状态 |

## Task 0：准备完整仓库并保留已有成果

**Files:** 完整隔离仓库、docs/superpowers/ 下已确认的方案/计划；不修改当前网站快照及其已有未提交文件。

**Interfaces:** 消费最新远端 main 和本地变更清单；输出完整仓库工作目录、基线 SHA、文件映射及基线检查记录，供所有后续任务使用。

- [x] 读取最新 main，和规划时的 0965ff322972a725c519243d26aaebb5cc6dc2e6 比较；若期间有更新，先读相关差异并保留。
- [x] 使用现有隔离工作区能力或完整仓库副本，确认 content/、sources/、scripts/build_catalog.py、website/ 均存在，再开始产品变更。
- [x] 逐项比较当前快照的 10 个已修改文件和 scripts/check-pages-scenarios.mjs 与远端对应内容；已发布的修复不再重复改写，本地独有变更保持在原位置，不复制覆盖。
- [x] 将本轮已确认的两份规划文档放入完整仓库根目录 docs/superpowers/。记录后续唯一规划主版本所在目录。
- [x] 在根目录运行 python scripts/build_catalog.py；在 website/ 运行 npm ci、npm test、npm run typecheck；记录结果。未重新构建前不采用旧 out/ 的结果作为新版本证据。
- [x] 记录当前 39 个文章 ID、13 个 month-* ID、39 条白名单、55 个来源以及当前审核/发布状态，作为最终比对基线。
- [x] 保存准备工作与规划文件的独立提交；只暂存本任务文件，不使用会卷入他人改动的全量暂存。

## Task 1：建立来源版本与专业审校完整性约束

**Files:**
- Create: scripts/content_policy.py；tests/test_content_policy.py；tests/test_content_catalog.py；tests/fixtures/review-fingerprints.json。
- Create: website/scripts/review-integrity.mjs；website/lib/review-policy.ts；website/tests/review-policy.test.ts；website/tests/review-integrity.test.ts。
- Modify: scripts/build_catalog.py；website/lib/{types,static-publication}.ts；website/scripts/{build-pages,check-pages-scenarios}.mjs；website/tests/static-publication.test.ts；docs/content-model.md。

**Interfaces:**
- Python build_review_payload(article: dict, sources: dict) -> dict；compute_content_sha256(article: dict, sources: dict) -> str；validate_clinical_review(article: dict, current_sha256: str, today_iso: str) -> None。
- Node computeContentSha256(article, sources) -> string；prepareCatalogForStaticBuild(input, todayIso) -> input with freshly computed article.content_sha256。复制输入，不原地改变调用者数据。
- Pure TS hasClinicalReview(article: Partial<Article>) -> boolean；同名旧导出可重导出保持调用兼容。检查状态、完整字段、真实日历日期、full_article 范围、64 位小写十六进制指纹及两个指纹相等；未来日期在 Python/Node 构建边界拒绝。
- Article 新增可选字段：reviewer_qualification、review_scope、reviewed_content_sha256、content_sha256、related_ids、help_heading。Source 新增可选字段：original_retrieval_status、verified_at、verification_method、source_updated、evidence_version。不修改历史 SQL schema。
- 构建日期按 Asia/Shanghai 取实际日期，测试显式传 todayIso；不固定为本文日期。

- [x] 编写失败测试 test_review_requires_complete_record、test_review_rejects_future_and_invalid_dates、test_content_or_evidence_change_invalidates_review。断言缺署名/资格/日期/范围、2026-02-30、晚于测试 todayIso 的日期、正文或来源版本变化均不能通过；普通待审校文章不被强制补造专业记录。
- [x] 加入跨语言固定夹具：title=睡眠示例；summary=用于照护沟通；body_markdown=“中文正文”+LF+“第二行”；age_months=[0,13]；tags 输入为 [sleep,safety]；source_ids=[s1]；help_heading 缺省；related_ids 缺省；s1 的 evidence_version=1、region=US、url=https://example.org/source。
- [x] 锁定以上夹具的预期 SHA-256 为 d8e7af1452c4c1f00a05cc5df6d8a5d5b1170f886ebbbe765aca108c6af81c8e；验证 CRLF/LF 与 source_ids/tags 重排相同，related_ids 顺序、URL、地区、证据版本、摘要/正文变化不同。
- [x] 编写根目录集成失败测试：重复来源 ID、未知正文引用（含 ndcpa 前缀）、无效 related_ids、自引/重复关联、help_heading 不存在或重名、reviewed 但记录不全、publish=true 但未审校均被拒绝。未知标识检查覆盖所有合法来源 ID，不限 cdc/aap/nhs。
- [x] 运行 python -m unittest discover -s tests -p "test_*.py"；在 website/ 运行 node --experimental-strip-types --test tests/review-policy.test.ts tests/review-integrity.test.ts tests/static-publication.test.ts。确认新反例先失败于所需规则。
- [x] 实现可测试的内容策略与两遍元数据校验：先收齐文章 ID，再验证关联/引用/标题。保持根构建 CLI 不变；本任务暂允许历史缺省摘要，Task 4 完成全部迁移时再收紧必填。
- [x] 实现 Python/Node 相同 payload：键顺序 age_months、body_markdown、help_heading、related_ids、source_ids、source_versions、summary、tags、title；source_versions 每项按 evidence_version、id、region、url 排列。正文 LF 化并裁 ASCII 空白，其他字符串不改，tags/source_ids 按 Unicode 码点排序，related_ids 保序，空值规则按方案。
- [x] 在 build-pages.mjs 和场景检查入口先执行 prepareCatalogForStaticBuild，再调用 selectPublicCatalog。任何输入携带的旧 content_sha256 都必须被重算；Node 模块仅从构建脚本导入。
- [x] reviewed 且记录无效时明确阻止构建，不偷偷降级后继续打“已审校”；维护者撤回审校后，白名单公开可继续作为待审校资料工作。
- [x] 公开投影保留 UI 所需字段，过滤 related_ids 至实际公开集合；不投影核验日志、内部批注及未公开文章 ID/标题。所有新字段在旧数据中可缺省，缺证据时 hasClinicalReview 返回 false。
- [x] 更新原有静态“已审校”夹具和 reviewed-collection 场景，提供显式测试记录及匹配指纹；夹具只能用于测试场景，最终生产构建仍使用真实的 39 篇待审校数据。
- [x] 重跑上述针对性检查、npm test、npm run typecheck；断言临床记录缺失不再获完成标记，现有旧服务端测试仍通过。提交本任务文件。

## Task 2：核实来源并修订高风险文章（R1、R2、R3、R5）

**Files:** sources/source-register.yml；sources/evidence-review-2026-12-07.json（新增）；content/first-year/topics/{postpartum-recovery,postpartum-parenting,formula-safety,health-and-safety,newborn-care}.md；content/first-year/01-month-0-newborn.md；必要的已存在引用页；docs/website-maintenance.md。

**Interfaces:** 消费 Task 1 的来源与文章规则；产出真实核验记录和有官方依据的待审校正文。核验日志结构为 {schema_version:1, checks:[{source_id,checked_at,checked_by,method,outcome,claims,locator,region,notes}]}；outcome 取 supports、needs_revision、unavailable，不能用 supports 表示临床审校完成。

- [x] 实际读取 5 条摘要来源：cdc-breastfeed-frequency、cdc-bottle、cdc-milestones、nhs-food6、nhs-accidents。保存原始读取状态；成功才更新当前 retrieval_status=read、verified_at 和 verification_method=full_text，失败保留真实状态与原因。
- [x] 读取本次 R1–R3 实质修改涉及的 CUH 产后危险信号、CDC 冲奶、NHS 婴幼儿急症/黄疸等官方正文，记录支持段落、地域与适用人群；原站更新时间缺失时不填。
- [x] 每项日志填写真实 checked_by（AI 证据复核或实际人员）；只存必要短摘和定位，不归档第三方全文。支持结论/适用条件变化递增 evidence_version，仅新增访问记录不递增。
- [x] 修订产后文章：分清立即紧急评估与当日咨询，修正严重/持续头痛、小腿红肿疼痛的紧迫性；大量出血的求助不以必须同时头晕为条件。核对共同养育页面的相关表述一致。
- [x] 修订配方奶：风险判断前置；普通情况与 CDC 额外防护分支分别写清，涉及水温、降温、产品/个体医嘱的条件不省略；原本正确的量水/加粉与储存时限保留。
- [x] 在健康安全、新生儿专题和新生儿月龄入口补充有依据的低体温提示与交叉链接。区分测量核对和立即求助，严重异常不等填表或多轮复测。
- [x] 保留全部 publish=false、needs_clinical_review；医学相关改动的 updated 采用实际完成日期；不要填写虚构 reviewer。
- [x] 在日志记录本轮编辑涉及的主张及其来源；正文 source_ids、文末书目、来源登记一致。运行根内容校验与目录导出。
- [x] 安排独立 AI 证据审阅者只读核对原文、改后正文及上述日志。解决确定错误与高风险歧义，区分尚待真实临床审校的状态；无法确认的新增医学操作不得以确定建议交付。
- [x] 保存本批逐项核对结果并提交；不为易改的文案制作逐字镜像测试。

## Task 3：展示真实来源状态（R5）

**Files:** website/app/components/SourceCards.tsx（新增）；website/app/components/{Reader,Markdown}.tsx；website/lib/{types,static-publication}.ts；website/app/globals.css；website/tests/{static-publication.test.ts,pages-artifact.test.mjs}。

**Interfaces:** SourceCards({sources: Source[], sourceIds: string[]})；Markdown 增加 sourcePresentation?: 'inline'|'cards'，缺省 inline，旧编辑预览保持工作。Reader 对静态集合采用 cards。

- [x] 增加有意义的失败反例：源卡展示 source_updated/verified_at/accessed 各自日期；缺日期显示“未记录”；历史摘要与当前全文成功能区分；未引用来源及日志内部字段不出现在页面/包中。
- [x] 运行相关静态投影测试；新建构建后运行产物测试，确认新增能力尚未出现，而不是对旧 out/ 下结论。
- [x] 实现每篇唯一来源卡，按该文章 source_ids 顺序展示完整标题、机构、地区、当前读取状态、首次查阅、最近核验、已知的原文更新日期和安全原文链接。
- [x] 保留原始 Markdown 的文末书目供 GitHub 阅读；静态渲染只将“来源与适用边界”内已识别的书目条目替换为卡片，保留该节边界文字及普通外链，不叠加第二份书目。
- [x] 正文引用仍有清楚的可点击原文/来源入口；源码中的书目 URL 与登记不一致时，由内容校验报出文章和来源 ID，不静默改历史。
- [x] 运行 npm test、npm run typecheck、全新 build:pages 和 test:pages；确认只有该篇引用来源有卡片、无私有日志/未引用来源泄漏，并检查手机长标题不溢出。提交本任务文件。

## Task 4：整理全部文章、摘要与备餐示例（R6、R7、R8）

**Files:** content/first-year/01-month-0-newborn.md 至 13-month-12.md、content/first-year/topics/*.md（现有全部 39 篇）；sources/evidence-review-2026-12-07.json；sources/source-register.yml（若新增官方来源）；scripts/content_policy.py；tests/test_content_catalog.py；docs/{content-model,website-maintenance,coverage}.md。

**Interfaces:** 输出所有 39 篇非空 summary；13 篇个性化月龄行动入口；help_heading 和 related_ids 元数据供 Task 5/6 消费。只从原始 Markdown 生成目录，不手改任一 catalog.json。

- [x] 为 39 篇逐篇写一句到两句摘要，建议 40–90 字、硬上限 300 字，包含适用情境和可完成的事；不复制标题、机构介绍或通用免责声明凑摘要。
- [x] 将根内容校验收紧为本批文章 summary 必填，并增加缺摘要、全空白、超上限反例。运行 Python 规则/集成测试，确认实际迁移完成后全库通过。
- [x] 调整 13 篇月龄顺序，移除完全重复的“本月怎么使用这页”段落；每篇保留一项贴合当月的行动。所有主要步骤及 FAQ 在“继续阅读”前，来源在末尾，保留个体差异和早产边界。
- [x] 全文检查并迁走网站制作指令；重点处理 sleep 的“给网站的展示要求”、formula-safety 的“网站应”、postpartum-parenting 的“百科网站应”，以及 development 的维护语句。将有用制作规则记录进维护指南。
- [x] 合并 crying-soothing 等专题重复记录建议；保持已经存在的安抚流程、家庭任务矩阵和安全边界，不以清稿名义删去关键行动。
- [x] 读取并登记 NHS/CDC 安全备餐原文，在 choking-prevention 内形成单一主示例表；solids-allergens、feeding、month-6/7/10 引用它。文字表达食材风险、处理方式、成品形态及能力/成人看护条件，不新增未经核实图片或急救手法。
- [x] 对方案列出的 15 个专题逐篇整理求助段，必要时把分散危险信号集中为可定位 H2；设置 help_heading 为精确且唯一的标题。不能合理设置的文章在复核记录中说明，不自动猜测。
- [x] 为 13 篇月龄设置最多 3 个当月核心专题 related_ids；month-6 固定为 feeding、solids-allergens、choking-prevention；sleep 固定为 crying-soothing、separation-and-care-transitions、reflux-and-vomiting。其他关联由编辑根据正文任务决定。
- [x] Python 结构检查：39 篇 ID 和白名单不变、39 个摘要非空、13 个月龄行动入口不是同文复制、关联引用存在、help_heading 唯一存在、书目与登记一致；不写逐字断言代替医学判断。
- [x] 安排独立中文家长教育 AI 审阅者读完改后 39 篇，检查具体性、焦虑措辞、内容顺序、制作说明残留；医学实质变动交证据审阅者交叉核对。
- [x] 解决重要发现，运行根导出、npm test、npm run typecheck、全新静态构建；确认全部仍为待专业审校。提交本批原文、规则及复核记录。

## Task 5：保留手机目录并直达求助章节（R9）

**Files:** website/lib/article-headings.ts（新增）；website/app/components/ArticleNavigation.tsx（新增）；website/app/components/{Reader,Markdown}.tsx；website/app/globals.css；website/tests/article-headings.test.ts（新增）；website/tests/pages-artifact.test.mjs。

**Interfaces:** ArticleHeading={id:string,title:string}；getArticleHeadings(body:string):ArticleHeading[]；getHelpTarget(body:string, helpHeading?:string):ArticleHeading|undefined；ArticleNavigation({headings:ArticleHeading[]})。Markdown 中保留 headings 兼容重导出，所有展示使用同一解析结果和 section-N 锚点。

- [x] 编写纯逻辑失败测试：中文 H2 顺序、H3 不占 H2 索引、章节重排后求助链接重新定位、缺省 heading 不生成空入口；重复/不存在的声明由根校验拒绝。
- [x] 在产物检查增加手机目录 details/summary 的语义、help_heading 指向实际唯一标题、所有本页裸 hash 能找到目标的反例；不依赖 JSX 文件直接在 Node 测试中加载。
- [x] 运行针对性测试，确认失败指向尚未实现的导航逻辑。
- [x] 提取共享标题解析；Reader 在文章开头对有效声明提供“何时求助 ↓”；手机使用原生可折叠目录，桌面保留现有侧栏。不为没有声明的文章虚构求助入口。
- [x] 删除窄屏完全隐藏且无替代目录的行为；保持目录键盘焦点、粘性页头滚动偏移和减少动画偏好。两套导航链接共享目标，不生成重复 H2 ID。
- [x] 在 360px、390px 和桌面检查正文、表格及来源卡无横向溢出；手机从开头一步跳到求助段，键盘可展开目录并跳转。检查 15 篇的实际声明及记录的例外。
- [x] 运行 npm test、npm run typecheck、全新静态构建和 test:pages；保存实看结果并提交。

## Task 6：按阅读任务推荐并补上邻月（R10）

**Files:** website/lib/related-articles.ts（新增）；website/tests/related-articles.test.ts（新增）；website/app/components/Reader.tsx；website/tests/pages-artifact.test.mjs。

**Interfaces:** getRelatedArticles(current:Article, publicArticles:Article[], limit=3):Article[]；getAdjacentMonthlyGuides(current:Article, publicArticles:Article[]):{previous?:Article,next?:Article}。输入 publicArticles 必须来自已筛选公开目录，不接触全量草稿集。

- [x] 编写失败测试：人工顺序优先；自身/重复/归档/不公开项排除；白名单已公开但 publish=false 的待审校资料仍可推荐，不可再次按正式发布开关过滤；不足时主主题、具体标签、月龄重合、ID 稳定排序；仅共享 safety/health/monthly-guide 不构成推荐资格。
- [x] 固定真实数据用例：month-6 的三个核心专题和 month-5/month-7；sleep 的三个指定专题。打乱 catalog 顺序后结果不变。
- [x] 测试 month-0 无上月、month-12 无下月；缺 month-5 时不能自动跳 month-4；常规专题自动补足不把月龄指南当普通推荐。
- [x] 运行 node --experimental-strip-types --test tests/related-articles.test.ts，确认新反例先失败。
- [x] 实现人工 related_ids 先取、规则补足的纯选择；规则排序使用主主题是否一致、非泛标签重合数、月龄是否重合和 ID 字典序，不依赖原数组位置。
- [x] Reader 将月龄的“上一月/下一月”与“当月核心专题”分开显示；普通专题展示最多 3 篇。少于 3 个有效结果时如实少显示，不拿无关文章凑数。
- [x] 运行针对性测试、完整 npm test、typecheck 和新构建产物检查；直开、刷新、邻月跳转和所有推荐链接均有效。提交本任务文件。

## Task 7：统一验收、独立复核与交付

**Files:** .github/workflows/pages.yml；docs/{content-model,website-maintenance,coverage}.md；docs/superpowers/reviews/2026-12-07-content-quality-verification.md（新增）；本计划执行记录。只有生成流程更新 data/catalog.json；如仓库跟踪网站快照目录，其副本也由导出流程生成，禁止手工同步正文。

**Interfaces:** 消费三批提交、原始内容、实际核验日志和最新构建；产出 R1–R10 覆盖表、检查证据、独立复核结论与可审阅的最终差异。

- [x] 更新编辑指南：摘要、求助标题、人工关联、来源状态/版本、日期含义、真实临床记录、正文变化如何撤回审校；删去 coverage 中已经过时的网站未上线表述，保留真实临床缺口。
- [x] 更新 CI：根目录运行 Python 内容单元/集成检查，再根导出；website 中保留现有测试、类型、场景导出、最终生产导出与产物验证。只有 main 的既有部署路径可发布。
- [x] 从干净输出生成并验证（PowerShell 在 website/ 先设置 $env:PAGES_CATALOG_PATH='../data/catalog.json'）：

~~~text
python -m unittest discover -s tests -p "test_*.py"        # 完整仓库根目录
python scripts/build_catalog.py                         # 完整仓库根目录
npm test                                                # website/
npm run typecheck                                        # website/
node --experimental-strip-types scripts/check-pages-scenarios.mjs
npm run build:pages
npm run test:pages
~~~

- [x] 期望：全部命令退出 0；所有原有及新增测试通过；场景导出后最后一次 build:pages 使用真实目录恢复生产产物，不能把测试“已审校”夹具当最终网站。
- [x] 核对新 out/：39 篇实际可读 HTML；所有预期白名单文章存在、未来草稿与归档排除；无后台/API/数据库/私有核验日志；未引用来源不打包；每篇审校标签与真实记录相符；CSS 无外部字体导入。
- [x] 检查客户端包不含 node:crypto、node:fs 或审校日志内部记录。新增指纹方法只存在于构建侧，浏览器只运行纯判断。
- [x] 逐项填写 R1–R10 验收表，并记录 39 篇摘要、13 个月龄入口、5 条摘要来源处理结果、15 篇求助入口盘点及例外、固定推荐结果。
- [x] 安排新鲜独立审阅：证据审阅者复核所有本轮医学实质改写；中文教育审阅者确认 39 篇覆盖；代码审阅者检查整批差异及公开/审校边界。记录实际范围与未核实事项，不把测试成功解释成医学认证。
- [x] 只修复发现的确定问题；有新变更时重跑受影响检查，随后完整回归一次。未解决的高风险错误不能以“全部完成”交付。
- [x] 对比最新 main 与实施基线，保留并整合并发修改；按文件审查最终差异。记录三个批次及最终检查提交，保留先前已验证发布 SHA 作为回退起点，不强推、不清理用户已有工作。
- [x] 本轮规划交付不触发上线。后续用户确认实施后，按已有效的授权处理源码提交/发布；不得重复索取已经给出的授权，也不得把本计划文档写成已发布证明。实际发布须以 Linux 检查、部署结果及在线访问为证据。

## 覆盖与退出条件

| 要求 | 实现任务 | 核验 |
|---|---|---|
| R1 产后紧迫程度 | 2 | 官方段落与改写对照、独立证据复核 |
| R2 高风险冲奶分支 | 2 | 适用人群/地域/产品条件完整、原有正确规则保留 |
| R3 低体温与求助 | 2、4、5 | 医学来源、正文顺序、手机可达性 |
| R4 真实审校记录 | 1、7 | 缺字段/失效指纹拒绝、旧数据不获完成标记 |
| R5 来源核实与展示 | 1、2、3 | 5 条处理结果、历史不抹去、来源卡与公开投影 |
| R6 制作说明清理 | 4 | 39 篇逐篇编辑复核 |
| R7 摘要与月龄行动 | 4 | 39 个独立摘要、13 个行动入口及阅读顺序 |
| R8 备餐示例 | 4 | 单一主表、官方依据、跨页复用 |
| R9 手机目录与直达 | 1、4、5 | 元数据/锚点校验、360/390px 和键盘实看 |
| R10 相关推荐 | 1、4、6 | 固定用例、乱序稳定、公开范围和邻月边界 |

完成定义是 10 项均有产物和验证记录、用户可审阅具体差异。真实临床人员审校仍未发生时，所有相关状态继续如实显示待专业审校；这不阻止完成本次有依据的内容修订与网站改进。

## 计划自检与执行记录

- 方案 R1–R10 已映射到任务及验收；实施与本地验收已完成，尚未合并或发布。本节前述步骤为原计划，以下记录为实际执行结果。
- 已检查 Python/Node 字段与指纹协议一致，浏览器/构建依赖边界明确；固定中文夹具的摘要值已由标准 SHA-256 计算核对。
- 新增结构校验与行为测试用于保护真实约束；文案改写采用来源对照和独立阅读，不以逐字镜像测试代替审阅。
- 完整方案已由一位新鲜独立可实施性审阅者检查，反馈“没有重要遗漏”；其提出的源码落点、旧测试夹具和 15 篇标题差异均纳入本计划。
- 执行开始后在此逐任务追加实际结果、失败原因、修复、提交和未完成事项，不能提前勾选任务。

### 2026-12-07 实施结果

Task 0–7 已完成。实际提交、24 项根测试、74 项网站测试、类型检查、四种场景各 8 项及最终生产 8 项检查，独立证据/中文/代码审阅、360/390/1536px 实看及裁定，详见 [完整验收记录](../reviews/2026-12-07-content-quality-verification.md)。

交付时真实 39 篇、13 个月龄行动、16 个求助入口、59 条登记/57 条公开引用；全部仍为待专业审校且 publish=false。main 重新核对为原基线，无并发修改需要整合。交付先建立独立审阅分支/PR；实际合并、Linux Checks 和部署状态以 GitHub 记录为准。
