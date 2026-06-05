/** 视频升级统一售价（元） */
export const PAY_AMOUNT = 9.9

/** 付费后资产找回窗口（天） */
export const PAID_EXPIRE_DAYS = 30

/** 虎皮椒网关成功状态码 */
export const HUPIJIAO_PAID_STATUS = 'OD'

/** 回调时间戳允许偏差（毫秒） */
export const WEBHOOK_TIMESTAMP_TOLERANCE_MS = 5 * 60 * 1000

/** 生成唯一商户订单号（≤32 字符） */
export function createOutTradeNo(): string {
  const suffix = Math.random().toString(36).slice(2, 8)
  return `RG${Date.now().toString(36)}${suffix}`.slice(0, 32)
}
