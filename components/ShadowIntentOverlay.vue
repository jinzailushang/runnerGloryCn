<template>
  <Transition name="fade">
    <div
      v-if="visible"
      class="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 backdrop-blur-md"
      @click.self="onClose"
    >
      <div
        class="mx-5 w-full max-w-sm rounded-3xl border border-rg-gold/30 bg-rg-bg/95 p-7 text-center shadow-[0_0_48px_rgba(212,175,55,0.18)]"
      >
        <div class="mb-1 text-xs tracking-[0.35em] text-rg-cyan/80">
          RUNNER GLORY
        </div>
        <h2 class="text-lg font-semibold tracking-wide text-rg-gold">
          ✨ 艺术算力席位锁定中
        </h2>

        <div class="my-5 flex justify-center gap-2">
          <span
            v-for="n in 3"
            :key="n"
            class="h-2 w-2 animate-pulse rounded-full bg-rg-cyan"
            :style="{ animationDelay: `${(n - 1) * 0.2}s` }"
          />
        </div>

        <p class="text-sm leading-relaxed text-gray-300">
          您的跑步艺术作品已进入优先制作队列。<br>
          候补序号：<span class="font-bold text-rg-gold">{{ queueNo }}</span>
        </p>
        <p class="mt-2 text-xs text-gray-500">
          制作完成通知将通过此网页自助查询，请保存手机号作为找回凭证。
        </p>

        <input
          v-model="phone"
          type="tel"
          maxlength="11"
          inputmode="numeric"
          placeholder="输入手机号锁定席位"
          class="mt-5 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center text-white outline-none transition focus:border-rg-gold/60 focus:ring-1 focus:ring-rg-gold/30"
        >

        <p
          v-if="errorMsg"
          class="mt-2 text-xs text-red-400"
        >
          {{ errorMsg }}
        </p>

        <button
          type="button"
          :disabled="!validPhone || submitting"
          class="mt-4 w-full rounded-xl bg-gradient-to-r from-rg-gold to-[#b8932c] py-3 font-semibold text-black transition active:scale-[0.98] disabled:opacity-40"
          @click="lockSeat"
        >
          {{ submitting ? '跳转支付中...' : '¥9.9 解锁 4K 高燃视频' }}
        </button>
        <button
          type="button"
          class="mt-3 text-xs text-gray-500 underline-offset-2 hover:text-gray-400"
          @click="onClose"
        >
          暂不需要
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { isValidCnPhone } from '~/utils/phone'
import { getOrCreateDeviceFp, saveLastPhone } from '~/utils/deviceFp'

const props = defineProps<{
  visible: boolean
  geo: number[][]
  styleId: number
  meta: Record<string, unknown>
}>()

const emit = defineEmits<{
  close: []
}>()

const phone = ref('')
const submitting = ref(false)
const errorMsg = ref('')
const queueNo = ref(Math.floor(38 + Math.random() * 60))

const validPhone = computed(() => isValidCnPhone(phone.value))

/** 第二周：虎皮椒免签下单，支付成功后 webhook 自动解锁 */
async function lockSeat(): Promise<void> {
  if (!validPhone.value || submitting.value) return
  submitting.value = true
  errorMsg.value = ''
  try {
    const result = await $fetch<{ payUrl: string }>('/api/pay/create', {
      method: 'POST',
      body: {
        phone: phone.value,
        deviceFp: getOrCreateDeviceFp(),
        geo: props.geo,
        styleId: props.styleId,
        meta: props.meta,
      },
    })
    saveLastPhone(phone.value)
    if (result.payUrl) {
      window.location.href = result.payUrl
      return
    }
    errorMsg.value = '支付链接获取失败，请稍后重试'
  } catch (e: unknown) {
    errorMsg.value =
      e && typeof e === 'object' && 'data' in e
        ? String((e as { data?: { message?: string } }).data?.message ?? '支付发起失败，请稍后重试')
        : '支付发起失败，请稍后重试'
  } finally {
    submitting.value = false
  }
}

function onClose(): void {
  emit('close')
}

watch(
  () => props.visible,
  (v) => {
    if (!v) {
      phone.value = ''
      errorMsg.value = ''
    }
  },
)
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
