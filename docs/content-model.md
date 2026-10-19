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

运行导出脚本后，从 catalog 读取文章元数据和 Markdown 正文。页面可按月龄与 tags 筛选，检索可使用 search_text；部署前筛选 `publish=true AND review_status=reviewed`。不要为填充页面把草稿默认开放。

正文中的 `[cdc-...]`、`[nhs-...]` 等是来源标识，不是数字脚注；当前文末已提供可点击原文。后续网站可用来源表将标识渲染成可点击证据卡。

## 发布审校

1. 核对来源页面能否支持相邻结论及适用人群。
2. 补充儿科审校者、日期、需要复核的建议。
3. 核实所在地医疗与营养差异。
4. 校验链接和交叉引用，检查危险信息是否显著。
5. 审校通过才更改 reviewed 与 publish，保留变更记录。

批量全文抓取不属于导出脚本功能。不会自动访问来源或绕过网站限制。

