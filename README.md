# calliope-ink-skin · 纸墨 · 旧书店

**纸墨（dsh-ink-skin）× 卡利俄佩旧书店（calliope-dsh-theme）合并版**，一个插件。

- **配色**：dsh-ink-skin 的 138 个 `--dsw-*` 配方，明暗两档跟着 DSH 自己的
  **浅色 / 深色 / 跟随系统** 走，不新增外观条目、不记偏好。
- **氛围**：纸纹、丁达尔光束、Canvas 浮尘（鼠标风场 + 打字震动）、全局宋体、
  两个隐藏彩蛋（访客登记本 / 雪花）。
- **合并的代价与处理**：calliope 原本写死深色，这里颜色一律交给 token 层，
  装饰按明暗分两套参数（详见 [docs/DETAIL.md](docs/DETAIL.md)）。

## 装

**从 GitHub 装**（需要桌面版自带的 `dsh`，一般在安装目录
`resources/runtime/cli/bin/dsh.cmd`）：

```bash
dsh plugin --profile desktop add github:BellIvan/calliope-ink-skin
```

装好后**刷新页面**（Ctrl+R）就行，多数情况不用重启。

> 极少数情况才需要退出重开一次 DSH：刷新后插件根本没出现在列表里，或者改动涉及
> 宿主的 Node 侧（`index.js` / `cordis.patch.yml`）而不是 UI。纯界面的改动刷新即可。

**本地目录装**：把本目录放到任意位置，然后在 DSH 的 **Plugins → Add plugin**
里选这个文件夹；装完同样刷新页面（同上）。

## 用

- **跟随系统**：系统浅色是纸，深色是墨，自动。
- 想锁定一档：设置 → 外观 → 选 **浅色** 或 **深色**。
- 撤掉：设置 → 插件 → 禁用本插件，token 层与所有装饰一起撤掉，不留残渣。

彩蛋触发词：`calliope` / `muse` / `miusi`（访客登记本），`atan` / `shentan`（雪花）。
不聚焦输入框直接敲即可。

**环境音**（右下角小圆钮；平时透明度 0.18，鼠标移上去才清楚）：

- 亮档点一下 → 💧 雨声；暗档点一下 → 🌙 夜声（很轻的夜气床 + 远处虫鸣）
- **滚轮上下调音量**（20%–160%），会记在 localStorage 里
- 切档时如果正在放，会自动换成另一档的声音
- 声音是 Web Audio 实时合成的：不依赖音频文件、不占体积、没有素材版权

## 常用旋钮

都在 `src/client.js`，改完 `node scripts/build.mjs` 然后刷新页面：

| 旋钮 | 位置 | 现在 |
|---|---|---|
| 雨量 | `const particleCount` | `110` |
| 阴天浓度 | `html[…="light"] #calliope-sky { opacity }` | `0.72`（`0` = 纯纸） |
| 律动光颜色（配合 dsh-whale-music） | `--calliope-beat` | `hsl(38 60% 52%)` 暖灯金 |
| 动画帧率 | `FRAME_MS_ACTIVE` / `FRAME_MS_IDLE` | `1000/20` / 后台 `1000/10` |
| 画布分辨率 | `RENDER_SCALE` | `0.5` |
| 环境音大小 | `SOUNDS.light.gain` / `SOUNDS.dark.gain` | `0.95` / `0.85` |

### 性能说明

所有装饰画在同一张全屏 canvas 上：**20fps、0.5 倍分辨率、按透明度分桶批量描边**
（110 条雨丝只发 4 次 `stroke()`，最多 180 颗水珠只发 4 次 `fill()`），
画布用普通 alpha 而不是全屏 `mix-blend-mode`，窗口失焦降到 10fps，最小化完全不画。
这样在 2560×1600 的核显机器上也不会把 GPU 吃满。嫌不够丝滑就调高帧率/分辨率，会更吃 GPU。

## 可选：和音乐插件搭配（dsh-whale-music）

**本皮肤不含音乐播放器**，只对 [`dsh-whale-music`](https://www.npmjs.com/package/dsh-whale-music)
做了配色适配。没装它也完全没问题——下面这些规则只是空转。

装上之后（`dsh plugin --profile desktop add dsh-whale-music`，装完刷新页面）会出现：

- **律动光**：输入框边缘一圈细光跟着节拍亮，发第一条消息后沿窗口边框绕一圈，颜色默认取自专辑封面
- **歌词**：运行指示器里逐字扫光，输入框下方显示当前这一句（外文歌带翻译）
- **上下文发光线**：占用的小圆圈抽成一条线贴在输入框下沿

皮肤替它做了三件事：

1. **律动光色钉成主题色**（`--calliope-beat`，默认暖灯金）。插件默认从封面提取最饱和的
   颜色写进 `--dshmu-glow-c`（落在 body 内联样式上）——纸主题里这会突然蹦出蓝/紫跳色。
2. **上下文发光线也钉住**。它那条线用的 `--dshmu-glow` 里 token 名被拼成了
   `--dsw-alias-brand-primary-new-colorprimary-new-color`（重复了一遍），所以永远落到
   fallback 的 DSH 蓝，纸面上同样跳。
3. **纸优先**：挡住它的「封面背景」。那个功能会把整个窗口底下铺成流动的专辑封面
   （做法是把 app 根的 `--dsw-alias-bg-base` 改成透明），而纸主题的根基就是那张纸，
   所以这里直接不显示封面层、并把底色钉回纸色。想要那个效果就删掉 `src/client.js`
   里对应的一段，或在插件设置里关掉「封面背景」。

## 开发

改完 `src/client.js` 跑一次构建，然后**刷新页面**即可生效（纯 UI 改动不需要重启 DSH）：

```bash
node scripts/build.mjs          # src/client.js → lib/client.js
node tools/selfcheck.mjs        # 加载器求值 + DOM stub 跑 apply/清理
node scripts/build.mjs --check  # lib 与 src 是否同步
```

只有改动宿主的 Node 侧（`index.js`、`cordis.patch.yml`）或新增插件行时，才需要
退出重开一次 DSH。

配色在 `src/client.js` 的 `L` / `D` / `PAIRS`；装饰的分档参数在同一个文件的
`CSS` 与 `DUST_COLOR`。

## 许可

MIT（见 [LICENSE](LICENSE)）。合成自两个 MIT 项目：

- **token 配色**：dsh-ink-skin（`L` / `D` 调色板与 138 个 `--dsw-*` 配方）
- **氛围层**：calliope-dsh-theme（纸纹、光束、浮尘、宋体、彩蛋）

合并时把 calliope 原本写死的深色全部交给 token 层，装饰按明暗分两套参数。

