/**
 * 按**客户端加载器**的方式把 lib/client.js 读进来。
 *
 * 这一步故意不直接读 src：自检要验的是「装进客户端的那份东西」，也就是带
 * __ModuleLoader__ 外壳的构建产物。壳写错了（id 不等于包名、factory 没返回
 * exports、包漏了），这里会先炸，而不是等到插件页标红。
 *
 * 与 dsh-ink-skin 的版本有一处关键不同：那个皮肤只碰 `theme` 服务，而这个
 * 合并版还要碰 `window` / `document`（氛围层）。所以这里**不把 window 当形参
 * 传进求值域**——传给 factory 的求值域里 `window` 必须是真正的全局 window，
 * 否则 `window.addEventListener` 会被一个只有 `__ModuleLoader__` 的对象遮蔽，
 * 气氛层直接崩。（这是自检先抓到的真实差异。）
 *
 * 用法：
 *   import { loadBundle } from './load-bundle.mjs'
 *   const { id, exports } = loadBundle({ window: myFakeWindow })
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * 求值 bundle，返回它注册到加载器里的 id 和导出的模块对象。
 *
 * @param {{ window?: Record<string, unknown> }} [scope] - 用作全局 `window` 的 stub（自检注入）。
 * @returns {{ id: string, exports: Record<string, unknown> }}
 */
export function loadBundle(scope = {}) {
  const source = readFileSync(join(root, 'lib/client.js'), 'utf8')
  /** 加载器收到的注册条目；多于一条说明 bundle 注册了不止一个模块。 */
  const registrations = []

  const win = scope.window ?? {}
  win.__ModuleLoader__ = {
    load: (registration) => {
      registrations.push(registration)
    },
  }
  // 让求值域里的裸 `window` 指向这个对象（浏览器里它就是全局 window）。
  globalThis.window = win

  // eslint-disable-next-line no-new-func
  new Function(source)()

  if (registrations.length !== 1) {
    throw new Error(`bundle 应该只注册一个模块，实际注册了 ${registrations.length} 个`)
  }
  const [{ id, factory }] = registrations
  if (typeof factory !== 'function') throw new Error('bundle 的 registration.factory 不是函数')

  // 这个 bundle 不 require 任何模块：它只碰 theme 服务 + DOM。
  const exports = factory(() => {
    throw new Error('bundle 不该 require 任何模块')
  })

  if (typeof exports !== 'object' || exports === null) {
    throw new Error('bundle 的 factory 没有返回 exports 对象')
  }
  return { id, exports }
}
