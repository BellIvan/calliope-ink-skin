#!/usr/bin/env node
/**
 * 自检：不装客户端，直接验「加载器拿到 lib/client.js 时会发生什么」。
 *
 * 两段：
 *   ① 注册形状 —— id 逐字等于包名，exports 有 name/inject/apply；
 *   ② 真跑一遍 apply —— 用最小 DOM stub 模拟浏览器，检查：
 *        · token 层恰好叠一层，source 是 calliope-ink-skin，每个 token 是 {light,dark}；
 *        · 氛围层真的注入了 style / 纸纹 / 光束 / 浮尘画布 / 狗爪，并挂上监听；
 *        · 明暗判定生效（`<html data-calliope-tone>`）；
 *        · disposer 能把注入的东西全部撤干净。
 *
 * 注意顺序：必须**先**建好 DOM stub 并装到 globalThis，再 `loadBundle`——
 * 合并版会碰 window，求值域里的 `window` 得是真的 stub。
 *
 * 用法：node tools/selfcheck.mjs
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadBundle } from './load-bundle.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

const failures = []
const check = (name, ok, detail = '') => {
  if (!ok) failures.push(name)
  process.stdout.write(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${detail === '' ? '' : `  (${detail})`}\n`)
}

process.stdout.write('\ncalliope-ink-skin 自检\n')

/* ── ① 最小 DOM stub（必须先于 loadBundle） ─────────────────────────────── */

function makeDom() {
  const created = []
  const make2d = () => ({
    clearRect() {},
    beginPath() {},
    arc() {},
    fill() {},
    fillStyle: '',
    shadowBlur: 0,
    shadowColor: '',
  })

  const makeNode = (tagName) => {
    const node = {
      tagName,
      id: '',
      className: '',
      textContent: '',
      style: { cssText: '' },
      attributes: {},
      children: [],
      parentNode: null,
      removed: false,
      appendChild(child) {
        this.children.push(child)
        child.parentNode = this
        return child
      },
      removeChild(child) {
        this.children = this.children.filter((c) => c !== child)
        return child
      },
      remove() {
        if (this.parentNode) this.parentNode.removeChild(this)
        this.removed = true
      },
      addEventListener() {},
      removeEventListener() {},
      getContext() {
        return make2d()
      },
      setAttribute(name, value) {
        this.attributes[name] = value
      },
      removeAttribute(name) {
        delete this.attributes[name]
      },
      getAttribute(name) {
        return Object.prototype.hasOwnProperty.call(this.attributes, name) ? this.attributes[name] : null
      },
      hasAttribute(name) {
        return Object.prototype.hasOwnProperty.call(this.attributes, name)
      },
    }
    created.push(node)
    return node
  }

  const head = makeNode('head')
  const body = makeNode('body')
  const documentElement = makeNode('html')

  const document = {
    documentElement,
    head,
    body,
    createElement: makeNode,
    getElementById: (wanted) => created.find((n) => n.id === wanted && !n.removed) ?? null,
    querySelectorAll: () => [],
  }

  const listeners = []
  const window = {
    innerWidth: 1280,
    innerHeight: 800,
    addEventListener(type) {
      listeners.push(type)
    },
    removeEventListener(type) {
      const i = listeners.indexOf(type)
      if (i >= 0) listeners.splice(i, 1)
    },
  }

  return { document, window, listeners, head, body, documentElement }
}

const dom = makeDom()
globalThis.document = dom.document
// 让「明暗判定」读到一个确定的暗档底色。
globalThis.getComputedStyle = () => ({ getPropertyValue: () => '#141310' })
// 动画与定时器一律不真跑，避免自检挂住。
globalThis.requestAnimationFrame = () => 1
globalThis.cancelAnimationFrame = () => {}
globalThis.setTimeout = () => 1
globalThis.clearTimeout = () => {}
globalThis.setInterval = () => 1
globalThis.clearInterval = () => {}

/* ── ② 注册形状 ─────────────────────────────────────────────────────────── */

const { id, exports: client } = loadBundle({ window: dom.window })

check('注册的 id 等于包名', id === pkg.name, `${id} vs ${pkg.name}`)
check('exports.apply 是函数', typeof client.apply === 'function')
check('exports.name 等于包名', client.name === pkg.name, String(client.name))
check('exports.inject 依赖 theme', Array.isArray(client.inject) && client.inject.includes('theme'))

/* ── ③ 真跑一遍 apply ───────────────────────────────────────────────────── */

const layers = []
const effects = []
const disposers = []
/** 假的「当前色档」，测试里可以随时翻。 */
let scheme = 'dark'
/** 记下 theme/change 的订阅：用来模拟宿主切主题，并检查卸载时是否退订。 */
const themeHandlers = []

const fakeCtx = {
  theme: {
    getTheme() {
      return { active: { colorScheme: scheme } }
    },
    overrideTokens(source, tokens) {
      layers.push({ source, tokens })
      return () => {
        layers.pop()
      }
    },
  },
  on(event, cb) {
    themeHandlers.push({ event, cb })
    return () => {
      const i = themeHandlers.findIndex((h) => h.cb === cb)
      if (i >= 0) themeHandlers.splice(i, 1)
    }
  },
  effect(body, label) {
    effects.push(label)
    const disposer = body()
    disposers.push(disposer)
    return disposer
  },
}

