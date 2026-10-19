# baby-knowledge

面向中文婴儿养育百科的知识内容仓库。首期范围为 0–12 个月，以可追溯的原创综合整理为基础，后续支持月龄导航、主题检索与逐条审校。

## 从这里开始

- [首年阅读导航](content/first-year/00-overview.md)
- [新生儿详细页](content/first-year/01-month-0-newborn.md)
- [喂养总览](content/first-year/topics/feeding.md)
- [睡眠](content/first-year/topics/sleep.md)
- [健康与安全](content/first-year/topics/health-and-safety.md)
- [内容覆盖与缺口](docs/coverage.md)
- [网站内容模型与导出方式](docs/content-model.md)
- [来源登记](sources/source-register.yml)
- [What to Expect 获取状态](sources/what-to-expect.md)

## 当前完成情况

已把原 13 个月龄页、5 个专题占位页全部替换为正文，并新增 6 个细分专题，共 24 篇内容正文。每篇有来源、适用月龄和审核状态，原有文件路径保留。总览作为导航页单独维护。

**重要的进度边界：** What to Expect First Year 本次未成功读取，尚未完成该站文章清单、全量采集或逐篇整理。当前正文以 CDC、AAP、NHS 可核实资料补充，不能署为 What to Expect 原文摘要或完整翻译。来源缺口公开记录，不虚构阅读状态。

## 可读与可开发

Markdown 是内容主文件，JSON front matter 是有效 YAML，可用常见 Markdown 管线解析。运行：

```sh
python scripts/build_catalog.py
```

生成 `data/catalog.json`，包含元数据、来源标识、正文与检索文本。此文件供网站原型、站内搜索和内容管理导入，不代表已获准公开发布。

所有文章目前均为 `review_status: needs_clinical_review`、`publish: false`。公开构建应仅包含经审校并显式发布的文章；仓库仍保持私密。

## 编辑原则

采用原创综合表达，保留来源与地区边界，不批量复制第三方全文或图片。医学关键结论与普通家庭操作建议分开；个人病历、家庭记录和儿童身份信息不入库。本仓库不替代医疗建议，也不宣称已完成临床审校。

