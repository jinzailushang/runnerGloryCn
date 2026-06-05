import { describe, expect, it } from 'vitest'
import { parseAssetPayload, MAX_GEO_BYTES } from '~/server/utils/assetPayload'

describe('parseAssetPayload', () => {
  it('合法 payload 通过校验', () => {
    const payload = parseAssetPayload({
      phone: '13800138000',
      geo: [[0, 0], [100, 200]],
      styleId: 1,
      meta: { distance: 10 },
    })
    expect(payload.phone).toBe('13800138000')
    expect(payload.styleId).toBe(1)
  })

  it('非法手机号抛出 400', () => {
    expect(() =>
      parseAssetPayload({
        phone: '123',
        geo: [[0, 0]],
        styleId: 0,
        meta: {},
      }),
    ).toThrow(/invalid phone/)
  })

  it('geo 超限抛出 413', () => {
    const hugeGeo = Array.from({ length: 3000 }, () => [99999, 99999])
    expect(() =>
      parseAssetPayload({
        phone: '13800138000',
        geo: hugeGeo,
        styleId: 0,
        meta: {},
      }),
    ).toThrow(/geo too large/)
    expect(JSON.stringify(hugeGeo).length).toBeGreaterThan(MAX_GEO_BYTES)
  })

  it('缺省 styleId / meta 使用默认值', () => {
    const payload = parseAssetPayload({
      phone: '13800138000',
      geo: [[1, 2]],
      styleId: undefined as unknown as number,
      meta: undefined as unknown as Record<string, unknown>,
    })
    expect(payload.styleId).toBe(0)
    expect(payload.meta).toEqual({})
  })
})
