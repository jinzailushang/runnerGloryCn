import { describe, expect, it, vi } from 'vitest'
import {
  fetchDailyMetrics,
  pushToWxBot,
  runNightlyBrief,
  type NightlyBriefSupabase,
  type SupabaseQueryResult,
} from '../supabase/functions/_shared/nightlyBriefHandler'

/** 构造可链式调用的 Supabase Mock */
function createMockSupa(
  tables: Record<string, SupabaseQueryResult<unknown>>,
): NightlyBriefSupabase {
  return {
    from(table: string) {
      const result = tables[table] ?? { data: [], error: null, count: 0 }
      return {
        select(_columns: string, opts?: { count?: string; head?: boolean }) {
          const isCount = Boolean(opts?.count)
          return {
            gte: async () => {
              if (isCount) {
                return { data: null, error: result.error, count: result.count ?? 0 }
              }
              return result as SupabaseQueryResult<unknown[]>
            },
            in: () => ({
              gte: async () => result as SupabaseQueryResult<{ type: string }[]>,
            }),
            eq: async () => {
              if (isCount) {
                return { data: null, error: result.error, count: result.count ?? 0 }
              }
              return result as SupabaseQueryResult<unknown[]>
            },
          }
        },
      }
    },
  }
}

describe('fetchDailyMetrics', () => {
  it('聚合四表数据为简报快照', async () => {
    const supa = createMockSupa({
      pay_orders: {
        data: [
          { amount: 9.9, status: 'PAID', click_intent: true },
          { amount: 9.9, status: 'DEGRADED_INTENT', click_intent: true },
        ],
        error: null,
      },
      assets: { data: null, error: null, count: 3 },
      client_events: {
        data: [{ type: 'OCR_FAIL' }, { type: 'ENCODE_FAIL' }],
        error: null,
      },
      error_logs: { data: null, error: null, count: 1 },
    })

    const snapshot = await fetchDailyMetrics(supa)
    expect(snapshot.newAssets).toBe(3)
    expect(snapshot.orders).toEqual({ intent: 2, paidCount: 1, paidAmount: 9.9 })
    expect(snapshot.errors).toEqual({ ocr: 1, encode: 1, recover: 0, pay: 0 })
    expect(snapshot.unresolvedErrors).toBe(1)
  })

  it('Supabase 查询失败时抛出异常', async () => {
    const supa = createMockSupa({
      pay_orders: { data: null, error: { message: 'db down' } },
      assets: { data: null, error: null, count: 0 },
      client_events: { data: [], error: null },
      error_logs: { data: null, error: null, count: 0 },
    })
    await expect(fetchDailyMetrics(supa)).rejects.toThrow('db down')
  })
})

describe('pushToWxBot', () => {
  it('企微 Webhook 200 时成功', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: true })
    await pushToWxBot('https://wx.test/hook', 'hello', fetchFn)
    expect(fetchFn).toHaveBeenCalledWith(
      'https://wx.test/hook',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('企微 Webhook 非 200 时抛错', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: false, status: 500 })
    await expect(pushToWxBot('https://wx.test/hook', 'hello', fetchFn)).rejects.toThrow(
      '企微 Webhook 响应异常: 500',
    )
  })
})

describe('runNightlyBrief 集成', () => {
  const validConfig = {
    cronToken: 'secret-token',
    webhookUrl: 'https://wx.test/hook',
    supabaseUrl: 'https://proj.supabase.co',
    serviceKey: 'service-key',
  }

  it('鉴权失败返回 401', async () => {
    const result = await runNightlyBrief(
      { authHeader: 'Bearer wrong' },
      validConfig,
      { createClient: () => createMockSupa({}), fetch: vi.fn() },
    )
    expect(result).toEqual({ status: 401, body: 'Unauthorized' })
  })

  it('缺少环境变量返回 503', async () => {
    const result = await runNightlyBrief(
      { authHeader: 'Bearer secret-token' },
      { cronToken: 'secret-token' },
      { createClient: () => createMockSupa({}), fetch: vi.fn() },
    )
    expect(result).toEqual({ status: 503, body: 'Missing env' })
  })

  it('全链路成功返回 ok', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: true })
    const result = await runNightlyBrief(
      { authHeader: 'Bearer secret-token' },
      validConfig,
      {
        createClient: () =>
          createMockSupa({
            pay_orders: { data: [], error: null },
            assets: { data: null, error: null, count: 0 },
            client_events: { data: [], error: null },
            error_logs: { data: null, error: null, count: 0 },
          }),
        fetch: fetchFn,
      },
    )
    expect(result).toEqual({ status: 200, body: 'ok' })
    expect(fetchFn).toHaveBeenCalledOnce()
  })

  it('企微推送失败返回 500', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: false, status: 403 })
    const result = await runNightlyBrief(
      { authHeader: 'Bearer secret-token' },
      validConfig,
      {
        createClient: () =>
          createMockSupa({
            pay_orders: { data: [], error: null },
            assets: { data: null, error: null, count: 0 },
            client_events: { data: [], error: null },
            error_logs: { data: null, error: null, count: 0 },
          }),
        fetch: fetchFn,
      },
    )
    expect(result).toEqual({ status: 500, body: 'Internal error' })
  })
})
