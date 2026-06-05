/** 企微日报监控的错误事件类型 */
export const MONITORED_ERROR_TYPES = [
  'OCR_FAIL',
  'ENCODE_FAIL',
  'RECOVER_FAIL',
  'PAYMENT_CALLBACK_FAIL',
] as const

export type MonitoredErrorType = (typeof MONITORED_ERROR_TYPES)[number]

/** 订单快照（仅聚合所需字段） */
export interface PayOrderSnapshot {
  amount: number | string
  status: string
  click_intent: boolean
}

/** 错误事件快照 */
export interface ErrorEventSnapshot {
  type: string
}

/** 订单统计结果 */
export interface OrderStats {
  intent: number
  paidCount: number
  paidAmount: number
}

/** 错误统计结果 */
export interface ErrorStats {
  ocr: number
  encode: number
  recover: number
  pay: number
}

/** 简报快照（纯数据，不含 I/O） */
export interface BriefSnapshot {
  newAssets: number
  orders: OrderStats
  errors: ErrorStats
  unresolvedErrors: number
}

const HOURS_PER_DAY = 24
const MS_PER_HOUR = 3600 * 1000
const SHANGHAI_TZ = 'Asia/Shanghai'

/** 计算 N 小时前的时间戳（ISO），默认回溯 24 小时 */
export function calcSinceIso(hours = HOURS_PER_DAY, now = new Date()): string {
  return new Date(now.getTime() - hours * MS_PER_HOUR).toISOString()
}

/** 聚合订单：意向点击数 + 真实付费笔数/金额 */
export function aggregateOrders(orders: PayOrderSnapshot[]): OrderStats {
  let intent = 0
  let paidCount = 0
  let paidAmount = 0

  for (const order of orders) {
    if (order.click_intent) intent++
    if (order.status !== 'PAID') continue
    paidCount++
    paidAmount += Number(order.amount)
  }

  return { intent, paidCount, paidAmount }
}

/** 按类型统计近 24h 错误事件 */
export function aggregateErrorStats(events: ErrorEventSnapshot[]): ErrorStats {
  const stats: ErrorStats = { ocr: 0, encode: 0, recover: 0, pay: 0 }

  for (const event of events) {
    switch (event.type) {
      case 'OCR_FAIL':
        stats.ocr++
        break
      case 'ENCODE_FAIL':
        stats.encode++
        break
      case 'RECOVER_FAIL':
        stats.recover++
        break
      case 'PAYMENT_CALLBACK_FAIL':
        stats.pay++
        break
    }
  }

  return stats
}

/** 组装企微文本简报 */
export function buildBriefText(snapshot: BriefSnapshot, now = new Date()): string {
  const timeStr = now.toLocaleString('zh-CN', { timeZone: SHANGHAI_TZ })
  const { newAssets, orders, errors, unresolvedErrors } = snapshot
  const alertSuffix = unresolvedErrors > 0 ? ' ⚠️ 需关注' : ''

  return [
    `【RG 荣耀简报】${timeStr}`,
    `新增轨迹资产：${newAssets} 份`,
    `意向点击(影子)：${orders.intent} 次`,
    `真实付费：${orders.paidCount} 笔 / 累计 ¥${orders.paidAmount.toFixed(1)}`,
    '————————————',
    `报错率：OCR ${errors.ocr} | 编码 ${errors.encode} | 找回 ${errors.recover} | 支付 ${errors.pay}`,
    `待处理异常：${unresolvedErrors} 条${alertSuffix}`,
    '——— 白天勿扰，班车上扫一眼即可',
  ].join('\n')
}

/** 校验 pg_cron 触发时的 Bearer Token */
export function verifyCronAuth(
  authHeader: string | null,
  expectedToken: string | undefined,
): boolean {
  if (!expectedToken || !authHeader) return false
  return authHeader === `Bearer ${expectedToken}`
}
