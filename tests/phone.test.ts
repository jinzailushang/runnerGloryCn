import { describe, expect, it } from 'vitest'
import { isValidCnPhone } from '~/utils/phone'

describe('isValidCnPhone', () => {
  it('接受合法手机号', () => {
    expect(isValidCnPhone('13800138000')).toBe(true)
  })

  it('拒绝非法号码', () => {
    expect(isValidCnPhone('12345')).toBe(false)
    expect(isValidCnPhone('23800138000')).toBe(false)
  })
})
