import { describe, expect, it } from 'vitest'
import { createDefaultTrack } from '~/utils/defaultTrack'

describe('createDefaultTrack', () => {
  it('生成非空轨迹', () => {
    const track = createDefaultTrack()
    expect(track.length).toBeGreaterThan(50)
  })

  it('坐标为整数对', () => {
    const track = createDefaultTrack()
    for (const p of track) {
      expect(p).toHaveLength(2)
      expect(Number.isInteger(p[0])).toBe(true)
      expect(Number.isInteger(p[1])).toBe(true)
    }
  })
})
