# VCLab 站点 · www.vclab.com.cfd

**状态：已上线** — 正式入口 **https://vclab.com.cfd/** 和 **https://www.vclab.com.cfd/**（都走 Cloudflare Pages，国内不挂代理可直连）；备用 https://api.vclab.com.cfd/

占位页 + 站内调查问卷 + 邀请制 AI 技能库。首页底部有「参与 AI 工具使用调查」和「AI 技能库（凭令牌进入）」入口，问卷页在 **https://www.vclab.com.cfd/survey/**；另有 **https://www.vclab.com.cfd/skills/**（凭令牌进入的技能库）、独立的 **https://www.vclab.com.cfd/1208/** 道歉页和 **https://www.vclab.com.cfd/kaoyan/** 考研祝福页。

> 2026-12-18/19：实测国内网络直连 GitHub Pages 的 4 个 IP 会超时、Cloudflare 正常，因此整站已迁移到 Cloudflare Pages；`@`、`www`、`api` 三条 CNAME 都指向 `vclab-survey-api.pages.dev`。为让 Cloudflare 校验 apex，Yunamo 的“拉平 @ CNAME”开关现在是关闭状态；云猫其余记录只保留这 3 条 CNAME。

## 文件说明

| 文件 | 作用 |
|---|---|
| `index.html` | 占位页，纯静态、无外部依赖，双击即可本地预览 |
| `survey/` | 调查问卷页（`index.html` / `survey.js` / `survey.css` / `questions.js` / `config.js`） |
| `skills/` | AI 技能库前端：令牌登录页 + 目录/下载界面；**Skill 目录和 ZIP 不在本仓库**，由 Worker/KV 在登录后返回 |
| `1208/` | 给 1208 小王女士的独立星空道歉页面（纯静态，无后端） |
| `kaoyan/` | 给 1208 小王女士的考研祝福页面（纯静态；日出/星海/卷轴/抽签/上岸灯/烟花） |
| `f07fe0c03585365889787c24f2cc4e82.txt` | 微信网站管理员认证文件，**不要删除** |
| `CNAME` | 告诉 GitHub Pages 自定义域名是 `vclab.com.cfd`（历史文件；现在 DNS 已走 Cloudflare Pages） |
| `.nojekyll` | 让 GitHub Pages 跳过 Jekyll 处理（可选） |
| `README.md` | 本说明 |

## 调查问卷

- 线上地址：**https://www.vclab.com.cfd/survey/**（备用：https://api.vclab.com.cfd/survey/）
- 题目、选项、显示和跳过逻辑的单一数据源是 `survey/questions.js`。
- 提交后端是 Cloudflare Worker + D1；前端通过 `https://api.vclab.com.cfd`（Cloudflare Pages 自定义域名）访问，地址在 `survey/config.js`。这个自定义域名是为了让国内网络不挂代理也能提交。
- 管理后台：https://api.vclab.com.cfd/admin（需要 Token，Token 不在本仓库）。
- 改完题目后，需要把 `questions.js` 同步到 Worker 并重新部署 Worker，否则服务端校验和 CSV 表头会不一致。
- 管理后台、管理 Token、部署与测试说明见工作区 `vclab-survey/README.md`（不放在本仓库，避免公开管理信息）。

## AI 技能库（令牌下载）

- 入口：**https://www.vclab.com.cfd/skills/**（备用：https://api.vclab.com.cfd/skills/）；未登录只看到令牌输入框，看不到目录。
- 目录读取和 ZIP 下载都走 `https://api.vclab.com.cfd/api/skills/*`，由 Worker 校验访问令牌后从 Workers KV 私有存储返回；ZIP 不提交到本仓库。
- 令牌生成/撤销后台：https://api.vclab.com.cfd/skills-admin（管理员 Token 与问卷后台相同）。
- 令牌管理、打包、上传和验证步骤见工作区 `vclab-ai-skills/README.md`。
- 该页面不影响问卷；问卷提交仍走原来的 `/api/submit`。

## 1208 页面

- 地址：**https://www.vclab.com.cfd/1208/**，是一个独立静态页，不依赖后端，也不改问卷入口。
- 入口参数：`1208` 是给对方的称呼/纪念数字；要换对象或文案时直接改 `1208/index.html`、`main.js` 中的文字即可。

## 国内访问与 Cloudflare Pages 镜像

整站已部署到 Cloudflare Pages 项目 `vclab-survey-api`，`vclab.com.cfd`、`www.vclab.com.cfd`、`api.vclab.com.cfd` 三个域名都已激活，国内直连可用（Yunamo 记录只剩 3 条 CNAME，全部指向 `vclab-survey-api.pages.dev`；“拉平 @ CNAME”关闭）：

- 主站：https://vclab.com.cfd/ （等价：https://www.vclab.com.cfd/）
- 备用镜像：https://api.vclab.com.cfd/
- 问卷：https://vclab.com.cfd/survey/ （或 www）
- 技能库：https://vclab.com.cfd/skills/ （或 www）
- 1208 页面：https://vclab.com.cfd/1208/ （或 www）

Cloudflare Pages 版本由 `vclab-survey/sync-pages-site.mjs` 从本仓库同步生成，API 仍代理到同一个 Worker。改完站点后，除了 push GitHub，还要按 `vclab-survey/README.md` 的“重新部署整站到 Cloudflare Pages”命令再部署一次，线上才会更新。

原来的 GitHub Pages 4 个 A 记录已经移除；GitHub Pages 不再作为入口。二维码/分享卡仍指向 `www.vclab.com.cfd`，两个域名都能打开。

