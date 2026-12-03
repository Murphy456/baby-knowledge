# 养育知间 · GitHub Pages 静态知识站

保留原创品牌和现有阅读风格。支持月龄、主题与正文搜索，每篇文章生成独立 HTML，保留目录、来源和相关文章。

- [正式网站](https://murphy456.github.io/baby-knowledge/)
- [多人协作维护指南](../docs/website-maintenance.md)
- 内容源：根目录 content/**/*.md 与 sources/source-register.yml。
- 公开白名单：static-site/publication.json 的 collectionIds。
- 当前 39 篇是待专业审校资料；原始 publish/review_status 不因展示而升级。新增草稿须显式加入白名单，已审校且 publish=true 的资料也可公开，archived=true 始终排除。

网站没有运行时后台、API、数据库或密码。使用 GitHub 编辑、提出修改、审核合并；访客可直接阅读。旧服务端代码仅保留回溯，其旧说明见 docs/legacy-server-deployment.md，静态发布不运行这些功能。

## 本地运行

需要 Node.js 24。先在仓库根目录运行 python scripts/build_catalog.py，然后进入 website/：

```sh
npm ci
npm test
npm run typecheck
PAGES_CATALOG_PATH=../data/catalog.json npm run build:pages
npm run test:pages
npm run preview:pages
```

PowerShell 可先设置 $env:PAGES_CATALOG_PATH='../data/catalog.json'。单独使用网站快照时，不设置变量会读取 data/catalog.json；正式 CI 总是从根目录源文件重新生成。

预览：http://127.0.0.1:3042/baby-knowledge/。静态输出：out/。只向静态服务器上传 out/，不要上传源码或 .sites-runtime/。

## 构建边界

scripts/build-pages.mjs 在构建时筛选公开数据，以 Vite 浏览器入口和只在构建时使用的 React 渲染器生成逐页 HTML。不复制 public/ 或服务器文件；浏览器只获得公开文章和其引用来源。资源及文章链接适配 /baby-knowledge/，未知文章返回 404。

仓库根目录 .github/workflows/pages.yml 在 PR 中校验，在 main 发布。不需要个人令牌、数据库或 OAuth 密钥。
