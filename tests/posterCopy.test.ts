import { describe, expect, it } from 'vitest'
import { buildPosterCaption } from '~/utils/posterCopy'

const sample = { distance: 15, paceSec: 318, avgHr: 142 }

describe('buildPosterCaption', () => {
  it('硬核克制风包含稳定精准语义', () => {
    const text = buildPosterCaption(sample, 0)
    expect(text).toContain('稳定、精准')
    expect(text).toContain('15.0K')
  })

  it('热血高燃风包含胜负语义', () => {
    const text = buildPosterCaption(sample, 1)
    expect(text).toContain('昨天的自己')
  })
})
