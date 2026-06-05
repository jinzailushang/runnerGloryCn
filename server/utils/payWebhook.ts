import { HUPIJIAO_PAID_STATUS, WEBHOOK_TIMESTAMP_TOLERANCE_MS } from '~/server/utils/payConstants'

export interface PendingPayOrder {
  id: string
  asset_id: string | null
  amount: number
  status: string
}

/** 解析回调金额字段（虎皮椒 total_fee / 兼容 money） */
export function parseCallbackAmount(params: Record<string, string>): number {
  return Number(params.total_fee || params.money || 0)
}

/** 解析商户订单号 */
export function parseOutTradeNo(params: Record<string, string>): string {
  return params.trade_order_id || params.out_trade_no || ''
}

/** 判断支付是否成功 */
export function isPaymentSuccess(params: Record<string, string>): boolean {
  const status = params.trade_status || params.status || ''
  return status === HUPIJIAO_PAID_STATUS || status === 'SUCCESS'
}

/** 校验回调时间戳，防重放 */
export function isWebhookTimestampValid(params: Record<string, string>): boolean {
  const raw = params.time || params.timestamp
  if (!raw) return true
  const numeric = Number(raw)
  if (!numeric) return true
  const ms = String(raw).length === 10 ? numeric * 1000 : numeric
  return Math.abs(Date.now() - ms) <= WEBHOOK_TIMESTAMP_TOLERANCE_MS
}

/** 金额匹配（允许 1 分误差） */
export function isAmountMatched(orderAmount: number, callbackAmount: number): boolean {
  return Math.abs(orderAmount - callbackAmount) <= 0.01
}

/** 计算付费后过期时间 */
export function calcPaidExpireAt(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
}
