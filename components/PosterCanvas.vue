<template>
  <div class="aspect-[4/5] w-full overflow-hidden rounded-2xl bg-black/40">
    <canvas
      ref="canvasRef"
      class="h-full w-full"
      :width="posterSize.width"
      :height="posterSize.height"
    />
  </div>
</template>

<script setup lang="ts">
import type { RunData } from '~/composables/useOcrMachine'
import {
  POSTER_ASPECT,
  renderPosterFrame,
} from '~/composables/usePosterRenderer'
import type { PosterStyleId } from '~/utils/posterCopy'

const props = defineProps<{
  runData: RunData
  styleId: PosterStyleId
  track: number[][]
  hideStats?: boolean
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const posterSize = POSTER_ASPECT

function paint(): void {
  const el = canvasRef.value
  if (!el) return
  renderPosterFrame({
    canvas: el,
    track: props.track,
    runData: props.runData,
    styleId: props.styleId,
    hideStats: props.hideStats,
    fullTrack: props.track,
  })
}

watch(
  () => [props.runData, props.styleId, props.track, props.hideStats],
  () => paint(),
  { deep: true },
)

onMounted(() => paint())

defineExpose({
  getCanvas: () => canvasRef.value,
})
</script>
