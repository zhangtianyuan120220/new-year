<div align="center">

# 光启新元 · LUMEN 2027

### 九章星穹，为你而亮。

一场写给 2027 的沉浸式新年盛典

[**🌐 在线体验**](https://zhufu.openmc.qzz.io/) · [九个篇章](#-九个篇章) · [设计细节](#-设计细节) · [本地运行](#-本地运行) · [项目结构](#-项目结构)

<sub>零构建 · 零运行时依赖 · 真正响应式 · 可离线 · 无障碍友好</sub>

<a href="https://zhufu.openmc.qzz.io/">
  <img src="docs/preview-desktop.jpg" alt="光启新元 · LUMEN 2027 星穹盛典桌面端首屏" width="100%">
</a>

</div>

> 当零点的光越过旧岁，我们想把一整片星空送给你。
> 「光启新元」以深空为幕、香槟金为笔，把祝福写成一场九章星穹盛典——推门而入，是 WebGL 极光与 3D 星轨托起的 2027；继续向前，有五重祝愿、一纸长信、十二支新岁签、心愿星河、十二月星历，以及两场由你亲手点亮的声光演出：焰火工坊与八音星琴。

---

## ✦ 先推门，再入席

<a href="docs/preview-gate.jpg">
  <img src="docs/preview-gate.jpg" alt="启封门：光启新元 · 2027 星穹盛典" width="100%">
</a>

第一次打开页面，会先走进一扇只在今夜出现的「启封门」。它可以**开启环境声音入席**，也可以**静音入席**；门内是九章内容，门外是旧岁。选择之后，页面才真正亮起——这既是一场仪式，也是一次由你决定的开始。

> 无障碍与偏好：启封门是带焦点陷阱的模态对话框，关闭后从文档的无障碍树与 Tab 顺序中移除；如果系统开启「减少动态」，页面会自动跳过等候，直接呈现内容。

---

## ✦ 九个篇章

| 篇章 | 体验 |
| :--- | :--- |
| **01 · 序章**<br>把过往，写成序章 | WebGL 极光与 Canvas 3D 星轨环绕「2027」，年份随指针轻微偏转；新岁倒计时、开卷序言与三段式时间轴，为整场叙事铺开星野。 |
| **02 · 五愿**<br>五重祝愿，照亮新岁 | 五枚环绕的祝福星盘：**自在、丰盈、勇敢、相逢、平安**。点击或使用方向键切换，右侧祝愿卡随之点亮。 |
| **03 · 长信**<br>见字如面，展信舒颜 | 一封可以拆开的 2027 长信。信封、封缄、邮戳与淡金信纸共同完成一次有仪式感的开启。 |
| **04 · 新岁签**<br>接住 2027 的好运 | 12 支原创签文，洗牌、抽签、翻牌揭晓。每支签配有签诗、宜忌、幸运色，并可生成一张 **1080 × 1440** 的祝福海报。 |
| **05 · 心愿**<br>把心愿，写进 2027 的星空 | 写下不超过 60 字的心愿、选择心愿色彩与标签，让一颗新的星在心愿星河里亮起。最多保留 20 条自定义心愿，仅保存在本机浏览器。 |
| **06 · 星历**<br>把 2027，过成一首长诗 | 一枚可拨动的十二月星盘，十二个月各有主题、短诗、月光手帖、宜忌与代表色；收录 2027 年的二十四节气与节日，每翻一月，整盘星色与文案随之流转。支持点击、方向键、按钮与触屏滑动。 |
| **07 · 焰火工坊**<br>今夜，整片夜空听你的 | 五种花型（牡丹、垂柳、星环、心形、文字）× 四种光色（鎏金、极光、绯霞、碧落）。轻触夜空或移动自己的「瞄准星」亲手绽放；也可以按下「盛典合奏」，看一场约 13 秒、27 个提示点的声光压轴。 |
| **08 · 星琴**<br>把 2027，弹成一首歌 | 七颗星、七根弦，D 宫五声的七声音阶。可轻触星键即兴，也可演奏三首原创旋律：《向光而行》《新岁钟声》《星愿》。全部由 Web Audio API 实时合成，不加载任何音频文件。 |
| **09 · 终章**<br>新年快乐 | 点亮整屏夜空，让烟花替你说一声新年快乐；也可以一键复制完整祝福文案，分享给重要的人。 |

两段「星语」幕间文字 —— *愿你的 2027，有星辰可追，有灯火可亲* 与 *故事写到第六章，星光才刚亮起* —— 会在长卷中短暂留白，让情绪有呼吸的间隙。

### 更多预览

<a href="docs/preview-experience.jpg">
  <img src="docs/preview-experience.jpg" alt="LUMEN 2027 九章预览：序章、五愿、长信、新岁签、心愿、星历、焰火、星琴与终章" width="100%">
</a>

<div align="center">
  <img src="docs/preview-mobile.jpg" alt="手机端预览：启封门、时光星历、焰火工坊与八音星琴" width="96%">
</div>

---

## ✦ 设计细节

- **一场有起承转合的星穹盛典** — 视觉语言延续深空墨蓝、香槟金、玉青与雾紫的克制配色；WebGL 极光、3D 星轨、HTML/SVG 星盘、Canvas 夜空手绘、星弦与动态烟花在九章中各有性格。宋体大标题、Cormorant Garamond 年份数字与 Manrope 字距仍是整场的字体骨架。
- **真·响应式，而不是等比缩小** — `clamp()` 流体排版与断点重构贯穿始终：手机端为单列叙事、全屏导航与触控优化的星盘/琴键；桌面端另有高度媒体查询，在 1366×768、1440×900、1920×1080 等视口让首屏标题、倒计时与主按钮同时完整呈现。已检查 320–1440 px 的 11 档宽度，全程无横向溢出。
- **沉浸感，而非干扰** — 预加载进度、「启封」台前幕、滚动渐显、星野视差、抽签 3D 翻牌、拆信过渡、星盘换月、烟花开场与星琴发光。系统开启 `prefers-reduced-motion` 时，入场仪式被跳过，动画与粒子密度主动降级。
- **可听，也可静音** — 环境音、界面提示音与星琴旋律全部由 Web Audio API 实时合成，不加载任何音频文件。声音默认安静，由启封门或右上角声音按钮开启；入席后也可随时切回静音。
- **体贴的细节** — 语义化标题与地标、跳至主要内容链接、清晰的键盘焦点、完整的模态焦点管理、五愿与星历的方向键切换、动态 `aria` 状态、实时播报区域与色彩对比度校正。交付前在桌面 1440×900 与触控手机 390×844 两个视口运行 axe-core，均为 **0 violations**。
- **不联网也能完整运行** — 无 CDN、无框架运行时、无第三方脚本、无追踪器、无 Cookie。四套开源字体的字形子集自托管在仓库内，共 13 个 WOFF2 文件 / 31 条 `@font-face` 规则；全部图标、封面与预览图均为项目原创或本地生成。
- **分享即封面** — 自带 1200 × 630 的 Open Graph / Twitter 分享图与完整 SEO 元信息（canonical、JSON-LD、描述、关键词、站点地图），并绑定自定义域名。
- **尊重隐私** — 没有后端，也没有数据上传。心愿只写入当前浏览器的 `localStorage`（键名 `lumen2027.wishes.v1`）；清除本站数据即可回到初始的 8 条星空心愿。
- **工程质量** — 纯 HTML、CSS 和原生 JavaScript；页面无需构建，不依赖任何 npm 运行时。交互、键盘、触控、下载、剪贴板、持久化、新章节 API 与无障碍均在真实 Chrome 中完成自动化回归；新增能力同时暴露 `window.LumenOverture / LumenCelestial / LumenAlmanac / LumenAtelier / LumenChimes` 五个命名空间，便于调试与二次创作。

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
├─ index.html                    # 九章内容、幕间、启封门与 SEO 元信息
├─ CNAME                         # 自定义域名：zhufu.openmc.qzz.io
├─ .nojekyll                     # GitHub Pages：跳过 Jekyll 构建
├─ robots.txt / sitemap.xml      # 搜索引擎索引
├─ assets/
│  ├─ css/
│  │  ├─ fonts.css               # 由 build-fonts.mjs 生成的子集字体规则
│  │  ├─ style.css               # 设计令牌、基础章节、响应式与动效
│  │  ├─ expansion.css           # 启封门、首屏增强、幕间、章节导轨
│  │  ├─ celestial.css           # 极光与 3D 星轨的舞台样式
│  │  ├─ almanac.css             # 时光星历
│  │  ├─ fireworks-atelier.css   # 焰火工坊
│  │  └─ chimes.css              # 八音星琴
│  ├─ fonts/
│  │  ├─ *.woff2                 # 13 个自托管字体子集
│  │  └─ licenses/               # 四套字体的 SIL OFL 1.1 许可证
│  ├─ images/                    # favicon、触控图标、分享封面
│  └─ js/
│     ├─ audio.js                # Web Audio 环境声与提示音
│     ├─ scene.js                # 星野、烟花、心愿天空三组 Canvas 场景
│     ├─ overture.js             # 启封门的焦点管理、入席流程与偏好处理
│     ├─ app.js                  # 文案数据、倒计时与基础章节交互
│     ├─ experience.js           # 章节导轨、幕间、首屏光晕与导航增强
│     ├─ celestial.js            # WebGL 极光 + 3D 倾斜星轨
│     ├─ almanac.js              # 十二月星盘 / 标签键盘与触控手势
│     ├─ fireworks-atelier.js    # 焰火工坊：物理、花型、合奏编排
│     └─ chimes.js               # 星琴：七弦音高、三首旋律、合成器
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
| 十二月主题、日期、短诗与宜忌 | `index.html` 的 `#almanac` 十二月面板；每个 `data-theme` 与对应月份节点保持一致 |
| 焰火花型 / 合奏编排 | `assets/js/fireworks-atelier.js` 的 `SHELLS`、配色与 show cue 表 |
| 星琴旋律与音阶 | `assets/js/chimes.js` 顶部的 `MELODY_RAW` 与合成器配置 |
| 主配色、字体栈、动效节奏 | `assets/css/style.css` 的 `:root` 设计令牌（新增章节另有各自的样式文件） |
| 倒计时目标 | `assets/js/app.js` 中 `initCountdown()` 的 `new Date(2027, 0, 1, 0, 0, 0, 0)`（浏览器本地时间） |
| 年度标题与可见文案 | `index.html`（另需同步 `assets/js/app.js` 中海报、复制文案、年份断点等处的 `2027`） |
| 分享封面 | 编辑 `scripts/cover.html`，以 1200×630 视口渲染截图后替换 `assets/images/og-cover.jpg` |
| 站点地址 / SEO | `CNAME`、`index.html` 的 canonical、`og:url`、`og:image`、JSON-LD，以及 `robots.txt`、`sitemap.xml` |
| 改文案后刷新字体子集 | `node scripts/build-fonts.mjs`（需联网；会扫描 HTML、CSS、JS 与封面，只重建 WOFF2 与 `fonts.css`，不改许可证文件） |

> 面向现代常青浏览器（Chrome、Edge、Safari、Firefox）。使用了 WebGL、Canvas 2D、Web Audio、`backdrop-filter`、`clamp()`、CSS 容器查询与现代原生 JavaScript；在动效偏好降低或 JavaScript 不可用时，正文内容仍保留可读的降级形态。

---

## ✦ 字体与许可

- **Noto Serif SC / Noto Sans SC** — Google · SIL Open Font License 1.1
- **Cormorant Garamond** — Christian Thalmann / the Cormorant Project Authors · SIL OFL 1.1
- **Manrope** — Mikhail Sharanda / the Manrope Project Authors · SIL OFL 1.1

许可证全文见 [`assets/fonts/licenses/`](assets/fonts/licenses/)。页面的文案、视觉、代码与插画为本项目原创，欢迎在新的一年里带着光继续使用与改造。

---

<div align="center">
  <sub>2027 · 愿所念皆星河，所行化坦途。<br>Made with light · LUMEN 2027</sub>
</div>
