/**
 * calliope-ink-skin — 宿主半边。
 *
 * 空转是设计决定：这套皮肤不需要宿主。配色走 `theme.overrideTokens`，
 * 氛围层是纯浏览器 DOM/Canvas，两半都在客户端，不需要任何服务、路由或存档。
 *
 * @module calliope-ink-skin
 */

export const name = 'calliope-ink-skin'

/**
 * 宿主插件体：不挂服务、不注册路由。
 *
 * @param ctx - 宿主 cordis 上下文（未使用）。
 */
export function apply(ctx) {
  void ctx
}
