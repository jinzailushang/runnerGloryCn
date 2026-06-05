const DEVICE_FP_KEY = 'rg_device_fp'
const LAST_PHONE_KEY = 'rg_last_phone'

/** 获取或创建设备指纹，用于同设备找回 */
export function getOrCreateDeviceFp(): string {
  if (typeof localStorage === 'undefined') return 'ssr'
  const cached = localStorage.getItem(DEVICE_FP_KEY)
  if (cached) return cached
  const fp = `fp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
  localStorage.setItem(DEVICE_FP_KEY, fp)
  return fp
}

/** 缓存支付手机号，支付回跳后自动找回 */
export function saveLastPhone(phone: string): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(LAST_PHONE_KEY, phone)
}

/** 读取上次支付手机号 */
export function readLastPhone(): string {
  if (typeof localStorage === 'undefined') return ''
  return localStorage.getItem(LAST_PHONE_KEY) ?? ''
}

/** 清除缓存手机号 */
export function clearLastPhone(): void {
  if (typeof localStorage === 'undefined') return
  localStorage.removeItem(LAST_PHONE_KEY)
}
