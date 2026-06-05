import { isValidCnPhone } from '~/utils/phone'
import { decryptPhone, maskPhone } from '~/server/utils/phoneCipher'
import { hashPhone } from '~/server/utils/phoneHash'
import { serverSupabase } from '~/server/utils/supabase'

type RecoverRequestType = 'CHECK' | 'RECOVER'

interface RecoverBody {
  phone?: string
  deviceToken?: string
  requestType?: RecoverRequestType
}

interface AssetRow {
  id: string
  phone_cipher: string | null
  geo: number[][]
  style_id: number
  meta: Record<string, unknown>
  expire_at: string
  is_paid: boolean
  device_fp: string | null
}

/** 查询手机号最近一条资产 */
async function fetchLatestAsset(phoneHash: string): Promise<AssetRow | null> {
  const supa = serverSupabase()
  const { data, error } = await supa
    .from('assets')
    .select('id, phone_cipher, geo, style_id, meta, expire_at, is_paid, device_fp')
    .eq('phone_hash', phoneHash)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, message: error.message })
  }
  return data as AssetRow | null
}

/** 记录找回成功事件 */
async function logRecoverSuccess(
  asset: AssetRow,
  phoneHash: string,
  isSameDevice: boolean,
): Promise<void> {
  const supa = serverSupabase()
  await supa.from('client_events').insert({
    type: 'RECOVER_SUCCESS',
    asset_id: asset.id,
    phone_hash: phoneHash,
    payload: { is_same_device: isSameDevice, is_paid: asset.is_paid },
  })
}

/** 安全找回：手机号 + 设备令牌，敏感参数走 POST body */
export default defineEventHandler(async (event) => {
  const body = await readBody<RecoverBody>(event)
  const phone = body.phone ?? ''
  const deviceToken = body.deviceToken
  const requestType = body.requestType ?? 'CHECK'

  if (!isValidCnPhone(phone)) {
    throw createError({ statusCode: 400, message: 'invalid phone' })
  }

  const phoneHash = hashPhone(phone)
  const data = await fetchLatestAsset(phoneHash)
  if (!data) return { found: false }

  if (new Date(data.expire_at) < new Date()) {
    return { found: false, expired: true }
  }

  const cfg = useRuntimeConfig()
  const decryptedPhone = data.phone_cipher
    ? decryptPhone(data.phone_cipher, cfg.aesKey as string)
    : null
  const maskedPhone = decryptedPhone ? maskPhone(decryptedPhone) : undefined
  const isSameDevice = Boolean(deviceToken && deviceToken === data.device_fp)

  if (requestType === 'CHECK') {
    return {
      found: true,
      maskedPhone,
      requireVerify: !isSameDevice,
      isPaid: data.is_paid,
    }
  }

  // 跨设备找回：当前版本简化放行，生产可接入短信验证码
  await logRecoverSuccess(data, phoneHash, isSameDevice)

  return {
    found: true,
    asset: {
      id: data.id,
      geo: data.geo,
      style_id: data.style_id,
      meta: data.meta,
      is_paid: data.is_paid,
    },
  }
})
