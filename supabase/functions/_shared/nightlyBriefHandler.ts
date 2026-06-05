import {
  aggregateErrorStats,
  aggregateOrders,
  buildBriefText,
  calcSinceIso,
  MONITORED_ERROR_TYPES,
  verifyCronAuth,
  type BriefSnapshot,
} from './nightlyBrief.ts'

/** Supabase 查询结果（Edge Function / 测试共用抽象） */
export interface SupabaseQueryResult<T> {
  data: T | null
  error: { message: string } | null
  count?: number | null
}

/** 简报所需的最小 Supabase 客户端接口 */
export interface NightlyBriefSupabase {
  from(table: string): {
    select(columns: string, opts?: { count?: string; head?: boolean }): {
      gte(column: string, value: string): Promise<SupabaseQueryResult<unknown[]>>
      in(column: string, values: string[]): {
        gte(column: string, value: string): Promise<SupabaseQueryResult<{ type: string }[]>>
      }
      eq(column: string, value: boolean | string): Promise<SupabaseQueryResult<unknown[]>>
    }
  }
}

export interface NightlyBriefRequest {
  authHeader: string | null
}

export interface NightlyBriefConfig {
  cronToken?: string
  webhookUrl?: string
  supabaseUrl?: string
  serviceKey?: string
}

export interface NightlyBriefDeps {
  createClient: (url: string, key: string) => NightlyBriefSupabase
  fetch: typeof fetch
}

export type NightlyBriefResult = { status: number; body: string }

/** 拉取近 24h 业务指标 */
export async function fetchDailyMetrics(
  supa: NightlyBriefSupabase,
): Promise<BriefSnapshot> {
  const since = calcSinceIso(24)

  const [ordersRes, assetsRes, errorsRes, unresolvedRes] = await Promise.all([
    supa.from('pay_orders').select('amount,status,click_intent').gte('created_at', since),
    supa.from('assets').select('*', { count: 'exact', head: true }).gte('created_at', since),
    supa
      .from('client_events')
      .select('type')
      .in('type', [...MONITORED_ERROR_TYPES])
      .gte('created_at', since),
    supa
      .from('error_logs')
      .select('*', { count: 'exact', head: true })
      .eq('resolved', false),
  ])

  if (ordersRes.error) throw new Error(ordersRes.error.message)
  if (assetsRes.error) throw new Error(assetsRes.error.message)
  if (errorsRes.error) throw new Error(errorsRes.error.message)
  if (unresolvedRes.error) throw new Error(unresolvedRes.error.message)

  return {
    newAssets: assetsRes.count ?? 0,
    orders: aggregateOrders(
      (ordersRes.data ?? []) as { amount: number | string; status: string; click_intent: boolean }[],
    ),
    errors: aggregateErrorStats(errorsRes.data ?? []),
    unresolvedErrors: unresolvedRes.count ?? 0,
  }
}

/** 推送文本消息到企微机器人 */
export async function pushToWxBot(
  webhookUrl: string,
  text: string,
  fetchFn: typeof fetch,
): Promise<void> {
  const res = await fetchFn(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ msgtype: 'text', text: { content: text } }),
  })
  if (!res.ok) {
    throw new Error(`企微 Webhook 响应异常: ${res.status}`)
  }
}

/** nightly-brief 核心处理逻辑（可单测） */
export async function runNightlyBrief(
  req: NightlyBriefRequest,
  config: NightlyBriefConfig,
  deps: NightlyBriefDeps,
): Promise<NightlyBriefResult> {
  if (!verifyCronAuth(req.authHeader, config.cronToken)) {
    return { status: 401, body: 'Unauthorized' }
  }

  const { webhookUrl, supabaseUrl, serviceKey } = config
  if (!webhookUrl || !supabaseUrl || !serviceKey) {
    return { status: 503, body: 'Missing env' }
  }

  try {
    const supa = deps.createClient(supabaseUrl, serviceKey)
    const snapshot = await fetchDailyMetrics(supa)
    const text = buildBriefText(snapshot)
    await pushToWxBot(webhookUrl, text, deps.fetch)
    return { status: 200, body: 'ok' }
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'unknown'
    console.error('[nightly-brief]', msg)
    return { status: 500, body: 'Internal error' }
  }
}
