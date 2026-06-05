import { describe, expect, it } from 'vitest'
import { createOutTradeNo, PAY_AMOUNT } from '~/server/utils/payConstants'
import {
  calcPaidExpireAt,
  isAmountMatched,
  isPaymentSuccess,
  isWebhookTimestampValid,
  parseCallbackAmount,
  parseOutTradeNo,
} from '~/server/utils/payWebhook'

describe('payWebhook 解析工具', () => {
  it('解析商户订单号', () => {
    expect(parseOutTradeNo({ trade_order_id: 'RG123' })).toBe('RG123')
    expect(parseOutTradeNo({ out_trade_no: 'RG456' })).toBe('RG456')
  })

  it('解析回调金额', () => {
    expect(parseCallbackAmount({ total_fee: '9.90' })).toBe(9.9)
    expect(parseCallbackAmount({ money: '10' })).toBe(10)
  })

  it('判断支付成功状态', () => {
    expect(isPaymentSuccess({ status: 'OD' })).toBe(true)
    expect(isPaymentSuccess({ trade_status: 'SUCCESS' })).toBe(true)
    expect(isPaymentSuccess({ status: 'WP' })).toBe(false)
  })

  it('金额匹配允许 1 分误差', () => {
    expect(isAmountMatched(9.9, 9.9)).toBe(true)
    expect(isAmountMatched(9.9, 9.91)).toBe(true)
    expect(isAmountMatched(9.9, 10)).toBe(false)
  })
})

describe('isWebhookTimestampValid', () => {
  it('10 位秒级时间戳在 5 分钟内有效', () => {
    const nowSec = String(Math.floor(Date.now() / 1000))
    expect(isWebhookTimestampValid({ time: nowSec })).toBe(true)
  })

  it('过期时间戳无效', () => {
    const old = String(Math.floor(Date.now() / 1000) - 600)
    expect(isWebhookTimestampValid({ time: old })).toBe(false)
  })

  it('无时间戳时放行（兼容旧回调）', () => {
    expect(isWebhookTimestampValid({})).toBe(true)
  })
})

describe('createOutTradeNo', () => {
  it('长度不超过 32 且唯一', () => {
    const a = createOutTradeNo()
    const b = createOutTradeNo()
    expect(a.length).toBeLessThanOrEqual(32)
    expect(a).not.toBe(b)
    expect(a.startsWith('RG')).toBe(true)
  })
})

describe('calcPaidExpireAt', () => {
  it('延长指定天数', () => {
    const expire = new Date(calcPaidExpireAt(30))
    const diffDays = (expire.getTime() - Date.now()) / (24 * 3600 * 1000)
    expect(diffDays).toBeGreaterThan(29)
    expect(diffDays).toBeLessThan(31)
  })
})

describe('PAY_AMOUNT', () => {
  it('默认售价 9.9 元', () => {
    expect(PAY_AMOUNT).toBe(9.9)
  })
})
