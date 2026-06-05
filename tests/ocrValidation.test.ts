import { describe, expect, it } from 'vitest'
import { isRecognizedPayload } from '~/utils/ocrValidation'

describe('isRecognizedPayload', () => {
  it('完整字段视为可信', () => {
    expect(
      isRecognizedPayload({ distance: 10, paceSec: 330, avgHr: 140 }),
    ).toBe(true)
  })

  it('缺里程不可信', () => {
    expect(isRecognizedPayload({ paceSec: 330 })).toBe(false)
  })

  it('零配速不可信', () => {
    expect(isRecognizedPayload({ distance: 10, paceSec: 0 })).toBe(false)
  })

  it('null 不可信', () => {
    expect(isRecognizedPayload(null)).toBe(false)
  })
})
