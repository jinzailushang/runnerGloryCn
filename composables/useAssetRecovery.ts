import { ref } from 'vue'
import type { RunData } from '~/composables/useOcrMachine'
import { logClientEvent } from '~/utils/clientEventLog'
import { getOrCreateDeviceFp } from '~/utils/deviceFp'

/** 找回状态机 */
export type RecoverState =
  | 'IDLE'
  | 'CHECKING'
  | 'REBUILDING'
  | 'READY'
  | 'EXPIRED'
  | 'NONE'

export interface RecoveredAsset {
  id: string
  geo: number[][]
  style_id: number
  meta: Record<string, unknown>
  is_paid: boolean
}

export interface RecoverCheckResult {
  found: boolean
  expired?: boolean
  maskedPhone?: string
  requireVerify?: boolean
  isPaid?: boolean
}

interface RecoverApiAsset {
  id: string
  geo: number[][]
  style_id: number
  meta: Record<string, unknown>
  is_paid: boolean
}

/** 将 meta 转为 RunData，缺失字段用默认值 */
export function metaToRunData(meta: Record<string, unknown>): RunData {
  return {
    distance: Number(meta.distance ?? 10),
    paceSec: Number(meta.paceSec ?? 330),
    avgHr: Number(meta.avgHr ?? 145),
  }
}

/** 资产找回 composable：CHECK → RECOVER，视频在 Theater 本地重生 */
export function useAssetRecovery() {
  const state = ref<RecoverState>('IDLE')
  const recoveredAsset = ref<RecoveredAsset | null>(null)
  const checkResult = ref<RecoverCheckResult | null>(null)
  const errorMsg = ref('')

  /** 仅检查是否存在可找回资产 */
  async function check(phone: string): Promise<RecoverCheckResult> {
    state.value = 'CHECKING'
    errorMsg.value = ''
    try {
      const res = await $fetch<RecoverCheckResult>('/api/asset/recover', {
        method: 'POST',
        body: {
          phone,
          deviceToken: getOrCreateDeviceFp(),
          requestType: 'CHECK',
        },
      })
      checkResult.value = res
      if (res.expired) {
        state.value = 'EXPIRED'
        return res
      }
      if (!res.found) {
        state.value = 'NONE'
        return res
      }
      state.value = 'IDLE'
      return res
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'check_failed'
      await logClientEvent('RECOVER_FAIL', { error: msg, stage: 'CHECK' })
      errorMsg.value = '查询失败，请稍后重试'
      state.value = 'NONE'
      return { found: false }
    }
  }

  /** 拉取轨迹基因并进入重建阶段 */
  async function recover(phone: string): Promise<RecoveredAsset | null> {
    state.value = 'CHECKING'
    errorMsg.value = ''
    try {
      const res = await $fetch<{ found: boolean; expired?: boolean; asset?: RecoverApiAsset }>(
        '/api/asset/recover',
        {
          method: 'POST',
          body: {
            phone,
            deviceToken: getOrCreateDeviceFp(),
            requestType: 'RECOVER',
          },
        },
      )

      if (res.expired) {
        state.value = 'EXPIRED'
        return null
      }
      if (!res.found || !res.asset) {
        state.value = 'NONE'
        return null
      }

      recoveredAsset.value = res.asset
      state.value = 'REBUILDING'
      return res.asset
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'recover_failed'
      await logClientEvent('RECOVER_FAIL', { error: msg, stage: 'RECOVER' })
      errorMsg.value = '找回失败，请确认手机号后重试'
      state.value = 'NONE'
      return null
    }
  }

  function markReady(): void {
    state.value = 'READY'
  }

  function reset(): void {
    state.value = 'IDLE'
    recoveredAsset.value = null
    checkResult.value = null
    errorMsg.value = ''
  }

  return {
    state,
    recoveredAsset,
    checkResult,
    errorMsg,
    check,
    recover,
    markReady,
    reset,
  }
}
