<template>
  <label
    class="mt-10 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-white/5 px-6 py-14 transition hover:border-rg-gold/40"
  >
    <span class="text-4xl" aria-hidden="true">📷</span>
    <span class="mt-4 text-base font-medium text-white">点击上传你的运动截图</span>
    <span class="mt-2 text-xs text-gray-500">支持 Keep / 悦跑圈 / 华为 / 咕咚等截图</span>
    <input
      type="file"
      accept="image/*"
      class="sr-only"
      @change="onFileChange"
    >
  </label>
  <button
    type="button"
    class="mt-6 w-full text-center text-sm text-gray-500 underline-offset-2 hover:text-rg-cyan hover:underline"
    @click="emit('manual')"
  >
    手动开启无痕模式
  </button>
</template>

<script setup lang="ts">
const emit = defineEmits<{
  pick: [file: File]
  manual: []
}>()

function onFileChange(ev: Event): void {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) emit('pick', file)
  input.value = ''
}
</script>