let threw = null
try {
  client.apply(fakeCtx)
} catch (e) {
  threw = e
}
check('apply() 不抛异常', threw === null, threw ? String(threw && threw.message) : '')
check('挂了两层 effect（token + 氛围）', effects.length === 2, effects.join(' | '))

/* ── ④ token 层 ─────────────────────────────────────────────────────────── */

check('恰好叠了一层 token', layers.length === 1, String(layers.length))
const layer = layers[0] ?? { source: null, tokens: {} }
check('source 是 calliope-ink-skin', layer.source === 'calliope-ink-skin', String(layer.source))

const names = Object.keys(layer.tokens)
check('token 数量 ≥ 120', names.length >= 120, String(names.length))

const badShape = names.filter((n) => {
  const v = layer.tokens[n]
  return typeof v !== 'object' || v === null || typeof v.light !== 'string' || typeof v.dark !== 'string'
})
check('每个 token 都是 { light, dark } 字符串对', badShape.length === 0, badShape.join(',') || 'none')

const sizeLike = /^(none|transparent|-?[\d.]+px|[\d.]+(px )?)/i
/** 天生与明暗无关的类别：字体族、圆角、材质。 */
const toneIndependent = /font-family|font-mono|radius|backdrop-filter|mask-blur/
const sameValue = names.filter((n) => {
  const v = layer.tokens[n]
  if (v.light !== v.dark) return false
  if (toneIndependent.test(n)) return false
  // 圆角、材质、几何类两档本来就该同值；颜色类同值才是漏了一档。
  return !sizeLike.test(v.light) && !/^(none|transparent)$/.test(v.light)
})
check('明暗两档不是同一个值（几何/材质类除外）', sameValue.length === 0, sameValue.join(',') || 'none')

const emptyValue = names.filter((n) => layer.tokens[n].light.trim() === '' || layer.tokens[n].dark.trim() === '')
check('没有空值', emptyValue.length === 0)

/* ── ⑤ 氛围层 ───────────────────────────────────────────────────────────── */

check('注入了样式表', dom.head.children.some((n) => n.id === 'calliope-ink-style'))

/* 样式表内容：模板里写过反引号/插值，构建可能悄悄产出空串，这里钉住几条。 */
const styleNode = dom.head.children.find((n) => n.id === 'calliope-ink-style')
const css = styleNode ? String(styleNode.textContent) : ''
check('样式表内容非空', css.length > 1000, String(css.length))
check('样式表里没有展开失败的 undefined', css.includes('undefined') === false)
check(
  '样式表含氛围层选择器',
  css.includes('#calliope-dust-canvas') && css.includes('data-calliope-tone'),
)
check(
  '样式表含字体两条腿（正文 var + 代码 var）',
  css.includes('--dsh-font-family-text') && css.includes('--ds-font-family-code'),
)
check(
  '样式表含天空层（且不是负 z-index）',
  css.includes('#calliope-sky') && !/#calliope-sky\s*\{[^}]*z-index:\s*-/.test(css),
)
check('注入了纸纹层', dom.body.children.some((n) => n.id === 'calliope-noise'))
check('注入了光束层', dom.body.children.some((n) => n.id === 'calliope-beam'))
check('注入了浮尘画布', dom.body.children.some((n) => n.id === 'calliope-dust-canvas'))
check('注入了狗爪印', dom.body.children.some((n) => n.id === 'calliope-paw'))
check(
  '明暗判定写进了 <html data-calliope-tone>',
  dom.documentElement.attributes['data-calliope-tone'] === 'dark',
  String(dom.documentElement.attributes['data-calliope-tone']),
)
for (const type of ['resize', 'mousemove', 'keydown']) {
  check(`挂上了 ${type} 监听`, dom.listeners.includes(type))
}

/* 主题切换：宿主发 theme/change 时，装饰必须跟着换档（雨丝 / 爪印都靠它）。 */
check('订阅了 theme/change', themeHandlers.some((h) => h.event === 'theme/change'))

const fireTheme = () =>
  themeHandlers.filter((h) => h.event === 'theme/change').forEach((h) => h.cb({ active: { colorScheme: scheme } }))

scheme = 'light'
fireTheme()
check(
  '宿主切到 light 后 tone 跟着变',
  dom.documentElement.attributes['data-calliope-tone'] === 'light',
  String(dom.documentElement.attributes['data-calliope-tone']),
)

scheme = 'dark'
fireTheme()
check(
  '切回 dark 也跟得上',
  dom.documentElement.attributes['data-calliope-tone'] === 'dark',
  String(dom.documentElement.attributes['data-calliope-tone']),
)

/* ── ⑥ 卸载要干净 ───────────────────────────────────────────────────────── */

for (const dispose of disposers) if (typeof dispose === 'function') dispose()

check('样式表已移除', dom.head.children.length === 0, String(dom.head.children.length))
check('注入的节点已全部移除', dom.body.children.length === 0, String(dom.body.children.length))
check('tone 属性已移除', dom.documentElement.attributes['data-calliope-tone'] === undefined)
check('监听器已全部摘掉', dom.listeners.length === 0, dom.listeners.join(','))
check('卸掉了 theme/change 订阅', themeHandlers.length === 0, String(themeHandlers.length))

process.stdout.write(
  failures.length === 0
    ? `\n自检通过：${names.length} 个 token，氛围层注入 / 卸载正常\n`
    : `\n自检失败：${failures.length} 项\n`,
)
process.exit(failures.length === 0 ? 0 : 1)
