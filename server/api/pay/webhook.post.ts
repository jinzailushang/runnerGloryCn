import { verifyHupijiaoSign } from '~/server/utils/hupijiaoSign'
import {
  PAID_EXPIRE_DAYS,
} from '~/server/utils/payConstants'
import {
  calcPaidExpireAt,
  isAmountMatched,
  isPaymentSuccess,
  isWebhookTimestampValid,
  parseCallbackAmount,
  parseOutTradeNo,
  type PendingPayOrder,
} from '~/server/utils/payWebhook'
import { insertClientEvent } from '~/server/utils/clientEventLog'
import { serverSupabase } from '~/server/utils/supabase'

/** 记录支付回调失败（供企微日报统计，不阻断网关重推策略） */
async function logPaymentCallbackFail(
  reason: string,
  payload?: Record<string, unknown>,
): Promise<void> {
  await insertClientEvent('PAYMENT_CALLBACK_FAIL', { reason, ...payload })
}

/** 查询待支付订单 */
async function findPendingOrder(outTradeNo: string): Promise<PendingPayOrder | null> {
  const supa = serverSupabase()
  const { data, error } = await supa
    .from('pay_orders')
    .select('id, asset_id, amount, status')
    .eq('out_trade_no', outTradeNo)
    .eq('status', 'PENDING')
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, message: error.message })
  }
  return data as PendingPayOrder | null
}

/** 幂等短路：订单已支付则直接成功 */
async function isOrderAlreadyPaid(outTradeNo: string): Promise<boolean> {
  const supa = serverSupabase()
  const { data } = await supa
    .from('pay_orders')
    .select('status')
    .eq('out_trade_no', outTradeNo)
    .eq('status', 'PAID')
    .maybeSingle()
  return Boolean(data)
}

/** 标记订单已支付（乐观锁 status=PENDING） */
async function markOrderPaid(
  order: PendingPayOrder,
  params: Record<string, string>,
  now: string,
): Promise<boolean> {
  const supa = serverSupabase()
  const { data, error } = await supa
    .from('pay_orders')
    .update({
      status: 'PAID',
      paid_at: now,
      raw_callback: params,
    })
    .eq('id', order.id)
    .eq('status', 'PENDING')
    .select('id')
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, message: 'failed to update order' })
  }
  return Boolean(data)
}

/** 解锁资产：延长有效期并标记已付费 */
async function unlockAsset(assetId: string, now: string): Promise<void> {
  const supa = serverSupabase()
  const { error } = await supa
    .from('assets')
    .update({
      expire_at: calcPaidExpireAt(PAID_EXPIRE_DAYS),
      is_paid: true,
      paid_at: now,
    })
    .eq('id', assetId)

  if (!error) return

  await supa.from('error_logs').insert({
    type: 'ASSET_UNLOCK_FAILED',
    asset_id: assetId,
    error: error.message,
    created_at: now,
  })
}

/** 记录支付成功事件 */
async function logPaymentSuccess(
  orderId: string,
  amount: number,
  now: string,
): Promise<void> {
  const supa = serverSupabase()
  await supa.from('client_events').insert({
    type: 'PAYMENT_SUCCESS',
    order_id: orderId,
    payload: { amount },
    created_at: now,
  })
}

/** 处理单笔成功回调（幂等） */
async function fulfillPayment(
  order: PendingPayOrder,
  params: Record<string, string>,
  amount: number,
): Promise<void> {
  const now = new Date().toISOString()
  const updated = await markOrderPaid(order, params, now)
  if (!updated) return

  if (order.asset_id) {
    await unlockAsset(order.asset_id, now)
  }
  await logPaymentSuccess(order.id, amount, now)
}

/** 虎皮椒异步回调：MD5 签名校验 + 三重幂等 */
export default defineEventHandler(async (event) => {
  const cfg = useRuntimeConfig()
  const appSecret = cfg.hupijiaoAppSecret as string | undefined
  if (!appSecret) {
    throw createError({ statusCode: 503, message: 'HUPIJIAO_APP_SECRET 未配置' })
  }

  const params = await readBody<Record<string, string>>(event)

  if (!verifyHupijiaoSign(params, appSecret)) {
    await logPaymentCallbackFail('invalid_sign')
    throw createError({ statusCode: 403, message: 'invalid sign' })
  }
  if (!isWebhookTimestampValid(params)) {
    await logPaymentCallbackFail('timestamp_expired')
    throw createError({ statusCode: 403, message: 'timestamp expired (replay?)' })
  }
  if (!isPaymentSuccess(params)) {
    return 'success'
  }

  const outTradeNo = parseOutTradeNo(params)
  const amount = parseCallbackAmount(params)
  if (!outTradeNo) {
    await logPaymentCallbackFail('missing_trade_order_id')
    throw createError({ statusCode: 400, message: 'missing trade_order_id' })
  }

  const pendingOrder = await findPendingOrder(outTradeNo)
  if (!pendingOrder) {
    if (await isOrderAlreadyPaid(outTradeNo)) return 'success'
    await logPaymentCallbackFail('order_not_found', { out_trade_no: outTradeNo })
    throw createError({ statusCode: 404, message: 'order not found' })
  }

  if (!isAmountMatched(Number(pendingOrder.amount), amount)) {
    await logPaymentCallbackFail('amount_mismatch', {
      out_trade_no: outTradeNo,
      expected: pendingOrder.amount,
      actual: amount,
    })
    throw createError({ statusCode: 400, message: 'amount mismatch' })
  }

  await fulfillPayment(pendingOrder, params, amount)

  // 网关只认纯文本 success，返回 JSON 会无限重推
  return 'success'
})
