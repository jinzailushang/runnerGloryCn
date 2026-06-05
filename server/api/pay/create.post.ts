import { parseAssetPayload } from '~/server/utils/assetPayload'
import {
  buildHupijiaoSign,
  createNonceStr,
  verifyHupijiaoSign,
} from '~/server/utils/hupijiaoSign'
import { PAY_AMOUNT, createOutTradeNo } from '~/server/utils/payConstants'
import { encryptPhone } from '~/server/utils/phoneCipher'
import { hashPhone } from '~/server/utils/phoneHash'
import { serverSupabase } from '~/server/utils/supabase'

const HUPIJIAO_PAY_URL = 'https://api.xunhupay.com/payment/do.html'
const PAY_TITLE = 'Runner Glory 4K 视频升级'

interface HupijiaoCreateResponse {
  errcode?: number
  errmsg?: string
  url?: string
  hash?: string
  [key: string]: unknown
}

/** 读取虎皮椒配置，缺失时 503 */
function resolveHupijiaoConfig() {
  const cfg = useRuntimeConfig()
  const appId = cfg.hupijiaoAppId as string | undefined
  const appSecret = cfg.hupijiaoAppSecret as string | undefined
  const siteUrl = cfg.siteUrl as string | undefined

  if (!appId || !appSecret || !siteUrl) {
    throw createError({
      statusCode: 503,
      message: '支付未配置，请设置 HUPIJIAO_APP_ID / HUPIJIAO_APP_SECRET / SITE_URL',
    })
  }

  return { appId, appSecret, siteUrl: siteUrl.replace(/\/$/, '') }
}

/** 调用虎皮椒下单接口 */
async function requestHupijiaoPayUrl(
  params: Record<string, string>,
): Promise<string> {
  const body = new URLSearchParams(params)
  const response = await $fetch<HupijiaoCreateResponse>(HUPIJIAO_PAY_URL, {
    method: 'POST',
    body,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })

  const cfg = useRuntimeConfig()
  const appSecret = cfg.hupijiaoAppSecret as string
  const responseParams: Record<string, string> = {}
  for (const [key, value] of Object.entries(response)) {
    if (value != null && key !== 'url') {
      responseParams[key] = String(value)
    }
  }

  if (response.hash && !verifyHupijiaoSign(responseParams, appSecret)) {
    throw createError({ statusCode: 502, message: '支付网关响应签名校验失败' })
  }
  if (response.errcode !== 0 || !response.url) {
    throw createError({
      statusCode: 502,
      message: String(response.errmsg ?? '支付网关下单失败'),
    })
  }

  return response.url
}

/** 创建待支付订单并返回虎皮椒收银台 URL */
export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const payload = parseAssetPayload(body)
  const { appId, appSecret, siteUrl } = resolveHupijiaoConfig()
  const cfg = useRuntimeConfig()

  const phoneHash = hashPhone(payload.phone)
  const phoneCipher = encryptPhone(payload.phone, cfg.aesKey as string)
  const supa = serverSupabase()

  const { data: asset, error: assetErr } = await supa
    .from('assets')
    .insert({
      phone_hash: phoneHash,
      phone_cipher: phoneCipher,
      device_fp: payload.deviceFp ?? null,
      geo: payload.geo,
      style_id: payload.styleId,
      meta: payload.meta,
    })
    .select('id')
    .single()

  if (assetErr) {
    throw createError({ statusCode: 500, message: assetErr.message })
  }

  const outTradeNo = createOutTradeNo()
  const { error: orderErr } = await supa.from('pay_orders').insert({
    out_trade_no: outTradeNo,
    asset_id: asset.id,
    amount: PAY_AMOUNT,
    status: 'PENDING',
    click_intent: false,
  })

  if (orderErr) {
    throw createError({ statusCode: 500, message: orderErr.message })
  }

  const time = String(Math.floor(Date.now() / 1000))
  const nonceStr = createNonceStr()
  const payParams: Record<string, string> = {
    version: '1.1',
    appid: appId,
    trade_order_id: outTradeNo,
    total_fee: PAY_AMOUNT.toFixed(2),
    title: PAY_TITLE,
    time,
    notify_url: `${siteUrl}/api/pay/webhook`,
    return_url: `${siteUrl}/?paid=1`,
    nonce_str: nonceStr,
  }
  payParams.hash = buildHupijiaoSign(payParams, appSecret)

  const payUrl = await requestHupijiaoPayUrl(payParams)

  await supa.from('client_events').insert({
    type: 'PAY_CREATE',
    asset_id: asset.id,
    phone_hash: phoneHash,
    payload: { out_trade_no: outTradeNo, amount: PAY_AMOUNT },
  })

  return { payUrl, outTradeNo, assetId: asset.id }
})
