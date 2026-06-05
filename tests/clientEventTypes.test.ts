import { describe, expect, it } from 'vitest'
import {
  CLIENT_FAIL_EVENT_TYPES,
  isClientFailEventType,
} from '~/utils/clientEventTypes'
import { MONITORED_ERROR_TYPES } from '../supabase/functions/_shared/nightlyBrief'

describe('clientEventTypes', () => {
  it('失败事件类型与企微日报监控口径一致', () => {
    expect([...CLIENT_FAIL_EVENT_TYPES]).toEqual([...MONITORED_ERROR_TYPES])
  })

  it('合法类型通过校验', () => {
    expect(isClientFailEventType('OCR_FAIL')).toBe(true)
    expect(isClientFailEventType('ENCODE_FAIL')).toBe(true)
  })

  it('非法类型拒绝', () => {
    expect(isClientFailEventType('PAYMENT_SUCCESS')).toBe(false)
    expect(isClientFailEventType('')).toBe(false)
  })
})
