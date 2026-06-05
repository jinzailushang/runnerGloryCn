import { describe, expect, it } from 'vitest'
import {
  aggregateErrorStats,
  aggregateOrders,
  buildBriefText,
  calcSinceIso,
  MONITORED_ERROR_TYPES,
  verifyCronAuth,
} from '../supabase/functions/_shared/nightlyBrief'

const FIXED_NOW = new Date('2026-06-05T13:00:00.000Z')

describe('calcSinceIso', () => {
  it('默认回溯 24 小时', () => {
    const since = calcSinceIso(24, FIXED_NOW)
    expect(since).toBe('2026-06-04T13:00:00.000Z')
  })

  it('支持自定义小时数', () => {
    const since = calcSinceIso(1, FIXED_NOW)
    expect(since).toBe('2026-06-05T12:00:00.000Z')
  })
})

describe('aggregateOrders', () => {
  it('空数组返回全零', () => {
    expect(aggregateOrders([])).toEqual({
      intent: 0,
      paidCount: 0,
      paidAmount: 0,
    })
  })

  it('统计意向点击与真实付费', () => {
    const stats = aggregateOrders([
      { amount: 9.9, status: 'DEGRADED_INTENT', click_intent: true },
      { amount: 9.9, status: 'PAID', click_intent: false },
      { amount: '9.90', status: 'PAID', click_intent: true },
      { amount: 9.9, status: 'PENDING', click_intent: false },
    ])
    expect(stats).toEqual({
      intent: 2,
      paidCount: 2,
      paidAmount: 19.8,
    })
  })
})

describe('aggregateErrorStats', () => {
  it('空数组返回全零', () => {
    expect(aggregateErrorStats([])).toEqual({
      ocr: 0,
      encode: 0,
      recover: 0,
      pay: 0,
    })
  })

  it('按类型累加并忽略未知事件', () => {
    const stats = aggregateErrorStats([
      { type: 'OCR_FAIL' },
      { type: 'OCR_FAIL' },
      { type: 'ENCODE_FAIL' },
      { type: 'RECOVER_FAIL' },
      { type: 'PAYMENT_CALLBACK_FAIL' },
      { type: 'INTENT_LOCK' },
    ])
    expect(stats).toEqual({
      ocr: 2,
      encode: 1,
      recover: 1,
      pay: 1,
    })
  })

  it('监控类型列表与文档一致', () => {
    expect(MONITORED_ERROR_TYPES).toEqual([
      'OCR_FAIL',
      'ENCODE_FAIL',
      'RECOVER_FAIL',
      'PAYMENT_CALLBACK_FAIL',
    ])
  })
})

describe('buildBriefText', () => {
  const baseSnapshot = {
    newAssets: 5,
    orders: { intent: 3, paidCount: 2, paidAmount: 19.8 },
    errors: { ocr: 1, encode: 0, recover: 2, pay: 0 },
    unresolvedErrors: 0,
  }

  it('生成完整简报文案', () => {
    const text = buildBriefText(baseSnapshot, FIXED_NOW)
    expect(text).toContain('【RG 荣耀简报】')
    expect(text).toContain('新增轨迹资产：5 份')
    expect(text).toContain('意向点击(影子)：3 次')
    expect(text).toContain('真实付费：2 笔 / 累计 ¥19.8')
    expect(text).toContain('报错率：OCR 1 | 编码 0 | 找回 2 | 支付 0')
    expect(text).toContain('待处理异常：0 条')
    expect(text).toContain('白天勿扰')
  })

  it('有待处理异常时追加告警标记', () => {
    const text = buildBriefText(
      { ...baseSnapshot, unresolvedErrors: 2 },
      FIXED_NOW,
    )
    expect(text).toContain('待处理异常：2 条 ⚠️ 需关注')
  })

  it('全零指标不崩溃', () => {
    const text = buildBriefText(
      {
        newAssets: 0,
        orders: { intent: 0, paidCount: 0, paidAmount: 0 },
        errors: { ocr: 0, encode: 0, recover: 0, pay: 0 },
        unresolvedErrors: 0,
      },
      FIXED_NOW,
    )
    expect(text).toContain('新增轨迹资产：0 份')
    expect(text).toContain('累计 ¥0.0')
  })
})

describe('verifyCronAuth', () => {
  const token = 'test-secret-token'

  it('合法 Bearer Token 通过', () => {
    expect(verifyCronAuth(`Bearer ${token}`, token)).toBe(true)
  })

  it('Token 不匹配拒绝', () => {
    expect(verifyCronAuth('Bearer wrong', token)).toBe(false)
  })

  it('缺少 Authorization 拒绝', () => {
    expect(verifyCronAuth(null, token)).toBe(false)
  })

  it('未配置密钥拒绝', () => {
    expect(verifyCronAuth(`Bearer ${token}`, undefined)).toBe(false)
  })
})
