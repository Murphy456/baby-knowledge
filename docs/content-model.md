# 百科内容模型

## 文件分工

- `content/first-year/`：月龄页和阅读总览。
- `content/first-year/topics/`：独立主题正文。
- `sources/source-register.yml`：页级来源登记，当前采用 JSON（有效 YAML）。
- `data/catalog.json`：从正文生成的机器可读目录，禁止手工修改。
- `scripts/build_catalog.py`：校验与导出。
- `docs/coverage.md`：覆盖边界与待办。

## 必需字段

| 字段 | 用途 |
|---|---|
| id | 稳定标识，用于页面路由或关联 |
| title | 中文标题 |
| language | zh-CN |
| age_months | 月龄区间 [起始, 结束)，如 [2,3) 表示满2未满3个月 |
| tags | 主题筛选 |
| source_ids | 与来源登记关联 |
| content_type | original_synthesis，明确不是第三方全文 |
| review_status | needs_clinical_review / reviewed |
| publish | 布尔值，只有审校通过后才可 true |
| updated | 本库最近更新日期，不等于原站更新时间 |

主题页的 [0,12) 表示未满一岁；含一岁衔接的主题使用 [0,13)。文章日期与来源 accessed 分别维护。

## 网站消费方式

运行导出脚本后，从 catalog 读取文章元数据和 Markdown 正文。页面可按月龄与 tags 筛选，检索可使用 search_text；静态公开范围由显式白名单与完整专业审校发布规则共同决定；归档始终排除。新增草稿不因合并就默认公开。

正文中的 `[cdc-...]`、`[nhs-...]` 等是来源标识，不是数字脚注；当前文末已提供可点击原文。后续网站可用来源表将标识渲染成可点击证据卡。

## 发布审校

1. 核对来源页面能否支持相邻结论及适用人群。
2. 补充儿科审校者、日期、需要复核的建议。
3. 核实所在地医疗与营养差异。
4. 校验链接和交叉引用，检查危险信息是否显著。
5. 审校通过才更改 reviewed 与 publish，保留变更记录。

批量全文抓取不属于导出脚本功能。不会自动访问来源或绕过网站限制。


## 2026-12-07 审校完整性规则

正式专业审校需要 reviewer、reviewer_qualification、reviewed_at（真实日期）、review_scope=full_article 与 reviewed_content_sha256。Python 和静态 Node 构建独立重算 content_sha256，覆盖正文、摘要、适用月龄、标签、来源 ID/URL/地区/证据版本、人工关联和求助标题。指纹不一致须先撤回为 needs_clinical_review、publish=false；AI 复核记录不能代替临床审校。来源的 evidence_version 默认 1，支持结论或适用条件变化时递增。相关字段与跨语言固定夹具见 tests/fixtures/review-fingerprints.json。

## 摘要、导航与来源核验

summary 是必填的独立家长摘要，最多300字。related_ids 最多三条且有序；help_heading 精确指向本篇唯一二级标题。临床完成记录的 reviewer_qualification 为真实专业资格说明，review_scope 必须为 full_article；实际资格与审校行为仍由可追溯人工流程保证。网页读取或 AI 审阅不能代替临床签名。

来源的 accessed 保留原查阅日期；original_retrieval_status 保留首次检索状态，verified_at/verification_method 记录最近实际全文核验；source_updated 只有来源明确提供时填写。evidence_version 在支持结论/适用范围变更时递增；URL/地区/版本进入文章审校指纹。构建脚本同时生成根目录目录和 website/data 快照，禁止手工编辑两份生成数据。
