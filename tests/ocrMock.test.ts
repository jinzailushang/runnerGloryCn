import { describe, expect, it, vi } from 'vitest'
import { resolveMockSuccess } from '~/utils/ocrMock'

describe('resolveMockSuccess', () => {
  it('success 模式恒成功', () => {
    expect(resolveMockSuccess('any.jpg', 'success')).toBe(true)
  })

  it('fail 模式恒失败', () => {
    expect(resolveMockSuccess('ok.jpg', 'fail')).toBe(false)
  })

  it('文件名含 fail 在 auto 下失败', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9)
    expect(resolveMockSuccess('screenshot-fail.png', 'auto')).toBe(false)
    vi.restoreAllMocks()
  })

  it('文件名含 success 在 auto 下成功', () => {
    expect(resolveMockSuccess('run-success.jpg', 'auto')).toBe(true)
  })
})
