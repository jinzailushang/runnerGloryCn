/** 中国大陆手机号（影子测试 / 找回共用） */
export function isValidCnPhone(phone: string): boolean {
  return /^1[3-9]\d{9}$/.test(phone)
}
