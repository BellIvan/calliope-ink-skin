# 纸墨 · 旧书店

> 一间藏在赛博都市夹缝里的旧书店——白天是暖纸，夜里是墨。

`calliope-ink-skin` 是两个 MIT 主题的合并版：

| 来源 | 贡献 |
|---|---|
| [dsh-ink-skin](../../dsh-ink-skin) | **token 层**：重画 138 个 `--dsw-*`，明暗两档跟着 DSH 自己的偏好走 |
| [calliope-dsh-theme](../../calliope-dsh-theme) | **氛围层**：纸纹、丁达尔光束、Canvas 浮尘、宋体、两个隐藏彩蛋 |

## 合并时改了什么

**① 删掉了所有硬编码颜色。** calliope 原本把 `html/body` 颜色、输入框、代码块、tooltip 全部写死成深色并加 `!important`。那和"跟随系统明暗"是死对头——直接叠，亮档也会被压黑。现在颜色一律由 token 层给，氛围层只管它管不到的东西（字体、纹理、光束、浮尘、彩蛋）。

**② 装饰按明暗分档。** 原本只有深色一版参数（金色浮尘、暖橙 `screen` 光束、`overlay` 纸纹）。现在由 `<html data-calliope-tone="light|dark">` 驱动：

| | 深档（墨） | 亮档（纸） |
|---|---|---|
| 浮尘 | `rgb(255,220,140)` + `screen` | `rgb(120,96,60)` + `multiply` |
| 光束 | `screen`，原强度 | `multiply`，透明度 0.55 |
| 纸纹 | `overlay` 0.40 | `multiply` 0.10 |
| 狗爪印 | 米白 4% | 深褐 8% |
| 雪花 / 提示文字 | 冷蓝 `#8ab4f8` | 靛青 `#2E4A73` |

**明暗怎么判断**：不猜、不依赖未公开的主题事件——直接读 token 层自己写进去的 `--dsw-alias-bg-base`，按亮度判档，每 500ms 对一次。DSH 切主题会重算 token，这个值跟着变，装饰也就跟着切。

**③ 保留了宋体。** 按使用要求保留 calliope 的全局宋体（`Noto Serif SC / Songti SC / STSong / SimSun`），代码块仍然保护成等宽。注意这会覆盖「设置 → 外观」里的字体选择——想恢复就禁用插件。

**④ 纸纹改成了独立覆盖层。** 原版直接写 `body` 的 `background-image`，会和 DSH 自己的背景打架。现在是一个 `pointer-events:none` 的固定层，撤掉时不留残渣。

## 彩蛋

在任意界面（不必聚焦输入框）快速敲：

| 触发词 | 效果 |
|---|---|
| `calliope` / `muse` / `miusi` | 弹出「隐藏访客登记本」 |
| `atan` / `shentan` | 撒一把雪花 + 一句提示 |

（退格 / 回车 / Esc 会清空密码串。右下角还有一枚几乎看不见的狗爪印。）

## 已知边界

- **依赖 138 个 `--dsw-*` token 名**，DSH 改名要跟着改（`src/client.js` 的 `PAIRS`，一行一处）。
- **宋体会覆盖外观设置里的字体**（这是保留宋体的代价）。
- 亮档的浮尘与光束是**新调的参数**，没有实机长时间试用过；觉得糊或太淡就调 `DUST_COLOR` 或 `src/client.js` 里对应档位的 CSS。
- 浮尘每帧跑一次 `requestAnimationFrame`，90 个粒子——原版就是这个开销，介意就把 `particleCount` 调小。

## 构建

```bash
node scripts/build.mjs      # src/client.js → lib/client.js（套 __ModuleLoader__.load 外壳）
node tools/selfcheck.mjs    # 不装客户端，模拟加载器求值 + 用 DOM stub 跑一遍 apply/清理
node scripts/build.mjs --check   # 比对 lib 与 src 是否同步
```

## 许可

MIT。配色与 token 表来自 dsh-ink-skin，氛围层来自 calliope-dsh-theme，两者均为 MIT。
