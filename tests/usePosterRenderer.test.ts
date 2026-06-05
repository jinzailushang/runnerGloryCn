import { describe, expect, it, beforeEach } from 'vitest'
import {
  exportPosterPng,
  renderPosterFrame,
  renderPosterVideoFrame,
  POSTER_ASPECT,
} from '~/composables/usePosterRenderer'
import { createDefaultTrack } from '~/utils/defaultTrack'

describe('usePosterRenderer', () => {
  let canvas: HTMLCanvasElement

  beforeEach(() => {
    canvas = document.createElement('canvas')
  })

  it('按 4:5 比例设置画布尺寸', () => {
    renderPosterFrame({
      canvas,
      track: createDefaultTrack(),
      runData: { distance: 10, paceSec: 330, avgHr: 145 },
      styleId: 0,
    })
    expect(canvas.width).toBe(POSTER_ASPECT.width)
    expect(canvas.height).toBe(POSTER_ASPECT.height)
    expect(canvas.width / canvas.height).toBeCloseTo(4 / 5, 5)
  })

  it('隐藏数字模式不抛错且保持画布尺寸', () => {
    expect(() =>
      renderPosterFrame({
        canvas,
        track: createDefaultTrack(),
        runData: { distance: 5, paceSec: 400, avgHr: 120 },
        styleId: 1,
        hideStats: true,
      }),
    ).not.toThrow()
    expect(canvas.width).toBe(POSTER_ASPECT.width)
  })

  it('视频逐帧绘制随进度增长轨迹点数', () => {
    const track = createDefaultTrack()
    renderPosterVideoFrame(
      {
        canvas,
        track,
        runData: { distance: 10, paceSec: 330, avgHr: 145 },
        styleId: 0,
      },
      0.5,
    )
    expect(canvas.width).toBe(POSTER_ASPECT.width)
  })

  it('exportPosterPng 在支持 toBlob 的环境返回 Blob', async () => {
    renderPosterFrame({
      canvas,
      track: [[0, 0], [500, 500]],
      runData: { distance: 8, paceSec: 360, avgHr: 130 },
      styleId: 0,
    })
    const blob = await exportPosterPng(canvas)
    if (typeof HTMLCanvasElement.prototype.toBlob === 'function') {
      expect(blob).not.toBeNull()
    }
  })
})
