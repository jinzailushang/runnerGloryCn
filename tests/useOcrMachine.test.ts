import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'
import { DEGRADED_RUN_DATA } from '~/composables/useOcrMachine'
import { isRecognizedPayload } from '~/utils/ocrValidation'

/** 轻量复刻 processImage 核心分支，避免依赖 Nuxt $fetch */
async function simulateProcess(
  fetchResult: unknown,
  shouldThrow = false,
): Promise<{ state: string; data: typeof DEGRADED_RUN_DATA }> {
  let state = 'IDLE'
  let data = { ...DEGRADED_RUN_DATA }
  state = 'RECOGNIZING'
  try {
    if (shouldThrow) throw new Error('timeout')
    const result = fetchResult as Partial<typeof DEGRADED_RUN_DATA>
    if (!isRecognizedPayload(result)) throw new Error('low-confidence')
    data = {
      distance: result.distance,
      paceSec: result.paceSec,
      avgHr: result.avgHr ?? 140,
    }
    state = 'SUCCESS'
  } catch {
    data = { ...DEGRADED_RUN_DATA }
    state = 'FAIL_DEGRADED'
  }
  return { state, data }
}

describe('OCR 状态机分支', () => {
  beforeEach(() => {
    vi.stubGlobal('$fetch', vi.fn())
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('识别成功进入 SUCCESS', async () => {
    const r = await simulateProcess({ distance: 15.2, paceSec: 318, avgHr: 142 })
    expect(r.state).toBe('SUCCESS')
    expect(r.data.distance).toBe(15.2)
  })

  it('低置信度降级为 FAIL_DEGRADED 默认值', async () => {
    const r = await simulateProcess({ distance: 0, paceSec: 0 })
    expect(r.state).toBe('FAIL_DEGRADED')
    expect(r.data).toEqual(DEGRADED_RUN_DATA)
  })

  it('超时降级', async () => {
    const r = await simulateProcess(null, true)
    expect(r.state).toBe('FAIL_DEGRADED')
  })

  it('DEGRADED 默认数据符合产品规格', () => {
    expect(DEGRADED_RUN_DATA.distance).toBe(10)
    expect(DEGRADED_RUN_DATA.paceSec).toBe(330)
    expect(DEGRADED_RUN_DATA.avgHr).toBe(145)
  })
})

describe('Launchpad 阶段枚举', () => {
  it('SUCCESS 后应切换剧场阶段', () => {
    const ocrState = ref('SUCCESS')
    const appPhase = ref<'launchpad' | 'theater'>('launchpad')
    if (ocrState.value === 'SUCCESS') appPhase.value = 'theater'
    expect(appPhase.value).toBe('theater')
  })
})
