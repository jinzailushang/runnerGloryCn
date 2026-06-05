import { createHash } from 'node:crypto'

/** HMAC 风格哈希手机号，用于 pay_orders / assets 关联查询 */
export function hashPhone(phone: string): string {
  const secret = useRuntimeConfig().phoneHmacSecret as string | undefined
  if (!secret) {
    throw createError({
      statusCode: 503,
      message: 'PHONE_HMAC_SECRET 未配置',
    })
  }
  return createHash('sha256').update(phone + secret).digest('hex')
}
