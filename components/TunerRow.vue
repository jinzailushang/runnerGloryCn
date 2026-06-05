<template>
  <div class="mb-5">
    <div class="mb-2 flex items-center justify-between text-sm">
      <span class="text-gray-400">{{ label }}</span>
      <span class="font-medium text-rg-gold">{{ display }}</span>
    </div>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  label: string
  display: string
}>()
</script>
