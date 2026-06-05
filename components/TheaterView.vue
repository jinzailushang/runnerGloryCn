<template>

  <section class="pb-10">

    <button

      type="button"

      class="mb-4 text-sm text-gray-400 transition hover:text-gray-200"

      @click="emit('back')"

    >

      ‹ 重传

    </button>



    <div class="mb-3 flex items-center justify-between text-xs text-gray-400">

      <button

        type="button"

        class="rounded-lg px-2 py-1 ring-1 ring-white/10 transition hover:ring-rg-gold/30"

        @click="hideStats = !hideStats"

      >

        {{ hideStats ? '👁️ 显示数字' : '👁️ 隐藏数字' }}

      </button>

      <span class="tracking-widest text-rg-gold/80">S H E N Z H E N &nbsp; B A Y</span>

      <button

        type="button"

        class="rounded-lg px-2 py-1 ring-1 ring-white/10 transition hover:ring-rg-gold/30"

        @click="toggleStyle"

      >

        🎨 换风格

      </button>

    </div>



    <PosterCanvas

      ref="posterRef"

      :run-data="runData"

      :style-id="styleId"

      :track="track"

      :hide-stats="hideStats"

    />



    <button

      type="button"

      class="mt-6 w-full rounded-xl bg-gradient-to-r from-rg-gold to-[#b8932c] py-3 font-semibold text-black shadow-lg shadow-rg-gold/10 transition active:scale-[0.99]"

      @click="emitSave"

    >

      ✨ 保存高清美学海报 (发朋友圈)

    </button>



    <button

      v-if="videoCapable"

      type="button"

      :disabled="isEncoding"

      class="mt-4 w-full rounded-xl border border-rg-cyan/40 bg-gradient-to-r from-rg-cyan/15 to-transparent py-3 text-sm font-medium text-rg-cyan transition active:scale-[0.99] disabled:opacity-50"

      @click="emit('upgrade-video', styleId)"

    >

      🎬 升级成 4K 高燃短视频（本地 GPU 编码）

    </button>

    <p

      v-else

      class="mt-8 text-center text-xs leading-relaxed text-gray-500"

    >

      🎥 当前设备暂不支持本地视频编码<br>

      可先保存高清海报，或换用 iOS 16.4+ / 新版安卓微信

    </p>



    <div

      v-if="isEncoding"

      class="fixed inset-x-4 bottom-8 z-40 rounded-2xl border border-rg-cyan/30 bg-rg-bg/95 px-5 py-4 text-center shadow-xl"

    >

      <p class="text-sm text-white">

        正在压榨 GPU 编码短视频…

      </p>

      <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">

        <div

          class="h-full rounded-full bg-gradient-to-r from-rg-cyan to-rg-gold transition-all duration-150"

          :style="{ width: `${encodePercent}%` }"

        />

      </div>

      <p class="mt-2 text-xs text-gray-500">

        {{ encodePercent }}% · 视频永不上传云端

      </p>

    </div>

  </section>

</template>



<script setup lang="ts">

import type { RunData } from '~/composables/useOcrMachine'

import type { PosterStyleId } from '~/utils/posterCopy'

import {

  renderPosterVideoFrame,

  VIDEO_ENCODE_DEFAULTS,

} from '~/composables/usePosterRenderer'

import {

  buildDefaultEncodeOptions,

  canGenerateVideo,

  generateVideoAsset,

  type GenerateVideoResult,

} from '~/composables/useVideoEncoder'



const props = defineProps<{

  runData: RunData

  track: number[][]

  styleId?: PosterStyleId

}>()



const emit = defineEmits<{

  back: []

  save: [blob: Blob]

  'upgrade-video': [styleId: PosterStyleId]

}>()



const styleId = ref<PosterStyleId>(props.styleId ?? 0)

const hideStats = ref(false)

const videoCapable = ref(false)

const isEncoding = ref(false)

const encodePercent = ref(0)

const posterRef = ref<{ getCanvas: () => HTMLCanvasElement | null } | null>(null)



onMounted(async () => {

  videoCapable.value = await canGenerateVideo()

})



watch(

  () => props.styleId,

  (id) => {

    if (id != null) styleId.value = id

  },

)



function toggleStyle(): void {

  styleId.value = styleId.value === 0 ? 1 : 0

}



async function emitSave(): Promise<void> {

  const canvas = posterRef.value?.getCanvas()

  if (!canvas) return

  const blob = await new Promise<Blob | null>((res) => {

    canvas.toBlob((b) => res(b), 'image/png', 0.92)

  })

  if (blob) emit('save', blob)

}



/** 影子测试锁定席位后：本地 WebCodecs 瀑布编码 */

async function generateVideo(): Promise<GenerateVideoResult | null> {

  const canvas = posterRef.value?.getCanvas()

  if (!canvas || isEncoding.value) return null



  isEncoding.value = true

  encodePercent.value = 0

  const totalFrames = Math.max(

    1,

    VIDEO_ENCODE_DEFAULTS.fps * VIDEO_ENCODE_DEFAULTS.durationSec,

  )



  const opt = buildDefaultEncodeOptions(canvas, (frameIndex) => {

    const progress =

      totalFrames <= 1 ? 1 : frameIndex / (totalFrames - 1)

    encodePercent.value = Math.min(

      99,

      Math.round((frameIndex / totalFrames) * 100),

    )

    renderPosterVideoFrame(

      {

        canvas,

        track: props.track,

        runData: props.runData,

        styleId: styleId.value,

        hideStats: hideStats.value,

      },

      progress,

    )

  })



  try {

    const result = await generateVideoAsset(opt)

    encodePercent.value = 100

    return result

  } finally {

    isEncoding.value = false

  }

}



defineExpose({ generateVideo })

</script>


