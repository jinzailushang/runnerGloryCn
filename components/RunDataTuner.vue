<template>
  <div class="rounded-3xl bg-rg-bg p-6 ring-1 ring-white/10">
    <p class="mb-1 text-base text-rg-cyan">✨ AI 已捕捉到你的伟大轨迹线条</p>
    <p class="mb-6 text-xs text-gray-500">
      截图反光未看清数字，请主理人微调你的英雄数据：
    </p>

    <TunerRow label="里程" :display="`${data.distance.toFixed(1)} KM`">
      <input
        v-model.number="data.distance"
        type="range"
        min="1"
        max="100"
        step="0.1"
        class="tuner-slider"
      >
    </TunerRow>

    <TunerRow label="配速" :display="formatPace(data.paceSec)">
      <input
        v-model.number="data.paceSec"
        type="range"
        min="180"
        max="600"
        step="1"
        class="tuner-slider"
      >
    </TunerRow>

    <TunerRow label="平均心率" :display="`${data.avgHr} bpm`">
      <input
        v-model.number="data.avgHr"
        type="range"
        min="80"
        max="200"
        step="1"
        class="tuner-slider"
      >
    </TunerRow>

    <button
      type="button"
      class="mt-6 w-full rounded-xl bg-gradient-to-r from-rg-gold to-[#b8932c] py-3 font-semibold text-black"
      @click="emitConfirm"
    >
      生成我的史诗海报
    </button>
  </div>
</template>

<script setup lang="ts">
import type { RunData } from '~/composables/useOcrMachine'
import { formatPace } from '~/utils/formatPace'

const props = defineProps<{ modelValue: RunData }>()
const emit = defineEmits<{ confirm: [RunData] }>()

const data = reactive({ ...props.modelValue })

watch(
  () => props.modelValue,
  (v) => {
    Object.assign(data, v)
  },
  { deep: true },
)

function emitConfirm(): void {
  emit('confirm', { ...data })
}
</script>

<style scoped>
.tuner-slider {
  @apply h-1 w-full appearance-none rounded-full bg-white/10 accent-[#D4AF37];
}
</style>
