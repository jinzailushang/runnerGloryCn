import { parseAssetPayload } from '~/server/utils/assetPayload'
import { encryptPhone } from '~/server/utils/phoneCipher'
import { hashPhone } from '~/server/utils/phoneHash'
import { serverSupabase } from '~/server/utils/supabase'

/** 付费/生成时写入 <5KB 轨迹基因 */
export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const payload = parseAssetPayload(body)
  const cfg = useRuntimeConfig()

  const phoneHash = hashPhone(payload.phone)
  const phoneCipher = encryptPhone(payload.phone, cfg.aesKey as string)

  const supa = serverSupabase()
  const { data, error } = await supa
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

  if (error) {
    throw createError({ statusCode: 500, message: error.message })
  }

  return { assetId: data.id }
})
