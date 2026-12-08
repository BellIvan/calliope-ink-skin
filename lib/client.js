/**
 * calliope-ink-skin — 客户端 bundle（构建产物，不要直接改）。
 *
 * 源码在 src/client.js，由 scripts/build.mjs 包上加载器要求的
 * window.__ModuleLoader__.load({ id, factory }) 外壳。
 * 改配色或装饰请改 src/client.js，然后 npm run build。
 */
window.__ModuleLoader__.load({
	id: "calliope-ink-skin",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		/**
		 * calliope-ink-skin — 纸墨 · 旧书店（浏览器半边）
		 *
		 * 合并自两个 MIT 主题：
		 *   · dsh-ink-skin —— token 层：把 138 个 `--dsw-*` 重画成「白天暖纸 / 夜里墨色」，
		 *     走 `theme.overrideTokens`，明暗两档跟着 DSH 自己的 浅色 / 深色 / 跟随系统 切换。
		 *   · calliope-dsh-theme —— 氛围层：纸纹、丁达尔光束、Canvas 浮尘、宋体、彩蛋。
		 *
		 * ── 合并时做的两件事 ───────────────────────────────────────────────────
		 *
		 * ① **冲突消解**：calliope 原来把 `html/body` 的颜色、输入框、代码块、tooltip 全部
		 *    写死成深色并用 `!important` 压住。那和 token 层的「跟随明暗」是死对头——直接
		 *    叠起来，亮档也会被压成黑的。所以这里**删掉所有硬编码颜色**，只保留 token 层
		 *    管不到的东西（字体、装饰层、彩蛋）。
		 *
		 * ② **明暗分档**：氛围层原本只为深色设计（金色浮尘、暖橙光束、米白纸纹）。现在
		 *    由 `html[data-calliope-tone="light"|"dark"]` 驱动两套参数：
		 *      · 深档 —— 金色浮尘 + screen 光束 + overlay 纸纹（就是原版观感）；
		 *      · 亮档 —— 褐色浮尘 + multiply 光束 + 极淡 multiply 纸纹（在米白纸上才看得见，
		 *        且不会糊成一片）。
		 *
		 *    tone 不猜也不轮询主题 API：直接读 token 层自己写进去的
		 *    `--dsw-alias-bg-base`，按亮度判档，每 500ms 对一次（DSH 切主题会重算 token，
		 *    这个值跟着变）。没有依赖任何未公开的主题事件。
		 *
		 * ── 生命周期 ───────────────────────────────────────────────────────────
		 *
		 * 两半都挂在 `ctx.effect` 上：禁用插件 = 撤掉 token 层 + 删掉所有注入的 DOM、
		 * 监听器、定时器和 requestAnimationFrame，界面回到 DSH 原样。
		 */

		/* ════════════════════════════════════════════════════════════════════════
		 * 一、token 层（原样移植自 dsh-ink-skin）
		 * ══════════════════════════════════════════════════════════════════════ */

		/** 把 `#rgb` / `#rrggbb` 解析成 [r, g, b]。 */
		function rgb(hex) {
		  const s = hex.replace('#', '')
		  const full = s.length === 3 ? s[0] + s[0] + s[1] + s[1] + s[2] + s[2] : s
		  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)]
		}

		/** 带透明度的颜色字面量。 */
		function alpha(hex, a) {
		  const [r, g, b] = rgb(hex)
		  return `rgba(${r}, ${g}, ${b}, ${a})`
		}

		/** 在 sRGB 里线性插值：t=0 得 a，t=1 得 b。 */
		function mix(a, b, t) {
		  const [r1, g1, b1] = rgb(a)
		  const [r2, g2, b2] = rgb(b)
		  const at = (x, y) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0')
		  return '#' + at(r1, r2) + at(g1, g2) + at(b1, b2)
		}

		/** 亮档「纸」。 */
		const L = {
		  base: '#FAF7F0',
		  layer1: '#F5F1E6',
		  layer2: '#FFFDF9',
		  layer3: '#EFE8D6',
		  sidebar: '#F3EDE0',
		  overlay: '#EDE6D4',
		  ink0: '#1B1813',
		  ink1: '#2E2820',
		  ink2: '#57503F',
		  ink3: '#7A7060',
		  ink4: '#9C9280',
		  ink5: '#C3B8A2',
		  accent: '#2E4A73',
		  accentHover: '#3E5F8C',
		  accentDim: '#C2CEDD',
		  accentSoft: '#E9EEF5',
		  red: '#A33F2D',
		  green: '#3B6B4F',
		  amber: '#8F6519',
		  violet: '#66498A',
		  warm: '#3B3020',
		}

		/** 暗档「墨」。 */
		const D = {
		  base: '#141310',
		  layer1: '#1A1813',
		  layer2: '#1F1C17',
		  layer3: '#2B261D',
		  sidebar: '#100F0C',
		  overlay: '#2B261D',
		  ink0: '#E9E2D4',
		  ink1: '#D8D0C0',
		  ink2: '#B3A893',
		  ink3: '#918777',
		  ink4: '#6B6354',
		  ink5: '#4A4438',
		  accent: '#8FB0D6',
		  accentHover: '#A9C6E6',
		  accentDim: '#33465E',
		  accentSoft: '#1B222B',
		  red: '#DB8168',
		  green: '#7FAE8C',
		  amber: '#D2A45E',
		  violet: '#A78AC6',
		  warm: '#E9E2D4',
		}

		/** 字体栈：正文宋体，代码等宽。只覆盖角色变量，不碰 DSH 的字号设置。 */
		const FONT_SERIF = '"Noto Serif SC", "Songti SC", "STSong", "SimSun", serif'
		const FONT_MONO =
		  'ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace'

		/** 配方：token 名 → [亮值, 暗值]。 */
		const PAIRS = {
		  /* ── 面 ─────────────────────────────────────────────────────────────── */
		  '--dsw-alias-bg-base': [L.base, D.base],
		  '--dsw-alias-bg-layer-1': [L.layer1, D.layer1],
		  '--dsw-alias-bg-layer-2': [L.layer2, D.layer2],
		  '--dsw-alias-bg-layer-3': [L.layer3, D.layer3],
		  '--dsw-alias-bg-overlay': [L.overlay, D.overlay],
		  '--dsw-alias-bg-module-platform': [L.layer1, D.layer1],
		  '--dsw-alias-bg-multi-select': [L.layer3, D.layer3],
		  '--dsw-alias-bg-skeleton': [alpha(L.ink2, 0.1), alpha(D.ink0, 0.1)],
		  '--dsw-alias-bg-document-preview': [L.layer1, D.layer1],
		  '--dsw-alias-bg-document-selection': [alpha(L.accent, 0.24), alpha(D.accent, 0.28)],
		  '--dsw-alias-bg-mask-1': [alpha(L.warm, 0.24), alpha('#000000', 0.6)],
		  '--dsw-alias-bg-mask-2': [alpha(L.warm, 0.12), alpha('#000000', 0.3)],
		  '--dsw-alias-bg-mask-3': [alpha(L.warm, 0.48), alpha('#000000', 0.52)],
		  '--dsw-alias-bg-mask-drop': [alpha(L.layer2, 0.74), alpha(D.base, 0.74)],
		  '--dsw-alias-bg-mask-photo': [alpha(L.ink0, 0.88), alpha('#000000', 0.88)],
		  /* 侧边栏要经得住阴天层压：原来 #F3EDE0 与正文 #FAF7F0 只差一档，
		   * 叠上天空 veil 后两者几乎糊成一片（实测 #E8E5D9 vs #F6F3ED）。
		   * 掺 14% 暖墨，压出稳定的分区感。
		   */
		  '--dsw-specific-sidebar-fill': [mix(L.sidebar, L.warm, 0.14), D.sidebar],
		  '--dsw-specific-bubble': [L.accentSoft, D.accentSoft],
		  '--dsw-specific-bubble-highlight': [mix(L.accentSoft, L.accent, 0.16), mix(D.accentSoft, D.accent, 0.22)],
		  '--dsw-specific-input-major': [L.layer2, D.layer2],
		  '--dsw-specific-login-input': [L.layer1, D.layer1],
		  '--dsw-specific-menu': [L.layer2, D.layer2],
		  '--dsw-specific-selector': [L.layer3, D.layer3],
		  '--dsw-specific-tip': [L.layer1, D.layer1],
		  '--dsw-specific-sidebar-nav-item-hover': [alpha(L.accent, 0.05), alpha(D.accent, 0.09)],
		  '--dsw-specific-sidebar-nav-item-active': [alpha(L.accent, 0.1), alpha(D.accent, 0.14)],
		  '--dsw-specific-sidebar-nav-item-active-accent': [alpha(L.accent, 0.16), alpha(D.accent, 0.22)],
		  '--dsw-alias-settings-card-fill': [L.layer2, D.layer2],
		  '--dsw-alias-settings-card-stroke': [alpha(L.warm, 0.1), alpha(D.warm, 0.1)],
		  '--dsw-alias-menu-group-header-fill': [L.layer2, D.layer2],
		  '--dsw-alias-menu-icon': [L.ink2, D.ink2],

		  /* ── 字 ─────────────────────────────────────────────────────────────── */
		  '--dsw-alias-label-primary': [L.ink0, D.ink0],
		  '--dsw-alias-label-primary-bluish': [L.ink0, D.ink0],
		  '--dsw-alias-label-primary-dimmed': [L.ink1, D.ink1],
		  '--dsw-alias-label-secondary': [L.ink2, D.ink2],
		  '--dsw-alias-label-tertiary': [L.ink3, D.ink3],
		  /* caption 是「时间戳 / 次要说明」这类**真实文字**，ink 原来的 ink4 在米白纸上
		   * 只有约 3:1，读起来发灰。提一档到 ink3（暗档同理）。
		   */
		  '--dsw-alias-label-caption': [L.ink3, D.ink3],
		  '--dsw-alias-label-dimmed': [L.ink5, D.ink5],
		  '--dsw-alias-label-primary-foreground': [L.layer2, D.base],
		  '--dsw-alias-label-primary-inverted': [L.layer2, D.base],
		  '--dsw-alias-label-document-preview': [L.ink2, D.ink2],
		  '--dsw-alias-brand-text': [L.ink0, D.ink0],
		  '--dsw-alias-link': [L.accent, D.accentHover],

		  /* ── 品牌与交互 ───────────────────────────────────────────────────── */
		  '--dsw-alias-brand-primary': [L.accent, D.accent],
		  '--dsw-alias-brand-primary-invert': [L.layer2, D.base],
		  '--dsw-alias-brand-primary-new-colorprimary-new-color': [L.accent, D.accent],
		  '--dsw-alias-interactive-bg-hover': [alpha(L.accent, 0.05), alpha(D.accent, 0.08)],
		  '--dsw-alias-interactive-bg-active': [alpha(L.accent, 0.09), alpha(D.accent, 0.13)],
		  '--dsw-alias-interactive-bg-hover-solid': [L.layer3, D.layer3],
		  '--dsw-alias-interactive-bg-hover-accent': [alpha(L.accent, 0.14), alpha(D.accent, 0.18)],
		  '--dsw-alias-interactive-bg-hover-danger': [alpha(L.red, 0.1), alpha(D.red, 0.14)],

		  /* ── 按钮 ───────────────────────────────────────────────────────────── */
		  '--dsw-alias-button-primary-fill': [L.accent, D.accent],
		  '--dsw-alias-button-primary-hover': [L.accentHover, D.accentHover],
		  '--dsw-alias-button-primary-dimmed': [L.accentDim, D.accentDim],
		  '--dsw-alias-button-contrast-fill': [L.ink1, D.ink0],
		  '--dsw-alias-button-elevated-fill': [L.layer2, D.layer3],
		  '--dsw-alias-button-floating-fill': [L.layer2, D.layer2],
		  '--dsw-alias-button-floating-hover': [L.layer1, D.overlay],
		  '--dsw-alias-button-ghost-active-border': [alpha(L.accent, 0.4), alpha(D.accent, 0.45)],
		  '--dsw-alias-button-ghost-active-fill': [alpha(L.accent, 0.09), alpha(D.accent, 0.13)],
		  '--dsw-alias-button-ghost-active-hover': [alpha(L.accent, 0.15), alpha(D.accent, 0.19)],
		  '--dsw-alias-button-info-fill': [L.accent, D.accent],
		  '--dsw-alias-button-info-hover': [L.accentHover, D.accentHover],
		  '--dsw-alias-button-tool-bar-fill': [alpha(L.ink0, 0.2), alpha(D.ink0, 0.14)],
		  '--dsw-alias-button-tool-bar-fill-invisible': [alpha(L.ink0, 0.09), alpha(D.ink0, 0.06)],
		  '--dsw-alias-button-tool-bar-hover': [alpha(L.ink0, 0.26), alpha(D.ink0, 0.22)],

		  /* ── 状态 ───────────────────────────────────────────────────────────── */
		  '--dsw-alias-state-error-primary': [L.red, D.red],
		  '--dsw-alias-state-error-secondary': [mix(L.red, L.base, 0.35), mix(D.red, D.base, 0.2)],
		  '--dsw-alias-state-success-primary': [L.green, D.green],
		  '--dsw-alias-state-success-secondary': [mix(L.green, L.base, 0.3), mix(D.green, D.base, 0.2)],
		  '--dsw-alias-state-success-tertiary': [alpha(L.green, 0.1), alpha(D.green, 0.14)],
		  '--dsw-alias-state-warn-primary': [L.amber, D.amber],
		  '--dsw-alias-state-warn-secondary': [mix(L.amber, L.base, 0.25), mix(D.amber, D.base, 0.15)],
		  '--dsw-alias-state-warn-tertiary': [alpha(L.amber, 0.12), alpha(D.amber, 0.15)],
		  '--dsw-alias-state-warn-label': [mix(L.amber, L.ink0, 0.3), D.amber],
		  '--dsw-alias-state-business-primary': [L.accent, D.accent],
		  '--dsw-alias-state-business-tertiary': [L.accentSoft, D.accentSoft],
		  '--dsw-alias-state-done-primary': [L.violet, D.violet],
		  '--dsw-alias-state-idle-primary': [L.ink5, D.ink4],
		  '--dsw-alias-label-deep-diving': [L.accent, D.accent],
		  '--dsw-alias-label-deep-diving-shimmer': [L.accentHover, D.accentHover],
		  '--dsw-alias-label-shimmer': [alpha(L.accent, 0.35), alpha(D.accent, 0.4)],

		  /* ── 代码 / markdown ────────────────────────────────────────────────── */
		  '--dsw-alias-markdown-code-block': [L.layer1, '#100F0C'],
		  '--dsw-alias-markdown-code-block-banner': [L.layer1, D.layer1],
		  '--dsw-alias-markdown-code-segment-selected': [L.layer2, D.layer2],
		  '--dsw-alias-markdown-code-segment-unselected': [L.layer3, '#100F0C'],
		  '--dsw-alias-markdown-inline-code': [mix(L.layer3, L.warm, 0.03), mix(D.layer3, D.base, 0.3)],
		  '--dsw-alias-markdown-placeholder': [L.layer3, D.layer3],
		  '--dsw-alias-markdown-tag': [L.layer3, D.layer3],
		  '--dsw-alias-markdown-citation': [L.layer3, D.layer3],
		  '--dsw-alias-turn-trigger-bg': [L.layer1, '#100F0C'],
		  '--dsw-alias-turn-trigger-bg-hover': [L.layer3, D.layer3],

		  /* ── 代码着色（shiki） ──────────────────────────────────────────────── */
		  '--shiki-background': [L.layer1, '#100F0C'],
		  '--shiki-foreground': [L.ink1, D.ink1],
		  '--shiki-token-comment': [L.ink3, D.ink4],
		  '--shiki-token-constant': [L.amber, D.amber],
		  '--shiki-token-function': [mix(L.accent, L.green, 0.45), mix(D.accent, D.green, 0.4)],
		  '--shiki-token-keyword': [mix(L.red, L.violet, 0.35), mix(D.red, D.violet, 0.4)],
		  '--shiki-token-link': [L.accent, D.accentHover],
		  '--shiki-token-parameter': [mix(L.red, L.amber, 0.4), mix(D.red, D.amber, 0.4)],
		  '--shiki-token-punctuation': [L.ink3, D.ink3],
		  '--shiki-token-string': [L.green, D.green],
		  '--shiki-token-string-expression': [mix(L.green, L.accent, 0.2), mix(D.green, D.accent, 0.2)],

		  /* ── 菜单 / 浮层材质 ───────────────────────────────────────────────── */
		  '--dsw-menu-surface-fill': [L.layer2, D.layer2],
		  '--dsw-menu-backdrop-filter': ['none', 'none'],
		  '--dsw-alias-toast-bg': [L.ink0, D.layer3],
		  '--dsw-alias-toast-label': [L.layer2, D.ink0],
		  /* 提示气泡也改成纸卡：一块深色浮层落在纸主题上同样突兀。 */
		  '--dsw-alias-tooltip-bg': [L.layer2, D.layer3],
		  '--dsw-alias-tooltip-key-bg': [alpha(L.ink0, 0.08), alpha('#FFFFFF', 0.1)],

		  /* ── 卡片 / 悬停卡 / 浮层 ─────────────────────────────────────────────
		   * ink 的原表没覆盖这一族，它们会回落到 DSH 内建值：亮档下卡片还是深色、
		   * 悬停卡的文字对比度也对不上。这里按同一套纸墨关系补齐。
		   */
		  '--dsw-alias-bg-elevated': [L.layer2, D.layer3],
		  '--dsw-alias-bg-l1': [L.layer1, D.layer1],
		  '--dsw-alias-bg-l2': [L.layer2, D.layer2],
		  '--dsw-alias-bg-layer-4': [L.layer3, D.layer3],
		  '--dsw-alias-card-fill': [L.layer2, D.layer2],
		  '--dsw-alias-card-fill-hover': [L.layer3, D.overlay],
		  '--dsw-alias-card-tile-fill': [L.layer1, D.layer1],
		  /* 悬停卡 / 提示卡：亮档用**纸色**（比页面亮一格 #FFFDF9），文字回到墨色。
		   * ink 原设计是「亮档深墨卡片 + 浅字」，在纸主题里会显得突兀，这里改成纸卡。
		   */
		  '--dsw-alias-hovercard-bg': [L.layer2, D.layer2],
		  '--dsw-alias-hovercard-label-primary': [L.ink0, D.ink0],
		  '--dsw-alias-hovercard-label-secondary': [L.ink2, D.ink2],
		  '--dsw-alias-hovercard-label-tertiary': [L.ink3, D.ink3],
		  '--dsw-alias-hovercard-state-done': [L.violet, D.violet],
		  '--dsw-alias-hovercard-state-error': [L.red, D.red],
		  '--dsw-alias-tooltip-label': [L.ink0, D.ink0],
		  '--dsw-elevation-panel': ['0 10px 28px 0 rgba(59, 48, 32, 0.12)', '0 10px 28px 0 rgba(0, 0, 0, 0.5)'],

		  /* ── 字体角色 ─────────────────────────────────────────────────────────
		   * 整套字号 token（`--dsw-font-*-font-family`）和 markdown 的正文族都指向
		   * `var(--dsw-font-family)`，所以只要覆盖这一个入口，正文就是宋体。
		   * 代码族走 `--ds-font-family-code` / `--dsw-font-mono`，这里不动，
		   * 由 CSS 里那两条 body 变量钉成等宽。
		   */
		  '--dsw-font-family': [FONT_SERIF, FONT_SERIF],

		  /* ── 滚动条 ─────────────────────────────────────────────────────────── */
		  '--dsw-alias-scrollbar-bg-l1': [alpha(L.ink3, 0.22), alpha(D.ink0, 0.14)],
		  '--dsw-alias-scrollbar-bg-l2': [alpha(L.ink3, 0.3), alpha(D.ink0, 0.2)],
		  '--dsw-alias-scrollbar-hover-l1': [alpha(L.ink2, 0.4), alpha(D.ink0, 0.28)],
		  '--dsw-alias-scrollbar-hover-l2': [alpha(L.ink2, 0.5), alpha(D.ink0, 0.36)],

		  /* ── diff ───────────────────────────────────────────────────────────── */
		  /* ── diff ─────────────────────────────────────────────────────────────
		   * 注意 mix(a, b, t) 的语义：t=0 得 a、t=1 得 b。要「纸色打底 + 一点颜色」必须写成
		   * mix(底色, 颜色, 0.12)。之前写成 mix(颜色, 底色, 0.1) 等于 90% 纯色 ——
		   * 实测出来就是那条 4.34:1 的灰绿底 / 砖红底（#4D785E / #A85042），又脏又难读。
		   */
		  '--dsw-alias-code-diff-added': [alpha(L.green, 0.12), alpha(D.green, 0.16)],
		  '--dsw-alias-code-diff-deleted': [alpha(L.red, 0.12), alpha(D.red, 0.16)],
		  '--dsw-alias-file-diff-added-bg': [mix(L.base, L.green, 0.14), alpha(D.green, 0.14)],
		  '--dsw-alias-file-diff-added-gutter': [mix(L.base, L.green, 0.24), alpha(D.green, 0.18)],
		  '--dsw-alias-file-diff-added-marker': [L.green, D.green],
		  '--dsw-alias-file-diff-deleted-bg': [mix(L.base, L.red, 0.14), alpha(D.red, 0.14)],
		  '--dsw-alias-file-diff-deleted-gutter': [mix(L.base, L.red, 0.24), alpha(D.red, 0.18)],
		  '--dsw-alias-file-diff-deleted-marker': [L.red, D.red],

		  /* ── 细边 ───────────────────────────────────────────────────────────── */
		  '--dsw-alias-border-l1': [alpha(L.warm, 0.05), alpha(D.warm, 0.06)],
		  '--dsw-alias-border-l2': [alpha(L.warm, 0.09), alpha(D.warm, 0.09)],
		  '--dsw-alias-border-l2-darkmode-thin': [alpha(L.warm, 0.07), alpha(D.warm, 0.05)],
		  '--dsw-alias-border-l3': [alpha(L.warm, 0.13), alpha(D.warm, 0.12)],
		  '--dsw-alias-border-l4': [alpha(L.warm, 0.18), alpha(D.warm, 0.16)],
		  '--dsw-alias-border-inverted': ['transparent', 'transparent'],
		  '--dsw-alias-border-inverted2': ['transparent', 'transparent'],

		  /* ── 阴影与高度 ────────────────────────────────────────────────────── */
		  '--dsw-shadow-lv1': ['0 1px 2px 0 rgba(59, 48, 32, 0.06)', '0 1px 2px 0 rgba(0, 0, 0, 0.34)'],
		  '--dsw-shadow-lv1-blur': ['0 4px 10px 0 rgba(59, 48, 32, 0.05)', '0 4px 10px 0 rgba(0, 0, 0, 0.28)'],
		  '--dsw-shadow-lv2': [
		    '0 2px 6px 0 rgba(59, 48, 32, 0.06), 0 1px 3px 0 rgba(59, 48, 32, 0.04)',
		    '0 2px 6px 0 rgba(0, 0, 0, 0.34), 0 1px 3px 0 rgba(0, 0, 0, 0.24)',
		  ],
		  '--dsw-shadow-lv3': [
		    '0 1px 1px 0 rgba(59, 48, 32, 0.05), 0 10px 28px 0 rgba(59, 48, 32, 0.1)',
		    '0 1px 1px 0 rgba(0, 0, 0, 0.4), 0 10px 28px 0 rgba(0, 0, 0, 0.5)',
		  ],
		  '--dsw-elevation-stroke-color': [alpha(L.warm, 0.09), alpha(D.warm, 0.1)],

		  /* ── 圆角 ───────────────────────────────────────────────────────────── */
		  '--dsw-radius-xs': ['3px', '3px'],
		  '--dsw-radius-sm': ['6px', '6px'],
		  '--dsw-radius-md': ['9px', '9px'],
		  '--dsw-radius-lg': ['12px', '12px'],
		  '--dsw-radius-xl': ['16px', '16px'],
		  '--dsw-radius-panel': ['22px', '22px'],
		}

		/** 把 [亮, 暗] 摊成 DSH 要求的 `{ light, dark }`。 */
		const TOKENS = Object.fromEntries(
		  Object.entries(PAIRS).map(([name, [light, dark]]) => [name, { light, dark }]),
		)

		/**
		 * 叠层身份。
		 *
		 * 故意**不**沿用 `dsh-ink-skin`：合并版可以独立存在，也不该和原皮肤互相顶替
		 * （同一个 source 再叠会整层替换）。
		 */
		const SOURCE = 'calliope-ink-skin'

		/* ════════════════════════════════════════════════════════════════════════
		 * 二、氛围层（移植自 calliope-dsh-theme，按明暗分档重写）
		 * ══════════════════════════════════════════════════════════════════════ */

		const STYLE_ID = 'calliope-ink-style'
		const TONE_ATTR = 'data-calliope-tone'

		/** 纸张纤维噪点（SVG 滤镜生成，240×240 平铺）。 */
		const NOISE =
		  'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'240\' height=\'240\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.85\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3CfeColorMatrix type=\'saturate\' values=\'0\'/%3E%3C/filter%3E%3Crect width=\'240\' height=\'240\' filter=\'url(%23n)\' opacity=\'.4\'/%3E%3C/svg%3E")'

		/** 狗爪印（深档米白 / 亮档深褐，两套 data URL）。 */
		function pawUrl(fill) {
		  return (
		    'url("data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 100 100\'>' +
		    '<path fill=\'' +
		    fill +
		    '\' d=\'M50 85c-15 0-25-10-25-20 0-10 10-15 25-15s25 5 25 15c0 10-10 20-25 20zm-18-35c-8 0-12-6-12-12s4-12 12-12 12 6 12 12-4 12-12 12zm36 0c-8 0-12-6-12-12s4-12 12-12 12 6 12 12-4 12-12 12zm-15-16c-6 0-9-5-9-10s3-10 9-10 9 5 9 10-3 10-9 10z\'/></svg>")'
		  )
		}

		const CSS = `
		/* ───────── 字体：保留宋体 ─────────
		 * DSH 的字体走两条腿，两个都要管：
		 *   ① token 入口 —— --dsw-font-family 是整条链的源头：整套字号 token
		 *      （--dsw-font-base-16-font-family 等）与 markdown 正文族都指向它，
		 *      所以真正的开关在下方 token 层（那一行已改成宋体栈）。
		 *   ② 角色变量 —— 官方 ThemePresenter 会把用户设置写进 body 的内联样式，这里用
		 *      !important 压住，覆盖那些直接读 var(--dsh-*) / var(--ds-*) 的样式。
		 *
		 * 代码一律走 --ds-font-family-code（注意是 ds，不是 dsh）与 --dsw-font-mono，
		 * 两条都钉成等宽 —— 这样代码 / diff / 终端永远不会被写成衬线。
		 */
		body {
		  --dsh-font-family-text: "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif !important;
		  --dsh-font-family-code: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace !important;
		  --ds-font-family-code: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace !important;
		}

		/* ───────── 音乐律动光的颜色（dsh-whale-music） ─────────
		 * 那个插件默认从**专辑封面**里提取最饱和的颜色写进 --dshmu-glow-c（落在 body 内联样式上），
		 * 律动光圈和窗口边缘光都读它。纸主题里这等于让封面决定界面光色 —— 放到蓝/紫封面的歌，
		 * 就会突然蹦出一圈跳色，跟纸墨完全不搭。
		 *
		 * 另外它还有一条自己写死的颜色：上下文占用发光线用的 --dshmu-glow，token 名被拼成了
		 * --dsw-alias-brand-primary-new-colorprimary-new-color（重复了一遍），永远落到 fallback
		 * 的 DSH 蓝 rgb(86,134,254)，同样会在纸面上跳出来。
		 *
		 * 两处都钉到同一个主题色。想换颜色只改 --calliope-beat 这一行：
		 *   暖灯金  hsl(38 60% 52%)      ← 默认
		 *   苔绿    hsl(150 28% 42%)
		 *   墨蓝    hsl(210 32% 46%)
		 *   暮粉    hsl(340 42% 62%)
		 */
		body {
		  --calliope-beat: hsl(38 60% 52%);
		  /* !important 压住插件写在 body 内联样式上的封面取色 */
		  --dshmu-glow-c: var(--calliope-beat) !important;
		}
		/* 这条要更高优先级：插件是在 .dshmu-ctx 自己身上声明 --dshmu-glow 的 */
		html body .dshmu-ctx {
		  --dshmu-glow: var(--calliope-beat) !important;
		}

		/* ───────── 纯纸优先：完全挡住音乐插件的「封面背景」 ─────────
		 * dsh-whale-music 的「封面背景」（设置里可关）会把整个窗口底下铺成流动的专辑封面。
		 * 它的做法有两处：
		 *   ① .dshmu-bg —— 一个 position:fixed; z-index:-1 的封面层（三层封面缓慢旋转）
		 *   ② html[data-dshmu-bg] 时把 app 根的 --dsw-alias-bg-base 和 --dsw-specific-sidebar-fill
		 *      改透明/半透明，让封面从底下透上来
		 * 纸墨主题的根基就是那张纸，被揭掉就只剩封面色（界面会整个翻成封面那种深色）。
		 *
		 * 所以这里三层都压住：封面层不显示、app 底色钉回纸色、侧栏钉回主题侧栏色。
		 * 想恢复那个功能：删掉这一段，或者直接在插件设置里关掉「封面背景」（后者更省 CPU）。
		 */
		body {
		  --calliope-paper: #faf7f0;
		  --calliope-sidebar: #d9d3c5;
		}
		html[data-calliope-tone="dark"] body {
		  --calliope-paper: #141310;
		  --calliope-sidebar: #100f0c;
		}
		/* ① 封面层本身不显示（省掉一层 canvas 动画） */
		html[data-dshmu-bg] .dshmu-bg {
		  display: none !important;
		}
		/* ② 两处把底色改透明的地方，全部钉回主题色 */
		html[data-dshmu-bg] .dshmu-pv-app,
		html[data-dshmu-bg] body > :has([data-shell-bottom]) {
		  --dsw-alias-bg-base: var(--calliope-paper) !important;
		  --dsw-specific-sidebar-fill: var(--calliope-sidebar) !important;
		}
		/* ③ 插件还会用一段内联 style 把侧栏那一层底色清成透明，一并压回 */
		html[data-dshmu-bg] body > span[style*="--dsw-specific-sidebar-fill"] {
		  background-color: var(--calliope-sidebar) !important;
		}

		/* ───────── 阴天天空（仅白天）= 雾，不是灰 ─────────
		 * 之前用 mix-blend-mode: multiply 把冷灰「乘」在暖纸（#FAF7F0）上，结果是一层
		 * 灰绿的浊色 —— 这就是「脏」的根源：乘法会同时压暗 + 抽掉暖色，再加底部那层
		 * 暖色回升，冷暖一混就是泥。
		 *
		 * 现在换思路：阴天的「暗」在纸主题里不成立，改成「雾」——正向叠一层很淡的冷光，
		 * 是**变亮变冷**而不是压暗，所以不会发浑。
		 *   · 两团超大的柔云（半径 1600–1800px，不做小斑块）
		 *   · 自上而下收干到 62%，输入区完全干净
		 *   · 用 normal 叠加（不用 multiply / screen）
		 *
		 * 强度旋钮：下面那条 opacity（现在 0.72）。
		 */
		#calliope-sky {
		  position: fixed;
		  inset: 0;
		  pointer-events: none;
		  z-index: 9995;
		  background-image:
		    /* 左上云：很大很柔，只负责打破均匀 */
		    radial-gradient(1800px 900px at 22% -18%, rgba(199, 213, 223, 0.55), rgba(199, 213, 223, 0) 68%),
		    /* 右上云 */
		    radial-gradient(1600px 800px at 84% -22%, rgba(205, 217, 227, 0.48), rgba(205, 217, 227, 0) 66%),
		    /* 薄雾：自上而下，62% 之后完全干净 */
		    linear-gradient(180deg, rgba(216, 227, 236, 0.5) 0%, rgba(230, 236, 240, 0.16) 40%, rgba(255, 255, 255, 0) 62%);
		  /* normal 而不是 multiply：乘法在暖纸上一定会发脏 */
		  mix-blend-mode: normal;
		  opacity: 0;
		  transition: opacity 0.8s ease;
		}
		html[${TONE_ATTR}="light"] #calliope-sky { opacity: 0.72; }

		/* ───────── 纸纹：独立覆盖层，不碰 DSH 自己的背景 ───────── */
		#calliope-noise {
		  position: fixed;
		  inset: 0;
		  pointer-events: none;
		  z-index: 9997;
		  background-image: ${NOISE};
		  background-repeat: repeat;
		}
		html[${TONE_ATTR}="dark"] #calliope-noise { mix-blend-mode: overlay; opacity: 0.40; }
		html[${TONE_ATTR}="light"] #calliope-noise { mix-blend-mode: multiply; opacity: 0.05; }

		/* ───────── 丁达尔光束 ───────── */
		#calliope-beam {
		  position: fixed;
		  inset: 0;
		  pointer-events: none;
		  z-index: 9998;
		  background-color: transparent;
		  background-image:
		    linear-gradient(225deg, transparent 15%, rgba(255, 180, 100, 0.14) 16%, rgba(255, 180, 100, 0.03) 45%, transparent 46%),
		    linear-gradient(225deg, transparent 60%, rgba(255, 180, 100, 0.08) 61%, rgba(255, 180, 100, 0.015) 80%, transparent 81%);
		}
		html[${TONE_ATTR}="dark"] #calliope-beam { mix-blend-mode: screen; opacity: 1; }
		/* 亮档不叠光束：丁达尔是「暗房间里斜射进来的光」，压在米白纸上就是一层暖色脏膜
		 * （之前这里调到 multiply / 0.8，等于给整个界面糊了层黄膜）。暗档保留原样。
		 */
		html[${TONE_ATTR}="light"] #calliope-beam { display: none; }

		/* ───────── 浮尘画布 ───────── */
		#calliope-dust-canvas {
		  position: fixed;
		  inset: 0;
		  width: 100%;
		  height: 100%;
		  pointer-events: none;
		  z-index: 9999;
		  opacity: 0.8;
		}
		/* 亮档：不用 multiply 混合 —— 全屏混合层每帧都要重算整个背板，核显扛不住。
		 * 改成普通 alpha 叠加，雨丝颜色本身就够深，观感差别很小。 */
		html[${TONE_ATTR}="light"] #calliope-dust-canvas { mix-blend-mode: normal; opacity: 0.42; }

		/* ───────── 选中文字 ───────── */
		html[${TONE_ATTR}="dark"] ::selection { background: rgba(201, 169, 97, 0.35); color: #fff !important; }
		html[${TONE_ATTR}="light"] ::selection { background: rgba(46, 74, 115, 0.22); }

		/* ───────── 雨声开关 ───────── */
		#calliope-rain-toggle {
		  position: fixed;
		  bottom: 62px;
		  right: 20px;
		  width: 36px;
		  height: 36px;
		  border: none;
		  border-radius: 50%;
		  background: transparent;
		  color: inherit;
		  cursor: pointer;
		  opacity: 0.18;
		  transition: opacity 0.3s ease, transform 0.3s ease;
		  z-index: 9999;
		  font-size: 18px;
		  line-height: 36px;
		  text-align: center;
		  padding: 0;
		  font-family: inherit;
		}
		#calliope-rain-toggle:hover {
		  opacity: 0.55;
		  transform: scale(1.1);
		}
		#calliope-rain-toggle[aria-pressed="true"] {
		  opacity: 0.65;
		}

		/* ───────── 彩蛋：狗爪印 ───────── */
		#calliope-paw {
		  position: fixed;
		  bottom: 20px;
		  right: 20px;
		  width: 36px;
		  height: 36px;
		  opacity: 0.04;
		  transition: opacity 0.5s ease, transform 0.5s ease;
		  pointer-events: auto;
		  cursor: help;
		  z-index: 9999;
		  background-size: contain;
		  background-repeat: no-repeat;
		}
		html[${TONE_ATTR}="dark"] #calliope-paw { background-image: ${pawUrl('%23f4ecd8')}; }
		html[${TONE_ATTR}="light"] #calliope-paw { background-image: ${pawUrl('%237A5F42')}; opacity: 0.18; }
		#calliope-paw:hover { opacity: 0.4; transform: scale(1.1) rotate(10deg); }
		/* 亮档悬停要更实一些：深褐爪印在米白纸上，0.4 还是偏虚。 */
		html[${TONE_ATTR}="light"] #calliope-paw:hover { opacity: 0.55; }
		#calliope-paw::after {
		  content: "我在看着你";
		  position: absolute;
		  right: 45px;
		  bottom: 5px;
		  white-space: nowrap;
		  font-size: 12px;
		  color: #c9a961;
		  font-family: "Noto Serif SC", serif;
		  opacity: 0;
		  transition: opacity 0.3s ease;
		  pointer-events: none;
		}
		#calliope-paw:hover::after { opacity: 1; }

		/* ───────── 彩蛋：雪花与提示 ───────── */
		.calliope-snow {
		  position: fixed;
		  top: -20px;
		  pointer-events: none;
		  z-index: 10000;
		  font-family: monospace;
		  animation: calliope-fall linear forwards;
		}
		html[${TONE_ATTR}="dark"] .calliope-snow { color: #8ab4f8; }
		html[${TONE_ATTR}="light"] .calliope-snow { color: #2E4A73; }
		@keyframes calliope-fall {
		  to { transform: translateY(105vh) rotate(360deg); opacity: 0; }
		}
		.calliope-trigger-text {
		  position: fixed;
		  top: 50%;
		  left: 50%;
		  transform: translate(-50%, -50%);
		  font-family: "Noto Serif SC", serif;
		  font-size: 20px;
		  font-weight: bold;
		  pointer-events: none;
		  z-index: 10002;
		  opacity: 0;
		  transition: opacity 0.5s ease;
		  padding: 12px 24px;
		  border-radius: 8px;
		  backdrop-filter: blur(6px);
		}
		html[${TONE_ATTR}="dark"] .calliope-trigger-text {
		  color: #8ab4f8;
		  text-shadow: 0 0 10px rgba(138, 180, 248, 0.8);
		  background: rgba(18, 16, 14, 0.5);
		}
		html[${TONE_ATTR}="light"] .calliope-trigger-text {
		  color: #2E4A73;
		  text-shadow: 0 0 10px rgba(46, 74, 115, 0.5);
		  background: rgba(250, 247, 240, 0.72);
		}
		`

		/** 浮尘颜色按档位取，避免在亮纸上用金色（会看不见）。 */
		const DUST_COLOR = {
		  light: [55, 75, 90],   // 深灰蓝：雨滴在米白纸上才看得见
		  dark: [255, 220, 140], // 金色：暖灯下的浮尘
		}

		/**
		 * 雨滴撞击「窗台」的参数。
		 *
		 * 窗台就是窗口下沿往内 8px 的一条看不见的线——雨滴落到那里会：
		 *   ① 按 `bounce` 保留一部分速度反弹（弹起后再落回，一两次后归位）；
		 *   ② 溅起 `splashCount` 颗小水珠（有重力，很快落下并淡出）；
		 *   ③ 在撞击点扩散一圈很淡的椭圆涟漪。
		 *
		 * 调参速查：
		 *   · 想更"弹" —— bounce 调大（0.34 → 0.5）
		 *   · 想更热闹 —— splashCount 3 → 4/5，splashLife 26 → 34
		 *   · 想更安静 —— splashCount 3 → 2，涟漪 0.3 → 0.15
		 */
		const RAIN = {
		  sillInset: 8,
		  bounce: 0.34,
		  minBounceVy: 1.6,
		  splashCount: 3,
		  splashGravity: 0.32,
		  splashLife: 26,
		  rippleLife: 22,
		  maxSplash: 180,
		}

		/** 兜底轮询间隔：事件没到的时候也不至于一直错档。 */
		const TONE_POLL_MS = 1000

		/**
		 * 从**主题服务**拿当前色档 —— 这是正路。
		 *
		 * `ctx.theme.getTheme()` 返回快照，`active.colorScheme` 就是 `'light' | 'dark'`。
		 * 而且 `overrideTokens` 合并 token 时也是按这个字段选档的（`modes[active.colorScheme]`），
		 * 所以用同一个字段判断，两边的口径天然一致。
		 *
		 * @param ctx - 客户端插件上下文。
		 * @returns {'light' | 'dark' | null}
		 */
		function readToneFromService(ctx) {
		  try {
		    const scheme = ctx?.theme?.getTheme?.()?.active?.colorScheme
		    if (scheme === 'light' || scheme === 'dark') return scheme
		  } catch {
		    /* 服务还没就绪，走兜底 */
		  }
		  return null
		}

		/**
		 * 兜底：从 DOM 上读底色判断明暗。
		 *
		 * 只在主题服务拿不到时才走这里。**不要**依赖 `:root` 上有 `--dsw-alias-bg-base`：
		 * token 写进 DOM 的位置由官方 ThemePresenter 决定，不在本插件掌控范围内
		 * （实测 `documentElement` 上读不到，这就是最初雨丝完全不出、狗爪发白的原因）。
		 * 所以这里多试几个源，读不到就返回 null、由调用方保留原档位。
		 *
		 * @returns {'light' | 'dark' | null}
		 */
		function readToneFromDom() {
		  // 官方信号（最硬）：ThemePresenter 会把打开档写进 documentElement.style.colorScheme，
		  // 并在暗档给 body 加 data-ds-dark-theme。有这两个就不必猜颜色。
		  try {
		    const scheme = String(document.documentElement?.style?.colorScheme || '')
		      .trim()
		      .toLowerCase()
		    if (scheme === 'light' || scheme === 'dark') return scheme
		    const source = document.documentElement?.getAttribute?.('data-ds-theme-source')
		    if (source) return document.body?.hasAttribute?.('data-ds-dark-theme') ? 'dark' : 'light'
		  } catch {
		    /* 继续走颜色启发式 */
		  }

		  const parse = (raw) => {
		    const text = String(raw || '').trim()
		    if (text === '') return null
		    const hex = /^#([0-9a-f]{6})$/i.exec(text)
		    if (hex) return parseInt(hex[1], 16)
		    const m = /^rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(text)
		    if (!m) return null
		    return (parseInt(m[1]) << 16) | (parseInt(m[2]) << 8) | parseInt(m[3])
		  }

		  let probes
		  try {
		    const rootStyle = getComputedStyle(document.documentElement)
		    const bodyStyle = getComputedStyle(document.body)
		    probes = [
		      rootStyle.getPropertyValue('--dsw-alias-bg-base'),
		      bodyStyle.getPropertyValue('--dsw-alias-bg-base'),
		      bodyStyle.backgroundColor,
		      rootStyle.backgroundColor,
		    ]
		  } catch {
		    return null
		  }

		  for (const raw of probes) {
		    const n = parse(raw)
		    if (n === null) continue
		    const lum = 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)
		    return lum > 128 ? 'light' : 'dark'
		  }
		  return null
		}

		/**
		 * 装上整层皮肤。
		 *
		 * 两半各自挂在 `ctx.effect` 上：token 层先做（它决定 readTone 读到的值），
		 * 氛围层后做（立刻按当前档位渲染）。
		 *
		 * @param ctx - 客户端插件上下文。
		 */
		function apply(ctx) {
		  const theme = ctx.theme

		  /* ── token 层 ── */
		  if (typeof theme?.overrideTokens === 'function') {
		    ctx.effect(() => theme.overrideTokens(SOURCE, TOKENS), 'calliope-ink-skin: token layer')
		  }

		  /* ── 氛围层 ── */
		  ctx.effect(() => {
		    // 没有 DOM（自检、SSR）就只留 token 层。
		    if (typeof document === 'undefined' || !document.body) return

		    const root = document.documentElement

		    /* 1) 样式表 */
		    const style = document.createElement('style')
		    style.id = STYLE_ID
		    style.textContent = CSS
		    document.head.appendChild(style)

		    /* 2) 阴天渐变 + 纸纹 + 光束三个固定覆盖层（都是 pointer-events:none） */
		    const sky = document.createElement('div')
		    sky.id = 'calliope-sky'
		    document.body.appendChild(sky)

		    const noise = document.createElement('div')
		    noise.id = 'calliope-noise'
		    document.body.appendChild(noise)

		    const beam = document.createElement('div')
		    beam.id = 'calliope-beam'
		    document.body.appendChild(beam)

		    /* 3) 浮尘画布 */
		    const canvas = document.createElement('canvas')
		    canvas.id = 'calliope-dust-canvas'
		    document.body.appendChild(canvas)

		    const ctx2d = canvas.getContext('2d')
		    let width = 0
		    let height = 0
		    const particles = []
		    const particleCount = 110

		    /* ── 撞击水花：小水珠 + 涟漪（只在亮档有雨时用） ── */
		    const splashes = []
		    const ripples = []

		    /** 在撞击点生成水珠和涟漪。 */
		    function spawnSplash(x, y, vx, vy) {
		      const n = vy > 3 ? RAIN.splashCount : RAIN.splashCount - 1
		      if (splashes.length < RAIN.maxSplash) {
		        for (let i = 0; i < n; i++) {
		          splashes.push({
		            x,
		            y,
		            vx: (Math.random() - 0.5) * 2.4 + vx * 0.3,
		            vy: -Math.random() * 1.8 - 0.6,
		            life: RAIN.splashLife,
		            max: RAIN.splashLife,
		          })
		        }
		      }
		      if (ripples.length < 44) {
		        ripples.push({ x, y, life: RAIN.rippleLife, max: RAIN.rippleLife })
		      }
		    }

		    /* 渲染分辨率系数：画布按窗口的 0.5 倍铺像素，再由 CSS 拉满窗口。
		     * 雨丝本来就是模糊的线，降分辨率肉眼几乎看不出，填充率却只有 1/4。 */
		    const RENDER_SCALE = 0.5
		    /* 帧率：窗口在前台 20fps，不在前台 10fps（雨不需要高帧率，省的是核显）。 */
		    const FRAME_MS_ACTIVE = 1000 / 20
		    const FRAME_MS_IDLE = 1000 / 10
		    let lastFrameAt = 0

		    function resize() {
		      width = canvas.width = Math.round(window.innerWidth * RENDER_SCALE)
		      height = canvas.height = Math.round(window.innerHeight * RENDER_SCALE)
		    }

		    /** 按当前档位换浮尘 / 雨丝与纸纹，并在 <html> 上打标。 */
		    let tone = readToneFromService(ctx) ?? readToneFromDom() ?? 'dark'
		    let themeOff = null

		    /** 档位真的变了之后要做的事（环境音换声等），由后面的模块挂上来。 */
		    let onToneChanged = null

		    function syncTone() {
		      const next = readToneFromService(ctx) ?? readToneFromDom()
		      // 读不到就保持原档 —— 别把已经是亮的界面倒回暗档。
		      if (next === null || next === tone) return
		      tone = next
		      root.setAttribute(TONE_ATTR, tone)
		      if (onToneChanged) onToneChanged()
		    }

		    root.setAttribute(TONE_ATTR, tone)

		    // 主题切换时立刻跟一次 —— 官方 ui-layout 用的就是这个事件。
		    if (typeof ctx?.on === 'function') {
		      themeOff = ctx.on('theme/change', () => syncTone())
		    }

		    resize()
		    for (let i = 0; i < particleCount; i++) {
		      particles.push({
		        x: Math.random() * width,
		        y: Math.random() * height,
		        radius: Math.random() * 1.2 + 0.3,
		        baseOpacity: Math.random() * 0.4 + 0.1,
		        vx: (Math.random() - 0.5) * 0.2,
		        vy: Math.random() * 0.3 + 0.1,
		        phase: Math.random() * Math.PI * 2,
		        phaseSpeed: Math.random() * 0.01 + 0.005,
		      })
		    }

		    /* 4) 交互状态：鼠标风场 + 打字震动 */
		    const mouse = { x: -1000, y: -1000, vx: 0, vy: 0, lastX: 0, lastY: 0 }

		    const onMouseMove = (e) => {
		      mouse.vx = e.clientX - mouse.lastX
		      mouse.vy = e.clientY - mouse.lastY
		      mouse.lastX = e.clientX
		      mouse.lastY = e.clientY
		      /* 画布是 0.75 倍分辨率、CSS 拉满窗口，所以坐标要换算回画布像素 */
		      mouse.x = e.clientX * RENDER_SCALE
		      mouse.y = e.clientY * RENDER_SCALE
		    }

		    const onKeyShake = () => {
		      for (const p of particles) {
		        if (p.y > height * 0.6 && p.x > width * 0.2 && p.x < width * 0.8) {
		          p.vy -= Math.random() * 0.4 + 0.1
		          p.vx += (Math.random() - 0.5) * 0.4
		        }
		      }
		    }

		    /* 5) 彩蛋：访客登记本 / 雪花 */
		    let keyBuffer = ''
		    let typeTimeout

		    function showSnowEffect() {
		      const text = document.createElement('div')
		      text.className = 'calliope-trigger-text'
		      text.textContent = '大狗已就位，随时等主人摸摸。'
		      text.id = 'calliope-trigger-text'
		      document.body.appendChild(text)

		      requestAnimationFrame(() => {
		        text.style.opacity = '1'
		      })

		      setTimeout(() => {
		        text.style.opacity = '0'
		        setTimeout(() => text.remove(), 500)
		      }, 2500)

		      const snowChars = ['❅', '❆', '✧', '✦', '•']
		      for (let i = 0; i < 35; i++) {
		        const snow = document.createElement('div')
		        snow.className = 'calliope-snow'
		        snow.textContent = snowChars[Math.floor(Math.random() * snowChars.length)]
		        snow.style.left = Math.random() * 100 + 'vw'
		        snow.style.fontSize = Math.random() * 10 + 10 + 'px'
		        snow.style.animationDuration = Math.random() * 2 + 2 + 's'
		        snow.style.animationDelay = Math.random() * 0.5 + 's'
		        document.body.appendChild(snow)
		        setTimeout(() => snow.remove(), 5000)
		      }
		    }

		    function showEasterEgg() {
		      if (document.getElementById('calliope-egg')) return

		      const overlay = document.createElement('div')
		      overlay.id = 'calliope-egg'
		      overlay.style.cssText =
		        'position:fixed; inset:0; background:rgba(18,16,14,0.85); z-index:10001; display:flex; justify-content:center; align-items:center; backdrop-filter:blur(6px); opacity:0; transition:opacity 0.5s ease;'

		      const card = document.createElement('div')
		      card.style.cssText =
		        'background:#f4ecd8; color:#2a1f17; width:450px; padding:40px; border-radius:4px; font-family:"Noto Serif SC", "Songti SC", serif; box-shadow: 0 20px 50px rgba(0,0,0,0.9), inset 0 0 40px rgba(200,180,140,0.5); border-left: 4px solid #8a7055; position:relative; transform:translateY(20px); transition:transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);'

		      const title = document.createElement('h3')
		      title.textContent = 'Calliope 隐藏访客登记本'
		      title.style.cssText =
		        'margin:0 0 20px 0; font-size:18px; font-weight:700; border-bottom:1px dashed #8a7055; padding-bottom:10px; letter-spacing:0.1em;'

		      const content = document.createElement('div')
		      content.style.cssText = 'font-size:14px; line-height:2; color:#4b473f; min-height:120px;'

		      const close = document.createElement('span')
		      close.textContent = '×'
		      close.style.cssText =
		        'position:absolute; top:15px; right:20px; font-size:24px; cursor:pointer; color:#8a7055; transition:color 0.3s;'
		      close.onmouseenter = () => {
		        close.style.color = '#2a1f17'
		      }
		      close.onmouseleave = () => {
		        close.style.color = '#8a7055'
		      }

		      card.appendChild(close)
		      card.appendChild(title)
		      card.appendChild(content)
		      overlay.appendChild(card)
		      document.body.appendChild(overlay)

		      requestAnimationFrame(() => {
		        overlay.style.opacity = '1'
		        card.style.transform = 'translateY(0)'
		      })

		      const messages = [
		        '[旧书店访客 01] 这间书店的温度刚刚好。窗外的光打进来的时候，连屏幕上的代码都显得像是一首缓慢的长诗。',
		        '[旧书店访客 02] 听说这里的管理员是个没有心跳的仿生人，但他收藏了所有客人遗落的目光。这盏灯，一直亮着。',
		        '[系统管理员] 感谢您找到了这个隐藏的书页。无论外面的赛博世界多吵闹，这里永远为您留了一张带暖色台灯的桌子。',
		      ]
		      let msgIndex = 0

		      function typeMsg() {
		        if (msgIndex >= messages.length) return
		        const text = messages[msgIndex]
		        content.textContent = ''
		        let charIndex = 0

		        function typeChar() {
		          if (charIndex < text.length) {
		            content.textContent += text.charAt(charIndex)
		            charIndex++
		            typeTimeout = setTimeout(typeChar, 40)
		          } else {
		            msgIndex++
		            if (msgIndex < messages.length) typeTimeout = setTimeout(typeMsg, 4000)
		          }
		        }
		        typeChar()
		      }

		      setTimeout(typeMsg, 800)

		      function closeEgg() {
		        overlay.style.opacity = '0'
		        card.style.transform = 'translateY(20px)'
		        setTimeout(() => overlay.remove(), 500)
		        clearTimeout(typeTimeout)
		      }

		      close.onclick = closeEgg
		      overlay.onclick = (e) => {
		        if (e.target === overlay) closeEgg()
		      }
		    }

		    const onKeyEaster = (e) => {
		      const code = e.code
		      if (code && code.startsWith('Key')) {
		        keyBuffer += code.replace('Key', '').toLowerCase()
		      } else if (code === 'Backspace' || code === 'Enter' || code === 'Escape') {
		        keyBuffer = ''
		        return
		      } else {
		        return
		      }

		      if (keyBuffer.length > 30) keyBuffer = keyBuffer.slice(-30)

		      if (keyBuffer.includes('calliope') || keyBuffer.includes('muse') || keyBuffer.includes('miusi')) {
		        keyBuffer = ''
		        showEasterEgg()
		        return
		      }
		      if (keyBuffer.includes('atan') || keyBuffer.includes('shentan')) {
		        keyBuffer = ''
		        showSnowEffect()
		      }
		    }

		    /* 6) 环境音开关（Web Audio 实时合成，不依赖外部文件）
		     * 白天：雨声（布朗噪声 + 随机雨滴）
		     * 夜里：夜声（风/夜气床 + 远处虫鸣）
		     * 同一个按钮，随明暗档位换图标和声音。 */
		    const rainBtn = document.createElement('button')
		    rainBtn.id = 'calliope-rain-toggle'
		    rainBtn.type = 'button'
		    rainBtn.setAttribute('aria-pressed', 'false')
		    document.body.appendChild(rainBtn)

		    let rainCtx = null
		    const soundBuffers = {}
		    let soundSrc = null
		    let soundKind = null
		    let masterGain = null

		    /* 音量（0.2–1.6），滚轮调，记在 localStorage 里 */
		    let soundVolume = 1
		    try {
		      const saved = Number(window.localStorage?.getItem('calliope-sound-volume'))
		      if (Number.isFinite(saved) && saved >= 0.2 && saved <= 1.6) soundVolume = saved
		    } catch {
		      /* 隐私模式 / 无 storage：用默认值 */
		    }

		    /**
		     * 合成的缓冲普遍很轻（雨声原始 RMS 只有 ~0.017，等于 -43 dBFS，怎么加增益都闷），
		     * 这里统一归一化到目标 RMS，并顺手压住峰值防削波。
		     */
		    const normalizeBuffer = (buf, targetRms) => {
		      let sum = 0
		      let n = 0
		      let peak = 0
		      for (let ch = 0; ch < buf.numberOfChannels; ch++) {
		        const d = buf.getChannelData(ch)
		        for (let i = 0; i < d.length; i++) {
		          const v = d[i]
		          sum += v * v
		          if (Math.abs(v) > peak) peak = Math.abs(v)
		        }
		        n += d.length
		      }
		      const rms = Math.sqrt(sum / n)
		      if (rms <= 0) return buf
		      const k = Math.min(targetRms / rms, peak > 0 ? 0.95 / peak : 1)
		      for (let ch = 0; ch < buf.numberOfChannels; ch++) {
		        const d = buf.getChannelData(ch)
		        for (let i = 0; i < d.length; i++) d[i] *= k
		      }
		      return buf
		    }

		    /** 白天：雨声。 */
		    const buildRainBuffer = () => {
		      const len = 2 * rainCtx.sampleRate
		      const buf = rainCtx.createBuffer(2, len, rainCtx.sampleRate)
		      for (let ch = 0; ch < 2; ch++) {
		        const d = buf.getChannelData(ch)
		        let last = 0
		        let dropEnv = 0
		        for (let i = 0; i < len; i++) {
		          const white = Math.random() * 2 - 1
		          last = 0.995 * last + 0.005 * white
		          let sample = last * 4 * 0.15
		          if (dropEnv > 0) {
		            sample += Math.sin(i * 0.08) * 0.1 * dropEnv
		            dropEnv -= 0.02
		          } else if (Math.random() < 0.0001) {
		            dropEnv = 1
		          }
		          d[i] = sample
		        }
		      }
		      return normalizeBuffer(buf, 0.16)
		    }

		    /** 夜里：一层很轻的夜气床，上面零星几声远处的虫鸣（4kHz 短脉冲串）。 */
		    const buildNightBuffer = () => {
		      const seconds = 8
		      const sr = rainCtx.sampleRate
		      const len = seconds * sr
		      const buf = rainCtx.createBuffer(2, len, sr)
		      for (let ch = 0; ch < 2; ch++) {
		        const d = buf.getChannelData(ch)
		        // 夜气床：极低频的布朗噪声，只留一点"空气在动"的感觉
		        let last = 0
		        for (let i = 0; i < len; i++) {
		          const white = Math.random() * 2 - 1
		          last = 0.999 * last + 0.001 * white
		          d[i] = last * 0.9
		        }
		        // 虫鸣：每 0.7~1.6 秒一串，每串 4 个 12ms 脉冲
		        let t = Math.floor(sr * 0.3) + ch * Math.floor(sr * 0.11)
		        while (t < len - sr * 0.2) {
		          const base = 4000 + Math.random() * 700
		          const pulseLen = Math.floor(sr * 0.012)
		          for (let p = 0; p < 4; p++) {
		            const start = t + p * Math.floor(sr * 0.034)
		            for (let k = 0; k < pulseLen && start + k < len; k++) {
		              const env = Math.sin((k / pulseLen) * Math.PI)
		              d[start + k] += Math.sin((2 * Math.PI * base * k) / sr) * 0.05 * env
		            }
		          }
		          t += Math.floor(sr * (0.7 + Math.random() * 0.9))
		        }
		      }
		      return normalizeBuffer(buf, 0.12)
		    }

		    const SOUNDS = {
		      light: { icon: '💧', title: '雨声', cutoff: 1400, gain: 0.95, build: buildRainBuffer },
		      dark: { icon: '🌙', title: '夜声', cutoff: 5200, gain: 0.85, build: buildNightBuffer },
		    }
		    const soundSpec = () => SOUNDS[tone === 'dark' ? 'dark' : 'light']

		    const refreshSoundButton = () => {
		      const spec = soundSpec()
		      const on = rainBtn.getAttribute('aria-pressed') === 'true'
		      const pct = Math.round(soundVolume * 100)
		      rainBtn.textContent = spec.icon
		      rainBtn.title = (on ? '关闭' : '') + spec.title + '　音量 ' + pct + '%（滚轮调）'
		    }

		    const startSound = () => {
		      try {
		        const AC = window.AudioContext || window.webkitAudioContext
		        if (!AC) return
		        if (!rainCtx) rainCtx = new AC()
		        if (rainCtx.state === 'suspended') rainCtx.resume()
		        if (soundSrc) return

		        const kind = tone === 'dark' ? 'dark' : 'light'
		        const spec = SOUNDS[kind]
		        if (!soundBuffers[kind]) soundBuffers[kind] = spec.build()

		        soundSrc = rainCtx.createBufferSource()
		        soundSrc.buffer = soundBuffers[kind]
		        soundSrc.loop = true

		        const filter = rainCtx.createBiquadFilter()
		        filter.type = 'lowpass'
		        filter.frequency.value = spec.cutoff

		        const gain = rainCtx.createGain()
		        gain.gain.value = spec.gain

		        masterGain = rainCtx.createGain()
		        masterGain.gain.value = soundVolume

		        soundSrc.connect(filter)
		        filter.connect(gain)
		        gain.connect(masterGain)
		        masterGain.connect(rainCtx.destination)
		        soundSrc.start()
		        soundKind = kind
		      } catch {
		        /* 静默 */
		      }
		    }

		    const stopRain = () => {
		      try {
		        if (soundSrc) {
		          soundSrc.stop()
		          soundSrc.disconnect()
		          soundSrc = null
		        }
		      } catch {
		        /* 静默 */
		      }
		      soundKind = null
		    }

		    rainBtn.addEventListener('click', () => {
		      const on = rainBtn.getAttribute('aria-pressed') !== 'true'
		      rainBtn.setAttribute('aria-pressed', String(on))
		      refreshSoundButton()
		      if (on) startSound()
		      else stopRain()
		    })

		    /* 滚轮调音量：0.2–1.6，记在 localStorage，下次还用这个音量 */
		    rainBtn.addEventListener(
		      'wheel',
		      (e) => {
		        e.preventDefault()
		        const step = e.deltaY < 0 ? 0.1 : -0.1
		        soundVolume = Math.min(1.6, Math.max(0.2, Math.round((soundVolume + step) * 10) / 10))
		        if (masterGain && rainCtx) {
		          try {
		            masterGain.gain.setTargetAtTime(soundVolume, rainCtx.currentTime, 0.05)
		          } catch {
		            /* 静默 */
		          }
		        }
		        try {
		          window.localStorage?.setItem('calliope-sound-volume', String(soundVolume))
		        } catch {
		          /* 静默 */
		        }
		        refreshSoundButton()
		      },
		      { passive: false },
		    )
		    refreshSoundButton()

		    /* 档位变了：正在放的话就地换成另一档的声音 */
		    onToneChanged = () => {
		      const wasOn = rainBtn.getAttribute('aria-pressed') === 'true'
		      refreshSoundButton()
		      if (wasOn && soundKind !== null) {
		        stopRain()
		        startSound()
		      }
		    }

		    /* 7) 狗爪印 */
		    const paw = document.createElement('div')
		    paw.id = 'calliope-paw'
		    document.body.appendChild(paw)

		    /* 7) 动画循环 */
		    let rafId
		    let toneTimer

		    /** 判断某点是否落在 225deg 的光束内（0–1）。 */
		    function getBeamLight(x, y, w, h) {
		      const t = (w - x + y) / (w + h)
		      if (t > 0.15 && t < 0.46) {
		        return Math.min(1, Math.min(t - 0.15, 0.46 - t) / 0.04)
		      }
		      if (t > 0.60 && t < 0.81) {
		        return Math.min(1, Math.min(t - 0.60, 0.81 - t) / 0.04) * 0.6
		      }
		      return 0
		    }

		    function draw() {
		      const now = performance.now()

		      /* 省电两件事：后台不画；帧率按是否在前台限流。 */
		      if (typeof document.hidden === 'boolean' && document.hidden) {
		        lastFrameAt = now
		        rafId = requestAnimationFrame(draw)
		        return
		      }
		      const focused = typeof document.hasFocus !== 'function' || document.hasFocus()
		      /* 暗档只有浮尘在动，它最怕跳帧，所以给到 30fps；亮档的雨 20fps 就够。 */
		      const minGap = focused ? (tone === 'dark' ? 1000 / 30 : FRAME_MS_ACTIVE) : FRAME_MS_IDLE
		      if (now - lastFrameAt < minGap - 1.5) {
		        rafId = requestAnimationFrame(draw)
		        return
		      }
		      lastFrameAt = now

		      ctx2d.clearRect(0, 0, width, height)
		      const [dr, dg, db] = DUST_COLOR[tone] || DUST_COLOR.dark

		      /* 画布是 0.5 倍分辨率、由 CSS 拉满窗口：所有"尺寸类"参数（线宽、点半径、
		       * 雨丝长度）都要乘 rs 补偿，否则粒子会被放大成两倍、看着一坨一坨的。 */
		      const rs = RENDER_SCALE

		      /* 分桶批量绘制：雨丝和水珠按透明度归到 4 个桶，一桶只发一次绘制调用。
		       * 之前是每颗粒子各 beginPath/stroke/fill —— 110 次 stroke + 最多 180 次 fill，
		       * 核显光在这上面的调用开销就占大头。 */
		      const rainBuckets = [[], [], [], []]
		      const splashBuckets = [[], [], [], []]

		      for (const p of particles) {
		        if (tone === 'light') {
		          /* ── 雨滴：重力大、落得快、鼠标会把它们拨开 ── */
		          p.vy += 0.12
		          p.vy *= 0.995
		          p.vx *= 0.99

		          const dx = p.x - mouse.x
		          const dy = p.y - mouse.y
		          const dist = Math.sqrt(dx * dx + dy * dy)
		          if (dist < 100 && dist > 0.01) {
		            const force = (100 - dist) / 100
		            p.vx += (dx / dist) * force * 3
		          }

		          if (p.vy > 6) p.vy = 6
		          if (p.vx > 4) p.vx = 4
		          if (p.vx < -4) p.vx = -4

		          p.x += p.vx
		          p.y += p.vy

		          /* ── 撞到底部「窗台」：反弹 + 溅水珠 + 涟漪 ── */
		          const sill = height - RAIN.sillInset
		          if (p.y >= sill && p.vy > 0) {
		            p.y = sill
		            spawnSplash(p.x, sill, p.vx, p.vy)
		            if (p.vy > RAIN.minBounceVy) {
		              // 还有动能：弹起来，等下再落回
		              p.vy = -p.vy * RAIN.bounce
		              p.vx += (Math.random() - 0.5) * 1.4
		            } else {
		              // 快停了：归位到顶部重新落，避免在水面上哆嗦
		              p.y = -10
		              p.x = Math.random() * width
		              p.vy = Math.random() * 2 + 2
		              p.vx = 0
		            }
		          }

		          if (p.y > height + 10) {
		            p.y = -10
		            p.x = Math.random() * width
		            p.vy = Math.random() * 2 + 2
		            p.vx = 0
		          }
		          if (p.x > width + 10) p.x = -10
		          if (p.x < -10) p.x = width + 10

		          /* 雨丝先攒着，循环结束后按桶一次描边。
		           * 画布是 0.5 倍分辨率再被 CSS 拉满，所以长度要乘 rs 才能保持原来的视觉尺寸。 */
		          const alpha = Math.min(1, p.baseOpacity * 1.5)
		          rainBuckets[Math.min(3, Math.floor(alpha * 4))].push(
		            p.x,
		            p.y,
		            p.x - p.vx * 0.55 * rs,
		            p.y - p.vy * 1.8 * rs,
		          )
		        } else {
		          /* ── 尘埃：缓慢漂浮、被光点亮、受鼠标风场影响 ── */
		          p.vx *= 0.9
		          p.vy *= 0.9
		          p.vy += 0.02

		          const dx = p.x - mouse.x
		          const dy = p.y - mouse.y
		          const dist = Math.sqrt(dx * dx + dy * dy)
		          if (dist < 150 && dist > 0.01) {
		            const speed = Math.sqrt(mouse.vx * mouse.vx + mouse.vy * mouse.vy)
		            const force = (150 - dist) / 150
		            p.vx += (dx / dist) * force * (speed * 0.015)
		            p.vy += (dy / dist) * force * (speed * 0.015)
		          }

		          if (p.vy > 1.2) p.vy = 1.2
		          if (p.vy < -1.2) p.vy = -1.2
		          if (p.vx > 1.2) p.vx = 1.2
		          if (p.vx < -1.2) p.vx = -1.2

		          p.x += p.vx + Math.sin(p.phase) * 0.2
		          p.y += p.vy

		          if (p.y > height + 10) {
		            p.y = -10
		            p.x = Math.random() * width
		          }
		          if (p.x > width + 10) p.x = -10
		          if (p.x < -10) p.x = width + 10

		          p.phase += p.phaseSpeed
		          const light = getBeamLight(p.x, p.y, width, height)
		          const radius = p.radius * (1 + light * 0.3) * rs
		          const opacity = Math.min(1, p.baseOpacity * (0.4 + light * 1.8))

		          /* shadowBlur 在 2D canvas 上非常贵（核显直接翻倍），这点"光晕"不值得。 */
		          ctx2d.shadowBlur = 0
		          ctx2d.beginPath()
		          ctx2d.arc(p.x, p.y, radius, 0, Math.PI * 2)
		          ctx2d.fillStyle = `rgba(${dr}, ${dg}, ${db}, ${opacity})`
		          ctx2d.fill()
		        }
		      }

		      /* ── 撞击水花：小水珠下落淡出 + 涟漪扩散 ── */
		      if (tone === 'light') {
		        ctx2d.shadowBlur = 0
		        for (let i = splashes.length - 1; i >= 0; i--) {
		          const s = splashes[i]
		          s.vy += RAIN.splashGravity
		          s.x += s.vx
		          s.y += s.vy
		          s.life -= 1
		          if (s.life <= 0 || s.y > height) {
		            splashes.splice(i, 1)
		            continue
		          }
		          const a = (s.life / s.max) * 0.6
		          splashBuckets[Math.min(3, Math.floor(a * 4))].push(s.x, s.y)
		        }
		        for (let i = ripples.length - 1; i >= 0; i--) {
		          const r = ripples[i]
		          r.life -= 1
		          if (r.life <= 0) {
		            ripples.splice(i, 1)
		            continue
		          }
		          const t = 1 - r.life / r.max
		          const rad = (2 + t * 13) * rs
		          ctx2d.beginPath()
		          ctx2d.strokeStyle = `rgba(${dr}, ${dg}, ${db}, ${(1 - t) * 0.38})`
		          ctx2d.lineWidth = 0.8 * rs
		          ctx2d.ellipse(r.x, r.y, rad, rad * 0.32, 0, 0, Math.PI * 2)
		          ctx2d.stroke()
		        }

		        /* 雨丝 + 水珠：每桶一次绘制调用（总共 8 次，而不是原来的 290 次） */
		        ctx2d.lineWidth = rs
		        for (let b = 0; b < 4; b++) {
		          const seg = rainBuckets[b]
		          if (seg.length) {
		            ctx2d.beginPath()
		            for (let i = 0; i < seg.length; i += 4) {
		              ctx2d.moveTo(seg[i], seg[i + 1])
		              ctx2d.lineTo(seg[i + 2], seg[i + 3])
		            }
		            ctx2d.strokeStyle = `rgba(${dr}, ${dg}, ${db}, ${(b + 1) * 0.25})`
		            ctx2d.stroke()
		          }
		          const dots = splashBuckets[b]
		          if (dots.length) {
		            const r = 1.3 * rs
		            ctx2d.beginPath()
		            for (let i = 0; i < dots.length; i += 2) {
		              ctx2d.moveTo(dots[i] + r, dots[i + 1])
		              ctx2d.arc(dots[i], dots[i + 1], r, 0, Math.PI * 2)
		            }
		            ctx2d.fillStyle = `rgba(${dr}, ${dg}, ${db}, ${(b + 1) * 0.15})`
		            ctx2d.fill()
		          }
		        }
		      } else {
		        // 暗档没有雨：切档时不留残影
		        if (splashes.length) splashes.length = 0
		        if (ripples.length) ripples.length = 0
		      }

		      mouse.vx *= 0.8
		      mouse.vy *= 0.8
		      ctx2d.shadowBlur = 0
		      rafId = requestAnimationFrame(draw)
		    }

		    /* 8) 挂监听 + 起循环 */
		    window.addEventListener('resize', resize, { passive: true })
		    window.addEventListener('mousemove', onMouseMove, { passive: true })
		    window.addEventListener('keydown', onKeyShake, { passive: true })
		    window.addEventListener('keydown', onKeyEaster)
		    toneTimer = setInterval(syncTone, TONE_POLL_MS)
		    draw()

		    /* 9) 卸载：把注入的一切撤干净 */
		    return () => {
		      cancelAnimationFrame(rafId)
		      clearInterval(toneTimer)
		      clearTimeout(typeTimeout)
		      if (typeof themeOff === 'function') themeOff()

		      window.removeEventListener('resize', resize)
		      window.removeEventListener('mousemove', onMouseMove)
		      window.removeEventListener('keydown', onKeyShake)
		      window.removeEventListener('keydown', onKeyEaster)

		      style.remove()
		      sky.remove()
		      noise.remove()
		      beam.remove()
		      canvas.remove()
		      paw.remove()
		      stopRain()
		      rainBtn.remove()
		      if (rainCtx) { try { rainCtx.close() } catch { /* 静默 */ } }
		      document.getElementById('calliope-egg')?.remove()
		      document.getElementById('calliope-trigger-text')?.remove()
		      document.querySelectorAll('.calliope-snow').forEach((el) => el.remove())
		      root.removeAttribute(TONE_ATTR)
		    }
		  }, 'calliope-ink-skin: atmosphere')
		}

		exports.name = 'calliope-ink-skin'
		exports.inject = ['theme']
		exports.apply = apply
		/* 给 tools/preview.mjs / 自检用：让预览页和真机吃同一份配方。 */
		exports.__internals = { PAIRS, TOKENS, L, D, SOURCE }

		return module.exports;
	},
});
