import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { metaToRunData } from '~/composables/useAssetRecovery'

describe('metaToRunData', () => {
  it('完整 meta 正确映射', () => {
    expect(metaToRunData({ distance: 15.2, paceSec: 318, avgHr: 142 })).toEqual({
      distance: 15.2,
      paceSec: 318,
      avgHr: 142,
    })
  })

  it('缺失字段使用默认值', () => {
    expect(metaToRunData({})).toEqual({
      distance: 10,
      paceSec: 330,
      avgHr: 145,
    })
  })
})

describe('useAssetRecovery 状态分支', () => {
  beforeEach(() => {
    vi.stubGlobal('$fetch', vi.fn())
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(() => 'fp_test'),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('CHECK 命中返回 found', async () => {
    vi.mocked($fetch).mockResolvedValueOnce({
      found: true,
      maskedPhone: '138****8000',
      isPaid: true,
    })
    const { useAssetRecovery } = await import('~/composables/useAssetRecovery')
    const { check, state } = useAssetRecovery()
    const result = await check('13800138000')
    expect(result.found).toBe(true)
    expect(state.value).toBe('IDLE')
  })

  it('CHECK 过期进入 EXPIRED', async () => {
    vi.mocked($fetch).mockResolvedValueOnce({ found: false, expired: true })
    const { useAssetRecovery } = await import('~/composables/useAssetRecovery')
    const { check, state } = useAssetRecovery()
    await check('13800138000')
    expect(state.value).toBe('EXPIRED')
  })

  it('RECOVER 成功进入 REBUILDING', async () => {
    vi.mocked($fetch).mockResolvedValueOnce({
      found: true,
      asset: {
        id: 'uuid-1',
        geo: [[0, 0], [1, 1]],
        style_id: 1,
        meta: { distance: 10 },
        is_paid: true,
      },
    })
    const { useAssetRecovery } = await import('~/composables/useAssetRecovery')
    const { recover, state, recoveredAsset } = useAssetRecovery()
    const asset = await recover('13800138000')
    expect(asset?.id).toBe('uuid-1')
    expect(state.value).toBe('REBUILDING')
    expect(recoveredAsset.value?.is_paid).toBe(true)
  })

  it('RECOVER 无记录进入 NONE', async () => {
    vi.mocked($fetch).mockResolvedValueOnce({ found: false })
    const { useAssetRecovery } = await import('~/composables/useAssetRecovery')
    const { recover, state } = useAssetRecovery()
    const asset = await recover('13800138000')
    expect(asset).toBeNull()
    expect(state.value).toBe('NONE')
  })

  it('RECOVER 请求异常时上报 RECOVER_FAIL', async () => {
    vi.mocked($fetch)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({ ok: true })
    const { useAssetRecovery } = await import('~/composables/useAssetRecovery')
    const { recover, state } = useAssetRecovery()
    await recover('13800138000')
    expect(state.value).toBe('NONE')
    expect($fetch).toHaveBeenCalledWith('/api/events/log', {
      method: 'POST',
      body: { type: 'RECOVER_FAIL', error: 'network', stage: 'RECOVER' },
    })
  })
})
