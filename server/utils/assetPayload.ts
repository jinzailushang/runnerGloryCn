import { createError } from 'h3'
import { isValidCnPhone } from '~/utils/phone'

export const MAX_GEO_BYTES = 5120

export interface AssetPayload {
  phone: string
  deviceFp?: string
  geo: number[][]
  styleId: number
  meta: Record<string, unknown>
}

/** 校验资产写入请求体 */
export function parseAssetPayload(body: AssetPayload | null | undefined): AssetPayload {
  if (!body?.phone || !isValidCnPhone(body.phone)) {
    throw createError({ statusCode: 400, message: 'invalid phone' })
  }
  if (!Array.isArray(body.geo) || JSON.stringify(body.geo).length > MAX_GEO_BYTES) {
    throw createError({ statusCode: 413, message: 'geo too large' })
  }
  return {
    phone: body.phone,
    deviceFp: body.deviceFp,
    geo: body.geo,
    styleId: body.styleId ?? 0,
    meta: body.meta ?? {},
  }
}
