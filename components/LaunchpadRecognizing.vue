<template>
  <div
    class="fixed inset-0 z-40 flex flex-col items-center justify-center bg-black/90"
    role="status"
    aria-live="polite"
  >
    <div class="relative flex h-4 w-4 items-center justify-center">
      <span
        class="absolute inline-flex h-full w-full animate-ping rounded-full bg-rg-cyan opacity-60"
      />
      <span class="relative inline-flex h-4 w-4 rounded-full bg-rg-cyan" />
    </div>
    <p class="mt-8 text-center text-sm tracking-wide text-rg-cyan/90">
      {{ message }}
    </p>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{ message?: string }>(),
  { message: 'AI 正在解构你的运动灵魂...' },
)
</script>
