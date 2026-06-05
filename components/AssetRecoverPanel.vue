<template>
  <section class="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
    <h2 class="text-sm font-medium text-rg-gold">
      🔑 找回我的艺术作品
    </h2>
    <p class="mt-1 text-xs text-gray-500">
      输入支付时使用的手机号，云端仅回传轨迹基因（&lt;5KB），视频在本地 GPU 重生
    </p>

    <input
      v-model="phone"
      type="tel"
      maxlength="11"
      inputmode="numeric"
      placeholder="手机号"
      class="mt-4 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center text-white outline-none focus:border-rg-gold/60"
    >

    <p
      v-if="statusHint"
      class="mt-2 text-xs"
      :class="statusHintClass"
    >
      {{ statusHint }}
    </p>

    <button
      type="button"
      :disabled="!validPhone || loading"
      class="mt-4 w-full rounded-xl border border-rg-cyan/40 py-3 text-sm text-rg-cyan transition disabled:opacity-40"
      @click="onRecover"
    >
      {{ loading ? '查询中…' : '找回作品' }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { isValidCnPhone } from '~/utils/phone'
import { readLastPhone } from '~/utils/deviceFp'
import { useAssetRecovery, type RecoveredAsset } from '~/composables/useAssetRecovery'

const emit = defineEmits<{
  recovered: [asset: RecoveredAsset]
}>()

const phone = ref(readLastPhone())
const loading = ref(false)
const { state, checkResult, errorMsg, recover } = useAssetRecovery()

const validPhone = computed(() => isValidCnPhone(phone.value))

const statusHint = computed(() => {
  if (errorMsg.value) return errorMsg.value
  if (state.value === 'EXPIRED') return '作品已过期，请重新制作'
  if (state.value === 'NONE') return '未找到作品，请确认手机号'
  if (checkResult.value?.found && checkResult.value.maskedPhone) {
    return `已找到 ${checkResult.value.maskedPhone} 的作品${checkResult.value.isPaid ? '（已付费）' : ''}`
  }
  return ''
})

const statusHintClass = computed(() => {
  if (state.value === 'EXPIRED' || state.value === 'NONE' || errorMsg.value) {
    return 'text-red-400'
  }
  return 'text-gray-400'
})

/** 触发找回并通知父组件应用轨迹基因 */
async function onRecover(): Promise<void> {
  if (!validPhone.value || loading.value) return
  loading.value = true
  try {
    const asset = await recover(phone.value)
    if (asset) emit('recovered', asset)
  } finally {
    loading.value = false
  }
}

/** 支付回跳后自动找回 */
async function autoRecoverFromCache(): Promise<void> {
  if (!validPhone.value) return
  loading.value = true
  try {
    const asset = await recover(phone.value)
    if (asset) emit('recovered', asset)
  } finally {
    loading.value = false
  }
}

defineExpose({ autoRecoverFromCache })
</script>
