# 会话交接：manuscript-archive

> 整理日期：2026-11-21。用于在同一工作目录的新会话中继续项目工作。

## 1. 项目概况

- 工作目录：`D:\Github\easy-web`
- GitHub 仓库：`ENyerere/manuscript-archive`
- 主站：`https://yshenyi.ink`
- GitHub Pages：`https://enyerere.github.io/manuscript-archive/`
- 阿里云服务器：`123.56.44.30`，Caddy 托管 `/var/www/blog`
- 技术栈：React 18、TypeScript、Vite、Tailwind CSS、React Router、Zustand；Markdown 在构建期转换为 HTML，使用 Vitest 测试。
- 常用命令：`npm run dev`、`npm test`、`npm run build`
- 主要文档：`README.md`、`docs/PRODUCT.md`、`docs/DESIGN.md`

## 2. 本会话已完成的主要工作

### 设计与交互

- 从原卡片式博客逐步改成单色、手稿档案风格。
- 修复页头间距、返回按钮位置、滚动抖动、文章加载闪屏等问题。
- 移动端完成 Safari 主题切换降级、阅读进度 `scaleX`、全屏索引页替代抽屉及关闭动画。
- 保留 Lenis 桌面阻尼滚动、rough-notation 手绘下划线、克制的 BlurFade / TextAnimate 效果。
- 不合适的 OpenDesign、Kimi 招聘页效果和首页 BlurFade 实验均已回退，不要误当成待完成需求。

### 内容与功能

- 增加或完善标签、系列、归档、全文检索、RSS / XSL、代码复制、图片懒加载、文章版本历史、SEO / OG、静态页面生成。
- 个人资料已匿名化为「小峄热心市民」；保留头像和公开邮箱。
- 关于页展示策展项目、GitHub 语言统计与贡献热力图。
- 用户明确表示评论系统目前没有必要，不要将其重新列为既定需求。

### 性能与构建

- 完成构建期 Markdown、字体与依赖精简、头像 WebP、核心路由随主包加载、正文按需加载与预取、chunk 失效自动刷新。
- 部署前运行单元测试；静态页和 GitHub Pages 子路径部署均已处理。

## 3. 最近一次完整故障处理：GitHub 热力图消失

### 已确认的原因

- 不是 GitHub 页面 HTML 改版。当时真实 GitHub 页面仍能解析出 369 天数据。
- 线上同时出现贡献为 `null`、项目元数据为空、语言数据走兜底，直接原因是 CI 构建期 GitHub 请求失败后仍静默发布。
- 历史 CI 日志无权限读取，具体 HTTP 原因没有坐实。匿名 API 共享出口 IP 每小时 60 次的限流是合理风险，但不是已证实结论。

### 修复与上线

- 修复提交：`20654c8 fix: 防止 GitHub 数据失效时发布空热力图`
- 改动文件：
  - `.github/workflows/deploy-server.yml`
  - `.github/workflows/deploy.yml`
  - `vite.config.ts`
  - `build/githubContributions.ts`
  - 新增 `build/githubFetch.ts`
  - 新增 `tests/githubData.test.ts`
- 最终行为：CI 使用仓库自带只读 `GITHUB_TOKEN`；贡献数据在 `GITHUB_ACTIONS=true` 时不可用会中止构建，本地离线仍允许降级隐藏。
- 当时验证：31 项测试通过，严格 CI 模式构建通过，桌面和手机截图均确认热力图渲染。
- 初次主站部署失败在 `Rsync dist to server`。根因是北京安全组 SSH 22 只允许旧来源 `211.140.142.146`；当时本机公网 IP 已变为 `115.227.62.19`。用户随后把 SSH 22 来源改为 `0.0.0.0/0`。
- `9d9f1df ci: 重试主站部署` 是安全组修改前的失败重试。
- `6057a99 ci: 恢复 SSH 后重新部署` 成功。
- 最后实际核验主站新脚本为 `/assets/index-CV9Kvq8M.js`，产物含 255 次贡献、热力图标题和语言实时占比，主站恢复。
- 河源地域的另一个安全组与北京 ECS 无关，没有删除。
- 尚未确认服务器是否禁用 SSH 密码登录；22 端口已对全网开放，可作为后续安全检查项，不能声称已经完成。

## 4. 部署约定

- 推送 `main` 会同时触发阿里云与 GitHub Pages 部署。
- Pages 另有每周一 `03:17 UTC` 定时重建；主站工作流只有 push 和手动触发。
- Pages 使用 `VITE_BASE=/manuscript-archive/`，主站使用 `/` 和仓库变量 `SITE_URL`。
- 修改 `deploy/setup-server.sh` 或 `enable-domain.sh` 的 Caddy 配置后，CI 只同步 `dist`，不会自动修改服务器配置，需要手动重新执行相应脚本。
- 新文章放在 `src/content/posts/*.md`。
- 用户未明确授权时不要自行提交；授权提交时也只暂存目标文件，避免带入用户正在写作的内容。

## 5. 当前未提交内容：必须保留

交接前核对到以下用户写作内容，不能清理、覆盖或混入无关提交：

```text
 M src/content/posts/about-me.md
?? src/content/posts/.obsidian/
?? src/content/posts/Pasted image 20261108163824.png
?? src/content/posts/Pasted image 20261108165242.png
?? src/content/posts/Pasted image 20261108171019.png
?? src/content/posts/Pasted image 20261108171707.png
?? src/content/posts/Pasted image 20261108172354.png
?? src/content/posts/Pasted image 20261108173352.png
?? src/content/posts/Pasted image 20261108173657.png
?? src/content/posts/Pasted image 20261108174521.png
?? src/content/posts/Pasted image 20261108175200.png
?? src/content/posts/Pasted image 20261108175850.png
?? src/content/posts/Pasted image 20261108190012.png
?? src/content/posts/Pasted image 20261108190118.png
?? src/content/posts/Pasted image 20261108190552.png
?? src/content/posts/Pasted image 20261108190933.png
```

## 6. 近期关键提交

```text
6057a99 ci: 恢复 SSH 后重新部署
9d9f1df ci: 重试主站部署
20654c8 fix: 防止 GitHub 数据失效时发布空热力图
b20aa50 docs: 将每日复盘调整为计组笔记
f589e1b docs: 添加计组主存储器复盘
ed4f437 fix: 平滑收回手绘下划线
c1aa226 feat: 添加 GitHub 贡献热力图
ec2e120 feat: 更新关于页简介与项目展示
1de8e7b feat: 添加桌面端 Lenis 阻尼滚动
f88dc46 perf: 核心导航页面随主包加载
0412734 ci: run unit tests before build in both deploy workflows
db07ce0 test: add build pipeline unit tests with vitest
```

## 7. 新会话如何继续

1. 先阅读 `README.md`、`docs/PRODUCT.md`、`docs/DESIGN.md`，再检查当前 `git status`。
2. 保留第 5 节列出的写作内容；状态如有变化，以实时 Git 状态为准。
3. 根据用户的新需求继续，不要重复重做本文已标记为完成并验证的工作。
4. 提交、推送、部署等操作仍按用户当次明确授权执行。
