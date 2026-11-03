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

输出 `data/catalog.json`，包含元数据、正文与检索文本。公开构建应只包含专业审校通过并显式发布的文章，不能用“能导出”代替内容审核。

## 来源与边界

本次按本库索引使用互联网公开资料整理，不是 What to Expect 全量归档。该站 First Year 目录与正文获取仍有缺口，见[记录](sources/what-to-expect.md)。不批量复制第三方全文或图片，不将未经读取的来源标成正文证据。

中国大陆接种条目记录已核实的 2026 年政策信息；完整个体接种、诊疗和营养方案仍由当地专业人员评估。所有内容是知识初稿，尚未经临床审校，仓库保持私密。

## 网站与协作后台

完整网站源码位于 [website/](website/README.md)，包含月龄与专题浏览、检索、文章阅读，以及多人编辑、审核发布、来源维护、成员权限、修改记录和备份。

```sh
cd website
npm ci
npm test
npm run typecheck
npm run build
```

网站支持两种运行环境：Sites（Cloudflare Workers / D1 / ChatGPT 登录），以及独立 Node.js 24（Next.js / SQLite 持久卷 / 邮箱密码登录）。独立版已提供 Dockerfile、Railway 配置和自动检查，部署步骤见 [website/README.md](website/README.md)。初版 Sites 地址遇到 Cloudflare 访问拦截；Railway 正式部署仍需完成账户套餐和持久卷配置，尚未确认上线。GitHub Pages 无法运行这套服务端后台。

原始资料仍保留在本仓库原目录。网站的初始导入数据保持未发布、待专业审校；后台维护后的内容存于数据库，GitHub 更新不会覆盖后台修改。
