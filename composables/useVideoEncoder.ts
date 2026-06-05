import {
  POSTER_ASPECT,
  VIDEO_ENCODE_DEFAULTS,
} from '~/composables/usePosterRenderer'
import { logClientEvent } from '~/utils/clientEventLog'

export type EncodeProfile =
  | 'WEBCODECS_MP4'
  | 'SERVER_RENDER'
  | 'POSTER_SEQUENCE'
  | 'POSTER_ONLY'

export interface EncodeOptions {
  canvas: HTMLCanvasElement
  fps: number
  durationSec: number
  drawFrame: (frameIndex: number) => void
}

export interface GenerateVideoResult {
  blob?: Blob
  url?: string
  profile: EncodeProfile
}

const H264_BASELINE = 'avc1.42E01F'
const ENCODE_QUEUE_LIMIT = 8
const KEYFRAME_INTERVAL_SEC = 2

/** 探测本地 WebCodecs 硬编码能力（仅客户端） */
export function detectEncodeProfile(hasAssetId: boolean): EncodeProfile {
  const hasWebCodecs =
    typeof window !== 'undefined' &&
    'VideoEncoder' in window &&
    'VideoFrame' in window &&
    window.isSecureContext

  if (hasWebCodecs) return 'WEBCODECS_MP4'
  if (hasAssetId) return 'SERVER_RENDER'
  return 'POSTER_SEQUENCE'
}

/** 付费/升级按钮展示前预检，避免「付费后无法交付」 */
export async function canGenerateVideo(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.isSecureContext) return false
  try {
    const result = await VideoEncoder.isConfigSupported({
      codec: H264_BASELINE,
      width: POSTER_ASPECT.width,
      height: POSTER_ASPECT.height,
      bitrate: 6_000_000,
      framerate: 60,
      hardwareAcceleration: 'prefer-hardware',
    })
    return result.supported
  } catch {
    return false
  }
}

/** 编码队列回压，防止 iOS 显存堆积 OOM */
async function drainEncoderQueue(encoder: VideoEncoder): Promise<void> {
  while (encoder.encodeQueueSize > ENCODE_QUEUE_LIMIT) {
    await new Promise<void>((r) => setTimeout(r, 0))
  }
}

/** 方案 A：WebCodecs + Fragmented MP4（动态加载 muxer，减小首包） */
async function encodeWithWebCodecs(opt: EncodeOptions): Promise<Blob> {
  const { Muxer, ArrayBufferTarget } = await import('mp4-muxer')
  const { canvas, fps, durationSec, drawFrame } = opt
  const totalFrames = Math.max(1, Math.floor(fps * durationSec))
  const width = canvas.width
  const height = canvas.height

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width, height },
    fastStart: 'fragmented',
  })

  let encoderError: Error | null = null
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => {
      encoderError = e instanceof Error ? e : new Error(String(e))
    },
  })

  encoder.configure({
    codec: H264_BASELINE,
    width,
    height,
    bitrate: 6_000_000,
    framerate: fps,
    latencyMode: 'quality',
    hardwareAcceleration: 'prefer-hardware',
  })

  const frameDurationUs = Math.round(1_000_000 / fps)
  const keyframeStep = Math.max(1, fps * KEYFRAME_INTERVAL_SEC)

  for (let i = 0; i < totalFrames; i++) {
    if (encoderError) throw encoderError
    drawFrame(i)
    const frame = new VideoFrame(canvas, { timestamp: i * frameDurationUs })
    encoder.encode(frame, { keyFrame: i % keyframeStep === 0 })
    frame.close()
    await drainEncoderQueue(encoder)
  }

  await encoder.flush()
  muxer.finalize()
  encoder.close()

  const { buffer } = muxer.target
  return new Blob([buffer], { type: 'video/mp4' })
}

/** 方案 B：JPEG 帧序列兜底（无 WebCodecs 时取末帧海报） */
async function encodeWithFrameSequence(opt: EncodeOptions): Promise<Blob> {
  const { canvas, fps, durationSec, drawFrame } = opt
  const totalFrames = Math.min(Math.floor(fps * durationSec), 60)
  let lastBlob: Blob | null = null

  for (let i = 0; i < totalFrames; i++) {
    drawFrame(i)
    lastBlob = await new Promise<Blob>((res, rej) => {
      canvas.toBlob(
        (b) => (b ? res(b) : rej(new Error('toBlob failed'))),
        'image/jpeg',
        0.82,
      )
    })
  }

  if (!lastBlob) throw new Error('frame sequence empty')
  return lastBlob
}

/** 方案 C：服务端预渲染（需 assetId，接口未就绪时由上层降级） */
async function encodeWithServerRender(
  assetId: string,
): Promise<{ url: string; isVideo: boolean }> {
  const result = await $fetch<{ downloadUrl: string }>(
    `/api/video/render?assetId=${encodeURIComponent(assetId)}`,
  )
  return { url: result.downloadUrl, isVideo: true }
}

/** 最终兜底：单帧高清 PNG */
async function encodePosterOnly(opt: EncodeOptions): Promise<Blob> {
  const lastIndex = Math.max(0, Math.floor(opt.fps * opt.durationSec) - 1)
  opt.drawFrame(lastIndex)
  const png = await new Promise<Blob>((res, rej) => {
    opt.canvas.toBlob(
      (b) => (b ? res(b) : rej(new Error('poster toBlob failed'))),
      'image/png',
      0.92,
    )
  })
  return png
}

/** 按 profile 尝试主链路编码 */
async function runProfileEncode(
  profile: EncodeProfile,
  opt: EncodeOptions,
  assetId?: string,
): Promise<GenerateVideoResult | null> {
  if (profile === 'WEBCODECS_MP4') {
    return { blob: await encodeWithWebCodecs(opt), profile }
  }
  if (profile === 'SERVER_RENDER' && assetId) {
    const serverResult = await encodeWithServerRender(assetId)
    return { url: serverResult.url, profile }
  }
  if (profile === 'POSTER_SEQUENCE') {
    return { blob: await encodeWithFrameSequence(opt), profile }
  }
  return null
}

/**
 * 四级瀑布统一入口：WebCodecs → 服务端 → 帧序列 → 单帧海报，永不黑屏
 */
export async function generateVideoAsset(
  opt: EncodeOptions,
  assetId?: string,
): Promise<GenerateVideoResult> {
  const profile = detectEncodeProfile(!!assetId)
  try {
    const primary = await runProfileEncode(profile, opt, assetId)
    if (primary) return primary
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'encode_failed'
    console.warn('[encoder] 主链路失败，降级海报', e)
    await logClientEvent('ENCODE_FAIL', { error: msg, stage: profile })
  }
  return {
    blob: await encodePosterOnly(opt),
    profile: 'POSTER_ONLY',
  }
}

/** 构建默认编码选项（与海报画布 4:5 一致） */
export function buildDefaultEncodeOptions(
  canvas: HTMLCanvasElement,
  drawFrame: (frameIndex: number) => void,
): EncodeOptions {
  return {
    canvas,
    fps: VIDEO_ENCODE_DEFAULTS.fps,
    durationSec: VIDEO_ENCODE_DEFAULTS.durationSec,
    drawFrame,
  }
}
