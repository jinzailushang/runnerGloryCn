import { describe, expect, it } from 'vitest'
import {
  buildHupijiaoSign,
  buildSignPayload,
  createNonceStr,
  timingSafeEqualHex,
  verifyHupijiaoSign,
} from '~/server/utils/hupijiaoSign'

describe('buildSignPayload', () => {
  it('排除 hash 与空值并按 ASCII 排序', () => {
    const payload = buildSignPayload({
      hash: 'ignored',
      time: '1700000000',
      appid: '20210001',
      empty: '',
      nonce_str: 'abc123',
    })
    expect(payload).toBe('appid=20210001&nonce_str=abc123&time=1700000000')
  })
})

describe('buildHupijiaoSign / verifyHupijiaoSign', () => {
  const secret = 'test_app_secret_32chars_long!!'

  it('生成与文档一致的 MD5 签名', () => {
    const params = {
      appid: '20210001',
      time: '1700000000',
      nonce_str: 'abc123',
      hash: '',
    }
    params.hash = buildHupijiaoSign(params, secret)
    expect(verifyHupijiaoSign(params, secret)).toBe(true)
  })

  it('篡改参数后验签失败', () => {
    const params = {
      appid: '20210001',
      time: '1700000000',
      nonce_str: 'abc123',
      hash: buildHupijiaoSign(
        { appid: '20210001', time: '1700000000', nonce_str: 'abc123' },
        secret,
      ),
    }
    params.time = '1700000001'
    expect(verifyHupijiaoSign(params, secret)).toBe(false)
  })

  it('缺少 hash 时验签失败', () => {
    expect(
      verifyHupijiaoSign({ appid: 'x', time: '1', nonce_str: 'n' }, secret),
    ).toBe(false)
  })
})

describe('timingSafeEqualHex', () => {
  it('相等 hex 返回 true', () => {
    expect(timingSafeEqualHex('abc', 'ABC')).toBe(true)
  })

  it('长度不同返回 false', () => {
    expect(timingSafeEqualHex('abc', 'abcd')).toBe(false)
  })
})

describe('createNonceStr', () => {
  it('生成指定长度随机串', () => {
    const a = createNonceStr(16)
    const b = createNonceStr(16)
    expect(a).toHaveLength(16)
    expect(b).toHaveLength(16)
    expect(a).not.toBe(b)
  })
})
