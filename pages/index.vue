<template>
  <main class="min-h-screen bg-rg-bg px-5 pb-12 text-white">
    <LaunchpadHero />

    <template v-if="appPhase === 'launchpad'">
      <template v-if="ocrState === 'IDLE'">
        <LaunchpadUpload @pick="onPickImage" @manual="enterManualDegraded" />
        <AssetRecoverPanel ref="recoverPanelRef" @recovered="onAssetRecovered" />
        <p class="mt-10 text-center text-xs leading-relaxed text-gray-500">
          🛡️ 安全与自尊保护已默认开启：<br>
          已自动为您拦截家庭住址敏感区域，并对低速配速进行美学隐藏。
        </p>
      </template>

      <RunDataTuner
        v-else-if="ocrState === 'FAIL_DEGRADED'"
        v-model="ocrData"
        class="mt-8"
        @confirm="enterTheater"
      />
    </template>

    <TheaterView
      v-else
      ref="theaterRef"
      :run-data="ocrData"
      :track="trackPoints"
      :style-id="intentStyleId"
      @back="backToLaunchpad"
      @save="onPresentBlob"
      @upgrade-video="openShadowOverlay"
    />

    <LaunchpadRecognizing v-if="showRecognizingOverlay" />

    <ShadowIntentOverlay
      :visible="shadowOverlayVisible"
      :geo="trackPoints"
      :style-id="intentStyleId"
      :meta="intentMeta"
      @close="shadowOverlayVisible = false"
    />

    <WxSaveOverlay
      :visible="saveOverlayVisible"
      :preview-url="savePreviewUrl"
      :is-video="saveIsVideo"
      @close="closeSaveOverlay"
    />
  </main>
</template>

<script setup lang="ts">
import { createDefaultTrack } from '~/utils/defaultTrack'
import { DEGRADED_RUN_DATA, useOcrMachine } from '~/composables/useOcrMachine'
import {
  presentForLongPress,
  revokeWxSaveUrl,
} from '~/composables/useWxSave'
import type { PosterStyleId } from '~/utils/posterCopy'
import type { GenerateVideoResult } from '~/composables/useVideoEncoder'
import {
  metaToRunData,
  type RecoveredAsset,
} from '~/composables/useAssetRecovery'

/** 应用主阶段：接入页 / 美学剧场 */
type AppPhase = 'launchpad' | 'theater'

const {
  state: ocrState,
  data: ocrData,
  processImage,
  reset: resetOcr,
} = useOcrMachine()

const appPhase = ref<AppPhase>('launchpad')
const trackPoints = ref<number[][]>(createDefaultTrack())

const theaterRef = ref<{ generateVideo: () => Promise<GenerateVideoResult | null> } | null>(
  null,
)
const recoverPanelRef = ref<{ autoRecoverFromCache: () => Promise<void> } | null>(null)
const intentStyleId = ref<PosterStyleId>(0)
const shadowOverlayVisible = ref(false)

const saveOverlayVisible = ref(false)
const savePreviewUrl = ref('')
const saveIsVideo = ref(false)

const intentMeta = computed(() => ({
  distance: ocrData.value.distance,
  paceSec: ocrData.value.paceSec,
  avgHr: ocrData.value.avgHr,
}))

const showRecognizingOverlay = computed(
  () => ocrState.value === 'UPLOADING' || ocrState.value === 'RECOGNIZING',
)

watch(ocrState, (st) => {
  if (st === 'SUCCESS') enterTheater()
})

async function onPickImage(file: File): Promise<void> {
  await processImage(file)
}

/** 用户主动选手动无痕：直接进入降级微调 */
function enterManualDegraded(): void {
  ocrData.value = { ...DEGRADED_RUN_DATA }
  ocrState.value = 'FAIL_DEGRADED'
}

function enterTheater(): void {
  trackPoints.value = createDefaultTrack()
  appPhase.value = 'theater'
}

function backToLaunchpad(): void {
  appPhase.value = 'launchpad'
  resetOcr()
  shadowOverlayVisible.value = false
}

function openShadowOverlay(styleId: PosterStyleId): void {
  intentStyleId.value = styleId
  shadowOverlayVisible.value = true
}

/** 找回成功后：应用轨迹基因并进入剧场，付费资产自动本地编码 */
async function onAssetRecovered(asset: RecoveredAsset): Promise<void> {
  trackPoints.value = asset.geo
  ocrData.value = metaToRunData(asset.meta)
  intentStyleId.value = (asset.style_id ?? 0) as PosterStyleId
  appPhase.value = 'theater'

  await nextTick()
  if (asset.is_paid) {
    const result = await theaterRef.value?.generateVideo()
    if (result?.blob) onPresentBlob(result.blob)
    else if (result?.url) onPresentRemoteUrl(result.url, true)
  }
}

/** 支付回跳 ?paid=1：自动找回并交付 */
async function handlePaidReturn(): Promise<void> {
  const route = useRoute()
  if (route.query.paid !== '1') return
  await recoverPanelRef.value?.autoRecoverFromCache()
}

onMounted(() => {
  handlePaidReturn()
})

function onPresentBlob(blob: Blob): void {
  clearSavePreview()
  const { url, isVideo } = presentForLongPress(blob)
  savePreviewUrl.value = url
  saveIsVideo.value = isVideo
  saveOverlayVisible.value = true
}

function onPresentRemoteUrl(url: string, isVideo: boolean): void {
  clearSavePreview()
  savePreviewUrl.value = url
  saveIsVideo.value = isVideo
  saveOverlayVisible.value = true
}

function clearSavePreview(): void {
  if (savePreviewUrl.value.startsWith('blob:')) {
    revokeWxSaveUrl(savePreviewUrl.value)
  }
  savePreviewUrl.value = ''
}

function closeSaveOverlay(): void {
  saveOverlayVisible.value = false
  clearSavePreview()
}

onUnmounted(() => {
  clearSavePreview()
})
</script>
