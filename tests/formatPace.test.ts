import { describe, expect, it } from 'vitest'
import { formatPace } from '~/utils/formatPace'

describe('formatPace', () => {
  it('格式化整分钟配速', () => {
    expect(formatPace(300)).toBe("5'00\"")
  })

  it('格式化带秒余数的配速', () => {
    expect(formatPace(320)).toBe("5'20\"")
  })

  it('个位数秒补零', () => {
    expect(formatPace(305)).toBe("5'05\"")
  })
})
