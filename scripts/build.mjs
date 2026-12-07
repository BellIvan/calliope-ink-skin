#!/usr/bin/env node
/**
 * 把 src/client.js 包成客户端加载器认识的形状 —— 生成 lib/client.js。
 *
 * 客户端不是 `import` 这个包，而是 eval 一段脚本、然后问它「你向
 * `window.__ModuleLoader__.load` 注册了什么」。只写 `exports.apply = ...`
 * 的文件执行完什么也没注册，插件页会标红：
 *
 *   client-modules: could not load "<pkg>": ... loaded without registering
 *   "<pkg>" via __ModuleLoader__.load
 *
 * `id` 必须逐字等于 package.json 的 name，对不上同样会被判「没有注册」。
 *
 * 用法：node scripts/build.mjs [--check]
 *   --check  只比对 lib 与 src 是否一致，不写文件
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const source = readFileSync(join(root, 'src/client.js'), 'utf8')

/** 每一行往右缩进一层，除空行外都不留尾随空格。 */
function indent(text, prefix) {
  return text
    .split('\n')
    .map((line) => (line.trim() === '' ? '' : prefix + line))
    .join('\n')
}

const banner = `/**
 * calliope-ink-skin — 客户端 bundle（构建产物，不要直接改）。
 *
 * 源码在 src/client.js，由 scripts/build.mjs 包上加载器要求的
 * window.__ModuleLoader__.load({ id, factory }) 外壳。
 * 改配色或装饰请改 src/client.js，然后 npm run build。
 */
`

const output = `${banner}window.__ModuleLoader__.load({
\tid: ${JSON.stringify(pkg.name)},
\tfactory: (require) => {
\t\tvar module = { exports: {} };
\t\tvar exports = module.exports;
${indent(source, '\t\t')}
\t\treturn module.exports;
\t},
});
`

const target = join(root, 'lib/client.js')

if (process.argv.includes('--check')) {
  let current = ''
  try {
    current = readFileSync(target, 'utf8')
  } catch {
    process.stdout.write('build --check: lib/client.js 不存在\n')
    process.exit(1)
  }
  if (current !== output) {
    process.stdout.write('build --check: lib/client.js 与 src/client.js 不同步，跑 npm run build\n')
    process.exit(1)
  }
  process.stdout.write('build --check: 同步\n')
} else {
  // lib/ 可能还不存在（首次构建）。
  mkdirSync(join(root, 'lib'), { recursive: true })
  writeFileSync(target, output, 'utf8')
  process.stdout.write(`build: lib/client.js  ${output.length} 字节  (id: ${pkg.name})\n`)
}
