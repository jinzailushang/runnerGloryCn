import { describe, expect, it } from 'vitest'
import { detectEncodeProfile } from '~/composables/useVideoEncoder'

describe('detectEncodeProfile', () => {
  it('无 WebCodecs 且无 assetId 时走帧序列兜底', () => {
    expect(detectEncodeProfile(false)).toBe('POSTER_SEQUENCE')
  })

  it('无 WebCodecs 但有 assetId 时走服务端预渲染', () => {
    expect(detectEncodeProfile(true)).toBe('SERVER_RENDER')
  })
})
