import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { createError } from 'h3'

/** 读取 AES-256-GCM 密钥（32 字节 hex） */
export function resolveAesKey(aesKeyHex: string | undefined): Buffer {
  if (!aesKeyHex) {
    throw createError({
      statusCode: 503,
      message: 'AES_KEY 未配置',
    })
  }
  const key = Buffer.from(aesKeyHex, 'hex')
  if (key.length !== 32) {
    throw createError({
      statusCode: 503,
      message: 'AES_KEY 必须为 32 字节 hex',
    })
  }
  return key
}

/** AES-256-GCM 加密手机号，格式 iv:authTag:cipher */
export function encryptPhone(phone: string, aesKeyHex: string): string {
  const key = resolveAesKey(aesKeyHex)
  const iv = randomBytes(16)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([cipher.update(phone, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`
}

/** 解密手机号，失败返回 null */
export function decryptPhone(cipherText: string, aesKeyHex: string): string | null {
  try {
    const key = resolveAesKey(aesKeyHex)
    const [ivHex, authTagHex, encryptedHex] = cipherText.split(':')
    if (!ivHex || !authTagHex || !encryptedHex) return null
    const iv = Buffer.from(ivHex, 'hex')
    const authTag = Buffer.from(authTagHex, 'hex')
    const encrypted = Buffer.from(encryptedHex, 'hex')
    const decipher = createDecipheriv('aes-256-gcm', key, iv)
    decipher.setAuthTag(authTag)
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()])
    return decrypted.toString('utf8')
  } catch {
    return null
  }
}

/** 脱敏手机号 138****8000 */
export function maskPhone(phone: string): string {
  return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
}
