# Aaron 的学习笔记

一个用 Markdown 驱动的个人学习笔记博客。页面由 Node.js 在 GitHub Actions 中自动构建，并发布到 GitHub Pages。

**在线地址：** <https://aaron97l.github.io/>

![博客首页预览](./docs/preview.png)

## 特点

- 在 `notes/` 目录里新建一个 Markdown 文件，提交后自动发布；
- 支持标题、标签、摘要、置顶、草稿、任务清单、代码高亮和表格；
- 自动生成文章目录、阅读进度、上下篇导航、标签页、RSS 和站点地图；
- 支持把完整 HTML 作为独立笔记页面发布，保留交互图表和原始目录；
- 支持站内搜索和标签筛选；
- 内置浅色 / 深色主题，适配手机和桌面端；
- 不需要数据库或服务器，全部内容都在 Git 仓库里。

## 如何添加一篇新笔记

### 方式一：直接在 GitHub 网页上添加（推荐）

1. 打开仓库中的 [`notes/`](https://github.com/aaron97l/aaron97l.github.io/tree/main/notes) 目录；
2. 点击 **Add file → Create new file**；
3. 文件名建议使用 `YYYY-MM-DD-英文或拼音标题.md`，例如 `2026-12-20-linear-algebra.md`；
4. 粘贴下面的模板并修改内容；
5. 点击 **Commit changes**。GitHub Actions 会自动重新构建，大约 1–2 分钟后刷新博客即可看到。

```markdown
---
title: 笔记标题
date: 2026-12-20
tags: [学习方法, 数学]
summary: 用一两句话概括这篇笔记。
---

## 从哪里开始

正文从二级标题开始。页面会自动把 front matter 里的 title 显示为文章标题。

## 正文

在这里写你的笔记。
```

> 小提示：`date` 建议写成 `YYYY-MM-DD`。`tags` 可以写成 `[标签一, 标签二]`，也可以写成 `标签一, 标签二`。`pinned: true` 可以让笔记排在列表前面，`draft: true` 会让笔记暂时不发布。

### 方式二：在本地写，再推送

```bash
npm install
npm run new -- "线性代数：矩阵与变换"
```

这会在 `notes/` 目录创建一个带 front matter 的 Markdown 文件。写完后提交并推送到 GitHub 即可。

本地预览：

```bash
npm run dev
```

打开 <http://127.0.0.1:4173/>。`npm run dev` 会先构建一次站点，然后启动本地预览服务。

> 图片可以放在 `public/images/` 目录中，并在笔记里写成 `![图片说明](/images/example.png)`。如果直接通过 GitHub 网页上传图片，GitHub 自动生成的图片链接同样可以使用。

### 完整保留交互式 HTML

普通的 HTML 转 Markdown 会丢失图表、公式排版和交互控件。遇到需要原样保留的教程时，可以把它作为完整 HTML 笔记发布：

1. 把原始 HTML 文件放到 `content/raw/`，例如 `content/raw/transformer-tutorial.html`；
2. 在 `notes/` 新建一个 Markdown 文件，只写 front matter，并用 `rawHtml` 指向该文件：

```markdown
---
title: "完整 HTML 笔记标题"
date: 2026-12-20
tags: [交互教程, Transformer]
summary: "用一两句话概括这篇笔记。"
readingTime: 45
rawHtml: "content/raw/transformer-tutorial.html"
---
```

构建时这篇笔记会直接使用原始 HTML 作为页面，不再套用博客模板，因此原始目录、SVG 图表、MathJax 公式、按钮和滑块等交互控件都会保留。

## 配置站点

站点标题、简介、作者、GitHub 用户名、首页文案等都集中在 [`site.config.mjs`](./site.config.mjs) 中。修改后提交即可。

部署时不需要手动填写仓库路径：

- 仓库名为 `aaron97l.github.io` 时，站点自动部署在根路径；
- 仓库名是其他名称时，站点会自动识别为 `/<仓库名>/` 子路径；
- 页面内的站内链接会自动加上对应前缀。

## 项目结构

```text
.
├── .github/workflows/deploy.yml   # GitHub Actions 自动部署
├── notes/                         # 学习笔记（Markdown）
│   ├── _template.md               # 模板文件，不会被发布
│   └── 2026-12-16-welcome.md      # 示例笔记
├── content/about.md               # 关于页正文
├── content/raw/                   # 原样发布的完整 HTML 页面
├── public/                        # 静态资源（favicon、图片等）
├── scripts/
│   ├── build.mjs                  # 构建脚本
│   ├── markdown.mjs               # Markdown 渲染与链接处理
│   ├── templates.mjs              # 页面模板
│   ├── new-note.mjs               # 新建笔记命令
│   └── serve.mjs                  # 本地预览服务
├── src/
│   ├── client/main.js             # 浏览器端交互
│   └── styles/main.css            # 站点样式
├── site.config.mjs                # 站点配置
└── package.json
```

## 可用命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 构建并启动本地预览 |
| `npm run build` | 只构建站点到 `dist/` |
| `npm run preview` | 预览已经构建好的 `dist/` |
| `npm run new -- "标题"` | 新建一篇笔记 |

## 部署说明

仓库已经配置好 GitHub Pages 的 Actions 部署流程：

1. 推送到 `main` 分支，或手动运行 workflow；
2. GitHub Actions 安装依赖、构建站点；
3. 构建产物 `dist/` 自动部署到 GitHub Pages。

不需要提交 `dist/` 目录，它每次都会重新生成。
