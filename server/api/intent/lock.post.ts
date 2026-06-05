import { isValidCnPhone } from '~/utils/phone'
import { hashPhone } from '~/server/utils/phoneHash'
import { serverSupabase } from '~/server/utils/supabase'

const MAX_GEO_BYTES = 5120

export default defineEventHandler(async (event) => {
  const body = await readBody<{
    phone: string
    geo: number[][]
    styleId: number
    meta: Record<string, unknown>
  }>(event)

  if (!body?.phone || !isValidCnPhone(body.phone)) {
    throw createError({ statusCode: 400, message: 'invalid phone' })
  }
  if (!Array.isArray(body.geo) || JSON.stringify(body.geo).length > MAX_GEO_BYTES) {
    throw createError({ statusCode: 413, message: 'geo too large' })
  }

  const phoneHash = hashPhone(body.phone)
  const supa = serverSupabase()

  const { data: asset, error: assetErr } = await supa
    .from('assets')
    .insert({
      phone_hash: phoneHash,
      geo: body.geo,
      style_id: body.styleId ?? 0,
      meta: body.meta ?? {},
    })
    .select('id')
    .single()

  if (assetErr) {
    throw createError({ statusCode: 500, message: assetErr.message })
  }

  const { error: orderErr } = await supa.from('pay_orders').insert({
    out_trade_no: `INTENT_${Date.now()}_${body.phone.slice(-4)}`,
    asset_id: asset?.id,
    amount: 9.9,
    status: 'DEGRADED_INTENT',
    click_intent: true,
  })

  if (orderErr) {
    throw createError({ statusCode: 500, message: orderErr.message })
  }

  await supa.from('client_events').insert({
    type: 'INTENT_LOCK',
    asset_id: asset?.id,
    phone_hash: phoneHash,
    payload: { style_id: body.styleId },
  })

  return { ok: true, assetId: asset?.id }
})