## 考研祝福页

- 地址：**https://www.vclab.com.cfd/kaoyan/**，纯静态页面，自包含 CSS/JS/SVG/Canvas，不请求任何外部字体、CDN、Worker 或 `workers.dev`，因此**不需要开代理**即可访问。
- 页面内包含：固定日出/星海场景、卷轴祝福信（点击「上岸」印展开）、随机上岸签、点亮上岸灯（升起天灯 + 金色烟花）、考前小纸条；支持手机和 `prefers-reduced-motion`。
- 考试日期标注为 2027 考研初试：2026 年 12 月 19–20 日。
- 社交分享封面在 `kaoyan/og-cover.png`。
- 如果微信仍拦截该域名（与页面无关，是域名风控），需要按微信站长认证/临时恢复流程处理，或让对方用浏览器打开。

## 原方案：GitHub Pages（已停用，保留记录）

GitHub Pages 托管在境外，**不需要 ICP 备案**，免费、自带 HTTPS，正好满足“先上线占位页”的需求。**当前国内直连会被网络阻断，日常请使用上面的 `www.vclab.com.cfd`（Cloudflare Pages）；以下保留原部署记录。**

### 准备

- 你的 GitHub 用户名（本机 gh 中记录的是 `yushuishui555`，若不一致请替换下面的用户名）
- 在 Yunamo 后台能操作 `vclab.com.cfd` 的 DNS

### 第一步：上传文件到 GitHub

**网页方式（不用命令行）**

1. 登录 GitHub，点右上角 `+` → **New repository**，仓库名填 `vclab-site`，选择 **Public**，创建。
2. 进入仓库，点 **Add file** → **Upload files**，把 `index.html`、`CNAME` 拖进去。`.nojekyll` 是隐藏文件，传不传都不影响。
   - 不想传 `CNAME` 也可以，稍后在 Pages 设置里填自定义域名效果相同。
3. 点 **Commit changes** 提交。
4. 进入 **Settings** → **Pages**：
   - **Source** 选 `Deploy from a branch`
   - **Branch** 选 `main` / `(root)` → **Save**
5. 等 1~2 分钟，Pages 页面出现 `Your site is live at https://<用户名>.github.io/vclab-site/`，先打开这个地址确认真能看到占位页。
6. 在 **Custom domain** 填 `vclab.com.cfd` → **Save**。

**命令行方式**

```powershell
# 本机 gh 登录失效时先重新登录
gh auth login

cd vclab-site
git init -b main
git add .
git commit -m "Add VCLab placeholder page"
gh repo create vclab-site --public --source . --remote origin --push
```

仓库创建后，仍按上面第 4~6 步在网页里开启 Pages 并设置自定义域名。

### 第二步：在 Yunamo 添加 DNS 记录

进入 Yunamo → **域名管理** → `vclab.com.cfd` → **DNS 管理**，添加两条记录：

| 类型 | 名称 | 值 | 说明 |
|---|---|---|---|
| A | `@` | 185.199.108.153<br>185.199.109.153<br>185.199.110.153<br>185.199.111.153 | 四行，一个记录集里填多个值 |
| CNAME | `www` | `yushuishui555.github.io` | 换成你的 GitHub 用户名 |

- TTL 用默认值即可。
- **先不要开启 CDN 代理**：等 GitHub Pages 的 HTTPS 正常后再考虑，否则可能影响证书签发和验证。
- 如果 GitHub Pages 设置页提示需要验证域名所有权，会给出一个类似 `_github-pages-challenge-<用户名>` 的 TXT 记录，照提示在 Yunamo 加一条 TXT 即可。

### 第三步：等生效并验证

1. 回 GitHub Pages 设置页，等待 **DNS check successful**；随后等待证书签发（通常几分钟到几十分钟），再勾选 **Enforce HTTPS**。
2. 在 Yunamo 域名概览点 **立即复检**。
3. 验证：

```powershell
Resolve-DnsName vclab.com.cfd -Type A
Resolve-DnsName www.vclab.com.cfd -Type CNAME
curl.exe -I https://vclab.com.cfd
```

浏览器打开 **https://vclab.com.cfd** 能看到占位页、地址栏有小锁，即完成。

## 证书迟迟不出怎么办

如果 DNS 已经生效、健康检查也通过，但 30 分钟后 GitHub Pages 仍没有 HTTPS 证书（`https://` 报证书错误）：

- 到仓库 **Settings → Pages**，在 **Custom domain** 旁点 **Remove**，再重新填 `vclab.com.cfd` 并 **Save**。
- 这会重新触发 DNS 检查和 Let's Encrypt 证书申请；本次上线就遇到并这样解决了（状态从 `authorization_created` → `approved`，随后可勾选 **Enforce HTTPS**）。

## 关于 ICP 备案

- 当前放在 GitHub Pages（境外），**不需要 ICP 备案**，这两件事可以一起完成。
- 以后如果要迁到中国大陆服务器，再按服务器接入商的要求办 ICP；`.cfd` 这类新后缀是否能备案，买国内服务器前先向接入商确认。

## 后续维护

- 正式建站时，把 `index.html` 换成你的真实页面，并按需要去掉 `<meta name="robots" content="noindex">`。
- 占位页带 `noindex`，不会被搜索引擎收录。
- 如果国内访问 GitHub Pages 不稳定，可把同一份文件部署到 Cloudflare Pages（同样无需备案），之后把 DNS 切过去即可。
