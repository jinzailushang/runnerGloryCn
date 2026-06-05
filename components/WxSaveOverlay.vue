<template>
  <Transition name="fade">
    <div
      v-if="visible"
      class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/75 backdrop-blur-md px-4"
      @click.self="emit('close')"
    >
      <p class="mb-3 max-w-sm text-center text-sm leading-relaxed text-gray-200">
        <span
          v-if="isVideo"
          class="text-rg-cyan"
        >🎬 短视频已就绪：</span>
        <span v-else>✨ 海报已就绪：</span>
        长按下方{{ isVideo ? '视频' : '图片' }}，选择「保存到相册」或转发给跑友。
      </p>

      <video
        v-if="previewUrl && isVideo"
        :src="previewUrl"
        playsinline
        webkit-playsinline
        muted
        loop
        autoplay
        x5-video-player-type="h5-page"
        class="aspect-[4/5] w-full max-w-sm rounded-2xl bg-black object-contain ring-1 ring-rg-gold/25"
      />
      <img
        v-else-if="previewUrl"
        :src="previewUrl"
        alt="作品预览"
        class="aspect-[4/5] w-full max-w-sm rounded-2xl object-contain ring-1 ring-rg-gold/25"
      >

      <div
        class="mt-4 flex items-center gap-2 rounded-full border border-rg-gold/20 bg-rg-bg/80 px-4 py-2 text-xs text-rg-gold/90"
      >
        <span class="inline-block h-2 w-2 animate-pulse rounded-full bg-rg-cyan" />
        微信内请勿点「下载」，长按更可靠
      </div>

      <button
        type="button"
        class="mt-5 rounded-xl px-6 py-2 text-sm text-gray-400 ring-1 ring-white/10"
        @click="emit('close')"
      >
        知道了
      </button>
    </div>
  </Transition>
</template>

<script setup lang="ts">
defineProps<{
  visible: boolean
  previewUrl: string
  isVideo?: boolean
}>()

const emit = defineEmits<{ close: [] }>()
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
