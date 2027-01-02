# 开心 · xkx121029 — 个人主页

> 把想法，从 0 整到开源。  
> happy～ happy～ happy～

![主页预览](assets/og-cover.png)

在线地址：<https://xkx121029.github.io/xkx121029/>（GitHub Pages，`xkx121029/xkx121029` 仓库的 `gh-pages` 分支）  
备用预览（WorkBuddy 托管）：<https://wbapp-sjcn6larsu4stwxcfuji6r.app.workbuddy.cc/?sharecode=GEJNYHTGSF>

这是给 [@xkx121029](https://github.com/xkx121029) 的个人主页：纯静态 HTML / CSS / JS，零框架、零构建，页面运行时不请求任何外部接口，字体和头像都放在本地，打开就能用。项目数据由 GitHub Actions 定时从 GitHub API 拉取更新。对，这个页面本身也是和 AI 一起整的。

## 有什么好玩的

- **会互动的吉祥物**：首页的小猪会跟着鼠标轻微移动，戳一下会跳起来、换一句口头禅、撒彩纸，并把「今日开心值 +1」记在浏览器本地；4 秒内连戳 5 下会触发「happy 超载」彩蛋。
- **AI coding 搭档**：整站把开发方式写明白了——想法由开心定，代码和 AI coding 一起写；首屏、关于页、终端自我介绍和「一个 happy 项目的诞生」五步流水线都保持一致，不再出现「全手搓 / 全是从 0 写的」这类说法。
- **Agentic 栈**：单独一屏，把 15 个相关项目按「感知与入口 → 运行时与记忆 → 工具与工作区 → 模型与渠道 → 执行与环境」五层排开；底部按钮可一键跳到项目宇宙并筛出 Agentic 分类。
- **项目宇宙**：全部公开项目自动收录，支持按方向筛选（Agentic & AI、自托管 & 基建、Android、桌面、3D & 小游戏、Web & 创意）、关键词搜索（按 `/` 快速聚焦、命中词高亮）、排序（默认 / ★ 最多 / 最近更新）、`手气不错` 随机抽一个项目、分批加载更多。
- **细节体验**：滚动后右下角出现带进度环的回到顶部按钮；页脚有「去 GitHub 点个 Star」CTA；自带 1200×630 分享封面 `assets/og-cover.png`。
- **现在在忙**：Phtomt 和 HappyClaw 两张主推卡片，手机里的 AI 点单流程会在卡片进入视口时自动「跑」一遍。
- **工具箱乱炖**：技能条、终端自我介绍、会立正的 tech 贴纸墙、自托管套餐清单。
- **关于 & 一个 happy 项目的诞生**：拍立得头像、金句引用、五步流水线（第 2 步就是「拉上 AI coding 先跑通」）。
- **灵感扭蛋机**：摇一个话题，一键带着话题去 GitHub 开 Issue。
- **隐藏彩蛋**：在页面任意非输入区域敲 `happy`，会有 happy 雨落下来。
- **响应式 & 无障碍**：适配 320px 到 1440px+；支持键盘操作、`prefers-reduced-motion`、可见焦点和语义化结构。

## 文件结构

```text
.
├── index.html          # 页面结构与文案
├── styles.css          # 全部样式、配色、动画、响应式
├── data.js             # 项目数据（profile + 分类 + 仓库；动态字段自动更新）
├── app.js              # 筛选/搜索/抽签/扭蛋/吉祥物/彩蛋等交互
├── scripts/
│   └── update-data.mjs # 从 GitHub API 拉取数据并更新 data.js
├── assets/
│   ├── avatar.png      # 透明底头像（512×512）
│   ├── avatar-128.png  # 导航/favicon 用小头像
│   ├── og-cover.png    # 1200×630 社交分享封面
│   └── fonts/          # 本地字体与 OFL 授权文件
├── .nojekyll           # GitHub Pages 用
└── README.md
```

定时工作流 `.github/workflows/update-data.yml` 不在 `gh-pages`，而是放在 `main` 分支（GitHub Actions 只从默认分支读取定时工作流）。

## 本地预览

直接双击 `index.html` 也能看；想完全模拟线上环境，建议起一个本地静态服务器：

```bash
cd 这个目录
python -m http.server 8080
# 打开 http://localhost:8080
```

## 自动更新（GitHub Actions）

`.github/workflows/update-data.yml` 每天北京时间 03:23（UTC 19:23）自动运行，也可以在仓库的 `Actions → Update GitHub data → Run workflow` 手动触发。

`scripts/update-data.mjs` 会调用 GitHub API 并更新 `data.js`（以及 `index.html` 里的静态兜底数字）：

- 更新 `profile`：公开仓库数、stars 总数、fork 数、followers、数据日期 `asOf`；
- 更新每个已有仓库的 `stars`、`pushed`、`created`、`language`、`langColor`、`url`、`homepage`，并按仓库 `id` 识别改名；
- 自动追加新仓库：简介、分类、标签按名称/描述/语言猜一个初始值，徽章标记为「新坑」；
- 自动移除已删除或转为私有的仓库；
- 保留人工维护的 `desc`、`category`、`tags`、`badge`、`rank` 和分类配置。

主页上的项目数、stars、fork 数、数据日期、按钮文案等都在运行时从 `data.js` 读取；脚本也会同步更新 `index.html` 里的静态兜底数字，保证无 JS 或直接查看源码时也一致。首次运行会为每个仓库补上稳定的 `id` 字段。

新仓库自动归类只是兜底；想让它进入 Agentic 栈，或调整描述、分类、排序，直接改 `data.js` 和 `index.html` 里的 `.agentic-stack` 即可。

本地手动跑一次：

```bash
node scripts/update-data.mjs
```

有 `GITHUB_TOKEN` 时请求上限更高；脚本也支持 `GITHUB_USER`（默认 `xkx121029`）和 `GITHUB_API_BASE` 环境变量：

```bash
GITHUB_TOKEN=xxx node scripts/update-data.mjs
```

工作流在 `main` 分支，运行时会检出 `gh-pages` 分支、执行 `scripts/update-data.mjs`，再由 `github-actions[bot]` 把 `data.js` 与 `index.html` 的更新提交回 `gh-pages`，GitHub Pages 随即自动重新发布。如果推送失败，请到仓库 `Settings → Actions → General → Workflow permissions` 确认允许 `Read and write permissions`（工作流里已声明 `permissions: contents: write`）。

## 部署在 GitHub Pages

主页放在 `xkx121029/xkx121029` 仓库的 `gh-pages` 分支根目录，访问地址：<https://xkx121029.github.io/xkx121029/>。

- `gh-pages` 分支：站点本体（`index.html`、`styles.css`、`app.js`、`data.js`、`assets/`、`scripts/update-data.mjs`、`.nojekyll`）。
- `main` 分支：Profile README 等原有内容，以及定时更新工作流 `.github/workflows/update-data.yml`。

本目录的 Git 仓库已经整理好两个分支并指向 `xkx121029/xkx121029`，推送即可：

```bash
git push origin main gh-pages
```

仓库 `Settings → Pages` 的 Source 保持 `Deploy from a branch` → `gh-pages` / `(root)` 即可。

> 旧版深色主页仍保留在 `gh-pages` 的历史提交 `2d7d547` 里，需要时可以恢复。  
> 本站没有后端、没有统计脚本，也不依赖任何 CDN；用 Cloudflare Pages / Vercel / Netlify 时构建命令留空、输出目录填根目录也能直接部署。

## 以后怎么改

| 想改什么 | 改哪里 |
| --- | --- |
| 项目列表、描述、stars、分类 | `data.js`（stars 等动态字段由 GitHub Actions 自动更新；描述、分类、标签、排序等人工字段自行维护） |
| Agentic 栈的分层、说明和对应项目 | `index.html` 里的 `.agentic-stack`（改层名/描述/链接即可） |
| 标题、简介、各区块文案 | `index.html` |
| 主色、圆角、字体、阴影 | `styles.css` 顶部 `:root` 变量 |
| 吉祥物口头禅、今日开心值 | `app.js` 里的 `HAPPY_LINES` |
| AI coding 相关文案（首屏、关于、终端、流程） | `index.html` 搜索 `AI coding`，逐处按需调整 |
| 扭蛋机话题 | `app.js` 里的 `gachaTopics` |
| 彩蛋触发词 / 掉落文字 | `app.js` 里的 `happyRain()`（关键词是 `happy`） |
| 头像 | 替换 `assets/avatar.png`（512×512，透明底）和 `assets/avatar-128.png` |
| 分享封面（1200×630） | 替换 `assets/og-cover.png`；部署后如需绝对地址，把 `index.html` 里的 `og:image` / `twitter:image` 改成完整 URL |
| 技术栈贴纸 | `index.html` 的 `.tech-cloud`，颜色和角度写在行内 `--c` / `--r` |

stars、仓库数量等动态字段不用手动改；描述、分类、标签、排序等人工字段在 `data.js` 里维护，`scripts/update-data.mjs` 会保留它们。

## 数据与素材

- 项目与个人信息来自 GitHub 公开资料，由 GitHub Actions 每日自动拉取更新（数据日期见 `data.js` 里的 `profile.asOf`）；其中 15 个归入 Agentic 栈；坐标大连。
- 头像是账号当前 GitHub 头像，已做去白底与居中处理，仅用于本站展示。
- 字体：
  - **得意黑 Smiley Sans** © atelierAnchor，SIL Open Font License 1.1（`assets/fonts/OFL-SmileySans.txt`）
  - **Space Grotesk** © The Space Grotesk Project Authors，SIL Open Font License 1.1（`assets/fonts/OFL-SpaceGrotesk.txt`）

---

build · ship · repeat · 记得开心。
