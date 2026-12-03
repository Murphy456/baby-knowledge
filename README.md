# baby-knowledge

面向中文婴儿养育百科的知识内容仓库，首期覆盖 0–12 个月及一岁衔接。以公开权威来源的原创中文综合整理为基础，支持月龄导航、专题阅读和后续网站数据导入。

## 阅读入口

- [首年知识导航](content/first-year/00-overview.md)
- [完整文章索引：39 篇](docs/article-index.md)
- [新生儿](content/first-year/01-month-0-newborn.md)
- [喂养](content/first-year/topics/feeding.md) · [睡眠](content/first-year/topics/sleep.md) · [健康与安全](content/first-year/topics/health-and-safety.md)
- [2026 年中国大陆保健与接种条目](content/first-year/topics/checkups-and-vaccines.md)
- [覆盖与缺口](docs/coverage.md) · [内容模型](docs/content-model.md) · [来源登记](sources/source-register.yml)

## 2026-10-25 更新

- 充实全部原有 24 篇正文，包括 13 篇月龄页和 11 篇专题。
- 新增 15 篇专题：生长曲线、早产矫正年龄、视听检查、出牙刷牙、皮肤尿布区、反流、便秘、腹泻脱水、咳嗽呼吸、居家出行、产后恢复、哺乳困难、用品卫生、分离照护、保健接种。
- 新增 30 条来源登记，包含 CDC、AAP、NHS、NHTSA 与中国国家疾控局；原母乳保存来源也重新查阅。
- 将家庭执行示例与医学结论区分，每页提供来源标识及链接。
- 更新机器可读目录与检索文本；每篇保持 publish=false、needs_clinical_review。

## 网站导入

Markdown 为主内容，JSON front matter 是有效 YAML。执行：

```sh
python scripts/build_catalog.py
```

输出 `data/catalog.json`，包含元数据、正文与检索文本。公开范围由网站白名单控制；已获所有者批准的待审校资料可带明确状态展示，新增草稿不会自动公开。正式审校发布仍须 reviewed 和 publish=true。

## 来源与边界

本次按本库索引使用互联网公开资料整理，不是 What to Expect 全量归档。该站 First Year 目录与正文获取仍有缺口，见[记录](sources/what-to-expect.md)。不批量复制第三方全文或图片，不将未经读取的来源标成正文证据。

中国大陆接种条目记录已核实的 2026 年政策信息；完整个体接种、诊疗和营养方案仍由当地专业人员评估。现有内容是知识初稿，尚未经临床审校。所有者于 2026-12-03 批准公开原仓库及现有 39 篇待审校资料，网站会明确标注。

## GitHub Pages 静态网站

[打开养育知间](https://murphy456.github.io/baby-knowledge/) · [协作维护指南](docs/website-maintenance.md) · [网站源码](website/README.md)

保留月龄与专题浏览、正文搜索、独立文章页、目录和来源引用。网站由 GitHub Pages 提供，不需要服务器或数据库。通过文章页的“在 GitHub 编辑本页”提交 Pull Request，检查和审核合并后自动更新。

现有 39 篇以待专业审校状态公开，原始 publish=false 等字段保持不变。新增草稿须在 website/static-site/publication.json 的 collectionIds 中显式加入，才作为待审校资料展示；归档文章排除。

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

产物为 website/out/。GitHub Actions 的 GitHub Pages 工作流负责构建、校验与发布；Settings → Pages 选择 GitHub Actions。PR 只校验，main 才部署。

此前服务端版本保留用于回溯，本次使用 GitHub 内容协作，不继续配置 Railway、Render、Turso 或网页后台。原始知识和来源文件均保留。
