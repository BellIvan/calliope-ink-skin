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

装好后 **重启一次 DSH** —— 客户端 bundle 是在启动时组装的，只刷新页面不够。

**本地目录装**：把本目录放到任意位置，然后在 DSH 的 **Plugins → Add plugin**
里选这个文件夹；装完同样重启一次。

## 用

- **跟随系统**：系统浅色是纸，深色是墨，自动。
- 想锁定一档：设置 → 外观 → 选 **浅色** 或 **深色**。
- 撤掉：设置 → 插件 → 禁用本插件，token 层与所有装饰一起撤掉，不留残渣。

彩蛋触发词：`calliope` / `muse` / `miusi`（访客登记本），`atan` / `shentan`（雪花）。
不聚焦输入框直接敲即可。

## 三个常用旋钮

都在 `src/client.js`，改完 `node scripts/build.mjs` + 重启：

| 旋钮 | 位置 | 现在 |
|---|---|---|
| 雨量 | `const particleCount` | `110` |
| 阴天浓度 | `html[…="light"] #calliope-sky { opacity }` | `0.72`（`0` = 纯纸） |
| 律动光颜色（配合 dsh-whale-music） | `--calliope-beat` | `hsl(38 60% 52%)` 暖灯金 |

## 开发

```bash
node scripts/build.mjs          # src/client.js → lib/client.js
node tools/selfcheck.mjs        # 加载器求值 + DOM stub 跑 apply/清理
node scripts/build.mjs --check  # lib 与 src 是否同步
```

配色在 `src/client.js` 的 `L` / `D` / `PAIRS`；装饰的分档参数在同一个文件的
`CSS` 与 `DUST_COLOR`。

## 许可

MIT（见 [LICENSE](LICENSE)）。合成自两个 MIT 项目：

- **token 配色**：dsh-ink-skin（`L` / `D` 调色板与 138 个 `--dsw-*` 配方）
- **氛围层**：calliope-dsh-theme（纸纹、光束、浮尘、宋体、彩蛋）

合并时把 calliope 原本写死的深色全部交给 token 层，装饰按明暗分两套参数。

