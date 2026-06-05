import { createHash } from 'node:crypto'

/** 参与签名的参数：排除 hash 与空值，按 ASCII 升序拼接 */
export function buildSignPayload(params: Record<string, string>): string {
  return Object.keys(params)
    .filter((key) => key !== 'hash' && params[key] !== '' && params[key] != null)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&')
}

/** 虎皮椒 MD5 签名：stringA + appSecret 后整体 MD5 */
export function buildHupijiaoSign(
  params: Record<string, string>,
  appSecret: string,
): string {
  return createHash('md5')
    .update(buildSignPayload(params) + appSecret)
    .digest('hex')
}

/** 恒定时间十六进制比较，防时序侧信道 */
export function timingSafeEqualHex(a: string, b: string): boolean {
  const left = a.toLowerCase()
  const right = b.toLowerCase()
  if (left.length !== right.length) return false
  let diff = 0
  for (let i = 0; i < left.length; i++) {
    diff |= left.charCodeAt(i) ^ right.charCodeAt(i)
  }
  return diff === 0
}

/** 校验虎皮椒回调/响应签名 */
export function verifyHupijiaoSign(
  params: Record<string, string>,
  appSecret: string,
): boolean {
  const incoming = params.hash
  if (!incoming) return false
  const expect = buildHupijiaoSign(params, appSecret)
  return timingSafeEqualHex(expect, incoming)
}

/** 生成 32 位内随机串，用于 nonce_str */
export function createNonceStr(length = 16): string {
  return createHash('md5')
    .update(`${Date.now()}-${Math.random()}`)
    .digest('hex')
    .slice(0, length)
}
