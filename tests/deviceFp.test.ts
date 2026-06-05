import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import {
  clearLastPhone,
  getOrCreateDeviceFp,
  readLastPhone,
  saveLastPhone,
} from '~/utils/deviceFp'

describe('deviceFp', () => {
  const store = new Map<string, string>()

  beforeEach(() => {
    store.clear()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
      removeItem: (key: string) => {
        store.delete(key)
      },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('首次调用创建设备指纹并缓存', () => {
    const fp1 = getOrCreateDeviceFp()
    const fp2 = getOrCreateDeviceFp()
    expect(fp1).toMatch(/^fp_/)
    expect(fp1).toBe(fp2)
  })

  it('手机号读写与清除', () => {
    saveLastPhone('13800138000')
    expect(readLastPhone()).toBe('13800138000')
    clearLastPhone()
    expect(readLastPhone()).toBe('')
  })
})
