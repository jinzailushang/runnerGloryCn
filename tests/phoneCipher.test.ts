import { describe, expect, it } from 'vitest'
import { decryptPhone, encryptPhone, maskPhone } from '~/server/utils/phoneCipher'

const TEST_AES_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'

describe('phoneCipher', () => {
  it('加密后可正确解密', () => {
    const phone = '13800138000'
    const cipher = encryptPhone(phone, TEST_AES_KEY)
    expect(decryptPhone(cipher, TEST_AES_KEY)).toBe(phone)
  })

  it('错误密钥解密返回 null', () => {
    const cipher = encryptPhone('13800138000', TEST_AES_KEY)
    const wrongKey = 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'
    expect(decryptPhone(cipher, wrongKey)).toBeNull()
  })

  it('非法密文格式返回 null', () => {
    expect(decryptPhone('bad-cipher', TEST_AES_KEY)).toBeNull()
  })

  it('手机号脱敏', () => {
    expect(maskPhone('13800138000')).toBe('138****8000')
  })
})
