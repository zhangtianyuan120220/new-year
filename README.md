<div align="center">

# 光启新元 · LUMEN 2027

### 新岁，向光而行。

一场写给 2027 的沉浸式新年祝福

[**🌐 在线体验**](https://zhangtianyuan120220.github.io/new-year/) · [六个篇章](#-六个篇章) · [设计细节](#-设计细节) · [本地运行](#-本地运行) · [项目结构](#-项目结构)

<sub>零构建 · 零运行时依赖 · 响应式 · 可离线 · 无障碍友好</sub>

<a href="https://zhangtianyuan120220.github.io/new-year/">
  <img src="docs/preview-desktop.jpg" alt="光启新元 · LUMEN 2027 桌面端首屏预览" width="100%">
</a>

</div>

> 当零点的光越过旧岁，我们想把第一束光送给你。
> 「光启新元」以深空为幕、香槟金为笔，把祝愿写成六个可触摸的篇章——从序章、星盘、长信，到新岁签、心愿星河与一场烟花。

---

## ✦ 六个篇章

| 篇章 | 体验 |
| :--- | :--- |
| **01 · 序章**<br>把过往，写成序章 | 开卷序言与三段式时间轴。动态星野、章节导航与阅读进度构成整场叙事的底色。 |
| **02 · 五愿**<br>五重祝愿，照亮新岁 | 五枚环绕的祝福星盘：**自在、丰盈、勇敢、相逢、平安**。点击或使用方向键切换，右侧祝愿卡随之点亮。 |
| **03 · 长信**<br>见字如面，展信舒颜 | 一封可以拆开的 2027 长信。信封、封缄、邮戳与淡金信纸共同完成一次有仪式感的开启。 |
| **04 · 新岁签**<br>接住 2027 的好运 | 12 支原创签文，洗牌、抽签、翻牌揭晓。每支签配有签诗、宜忌、幸运色，并可生成一张 **1080 × 1440** 的祝福海报。 |
| **05 · 心愿**<br>把心愿，写进 2027 的星空 | 写下不超过 60 字的心愿、选择心愿色彩与标签，让一颗新的星在心愿星河里亮起。最多保留 20 条自定义心愿，仅保存在本机浏览器。 |
| **06 · 终章**<br>新年快乐 | 点亮夜空，让整屏烟花替你说一声新年快乐；也可以一键复制完整祝福文案，分享给重要的人。 |

### 更多预览

<a href="docs/preview-experience.jpg"><img src="docs/preview-experience.jpg" alt="序章、五愿、长信、新岁签、心愿与终章六章预览" width="100%"></a>

<div align="center">
  <img src="docs/preview-mobile.jpg" alt="手机端预览：首屏、新岁签、烟花终章" width="92%">
</div>

---

## ✦ 设计细节

- **视觉语言** — 深空墨蓝、香槟金、玉青与雾紫的克制配色；宋体大标题、Cormorant Garamond 年份数字与 Manrope 字距的组合；噪点、玻璃拟态、轨道星图、纸质长信与金箔签纸形成材质对照。
- **真·响应式** — 用 `clamp()` 建立流体排版，手机端重构为单列叙事与全屏导航；桌面端另设高度媒体查询，在 1366×768、1440×900、1920×1080 等常见视口下让首屏标题、倒计时与主按钮同时完整呈现。已检查 320–1440 px 的 11 档宽度，无横向溢出。
- **沉浸感，而非干扰** — 开场的预加载进度、滚动渐显、星野视差、抽签时的 3D 翻牌、撕开信封的过渡、雪崩式烟花。系统开启 `prefers-reduced-motion` 时，动画会主动降级。
- **可听，也可静音** — 环境音与界面提示音完全由 Web Audio API 实时合成，不加载任何音频文件，默认关闭，可通过右上角声音按钮开启。
- **体贴的细节** — 语义化标题与地标、跳至主要内容链接、可见的键盘焦点、五愿方向键切换、移动菜单 ESC 关闭与焦点管理、动态 `aria` 状态、色彩对比度校正。交付前在桌面与手机视口运行 axe-core，均无违规项。
- **不联网也能完整运行** — 无 CDN、无框架运行时、无第三方脚本、无追踪器、无 Cookie。四套开源字体的字形子集自托管在仓库内，页面共加载 11 个 WOFF2 文件；全部图标、封面与预览图均为项目原创或本地生成。
- **分享即封面** — 自带 1200 × 630 的 Open Graph / Twitter 分享图与完整 SEO 元信息（canonical、JSON-LD、描述、关键词）。
- **尊重隐私** — 没有后端，也没有数据上传。心愿只写入当前浏览器的 `localStorage`（键名 `lumen2027.wishes.v1`）；清除本站数据即可回到初始的 8 条星空心愿。
- **工程质量** — 纯 HTML、CSS 和原生 JavaScript；经典脚本顺序加载，不依赖构建步骤。交付前在真实 Chrome 中以桌面 1440×900 与触控手机 390×844 两个视口跑完导航、五愿切换、拆信、抽签与下载、心愿校验与持久化、复制祝福、声音开关、移动菜单、键盘操作等完整交互回归。

---

## ✦ 本地运行

需要 [Node.js](https://nodejs.org/) 18 或更新版本（仅用于一条零依赖的本地静态服务器命令）。

```bash
git clone https://github.com/zhangtianyuan120220/new-year.git
cd new-year
node scripts/serve.mjs
```

然后打开 <http://127.0.0.1:4173/>。端口可自定义：`node scripts/serve.mjs 8080`。  
也可以使用任意静态文件服务器（例如 `python -m http.server 4173`）或直接部署到 GitHub Pages、Cloudflare Pages、Netlify 等平台。

---

## ✦ 项目结构

```text
new-year/
├─ index.html                    # 页面语义结构、六章内容与 SEO 元信息
├─ .nojekyll                     # GitHub Pages：跳过 Jekyll 构建
├─ robots.txt / sitemap.xml      # 搜索引擎索引
├─ assets/
│  ├─ css/
│  │  ├─ fonts.css               # 由 build-fonts.mjs 生成的子集字体规则
│  │  └─ style.css               # 设计令牌、六章样式、响应式与动效
│  ├─ fonts/
│  │  ├─ *.woff2                 # 11 个自托管字体子集
│  │  └─ licenses/               # 四套字体的 SIL OFL 1.1 许可证
│  ├─ images/                    # favicon、触控图标、分享封面
│  └─ js/
│     ├─ audio.js                # Web Audio 环境声与提示音
│     ├─ scene.js                # 星野、烟花、心愿天空三组 Canvas 场景
│     └─ app.js                  # 文案数据、倒计时与全部页面交互
├─ docs/                         # README 预览图
└─ scripts/
   ├─ serve.mjs                  # 零依赖本地静态服务器
   ├─ build-fonts.mjs            # 从 Google Fonts 抓取并子集化字体
   ├─ cover.html                 # 1200×630 分享封面源文件
   └─ icon-touch.html            # 180×180 触控图标源文件
```

---

## ✦ 个性化与维护

| 想改什么 | 改哪里 |
| :--- | :--- |
| 五愿文案、12 支签文、心愿标签与初始心愿 | `assets/js/app.js` 顶部的 `BLESSINGS`、`FORTUNES`、`TAGS`、`TAG_COLORS`、`SEEDS` |
| 主配色、字体栈、动效节奏 | `assets/css/style.css` 的 `:root` 设计令牌 |
| 倒计时目标 | `assets/js/app.js` 中 `initCountdown()` 的 `new Date(2027, 0, 1, 0, 0, 0, 0)`（浏览器本地时间） |
| 年度标题与可见文案 | `index.html`（另需同步 `assets/js/app.js` 中海报、复制文案、年份断点等处的 `2027`） |
| 分享封面 | 编辑 `scripts/cover.html`，以 1200×630 视口渲染截图后替换 `assets/images/og-cover.jpg` |
| 站点地址 / SEO | `index.html` 的 canonical、`og:url`、`og:image`、JSON-LD，以及 `robots.txt`、`sitemap.xml`、`assets/js/app.js` 的复制文案 |
| 改文案后刷新字体子集 | `node scripts/build-fonts.mjs`（需联网；仅维护字体时运行） |

> 面向现代常青浏览器（Chrome、Edge、Safari、Firefox）。使用了 `backdrop-filter`、`clamp()`、CSS 容器查询、Canvas 与 Web Audio；在动效偏好降低或 JavaScript 不可用时，内容仍保留可读的降级形态。

---

## ✦ 字体与许可

- **Noto Serif SC / Noto Sans SC** — Google · SIL Open Font License 1.1
- **Cormorant Garamond** — Christian Thalmann / the Cormorant Project Authors · SIL OFL 1.1
- **Manrope** — Mikhail Sharanda / the Manrope Project Authors · SIL OFL 1.1

许可证全文见 [`assets/fonts/licenses/`](assets/fonts/licenses/)。页面的文案、视觉、代码与插画为本项目原创，欢迎在新的一年里带着光继续使用与改造。

---

<div align="center">
  <sub>2027 · 愿所有奔赴，都有回响。<br>Made with light · LUMEN 2027</sub>
</div>
