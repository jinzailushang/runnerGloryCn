/** OCR 识别状态 */
export type OcrState =
  | 'IDLE'
  | 'UPLOADING'
  | 'RECOGNIZING'
  | 'SUCCESS'
  | 'FAIL_DEGRADED'

/** 跑步核心数据（里程 / 配速 / 心率） */
export interface RunData {
  distance: number
  paceSec: number
  avgHr: number
}

const OCR_TIMEOUT_MS = 2000

/** 降级默认英雄数据 */
export const DEGRADED_RUN_DATA: RunData = {
  distance: 10.0,
  paceSec: 330,
  avgHr: 145,
}

import { logClientEvent } from '~/utils/clientEventLog'
import { isRecognizedPayload } from '~/utils/ocrValidation'

/** 带硬超时的 OCR 请求 */
async function fetchOcrWithTimeout(
  file: File,
): Promise<Partial<RunData>> {
  const fd = new FormData()
  fd.append('img', file)
  const request = $fetch<Partial<RunData>>('/api/ocr/recognize', {
    method: 'POST',
    body: fd,
  })
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('timeout')), OCR_TIMEOUT_MS)
  })
  return Promise.race([request, timeout])
}

/**
 * OCR 防呆状态机：失败统一收敛到 FAIL_DEGRADED，绝不向用户弹「识别错误」
 */
export function useOcrMachine() {
  const state = ref<OcrState>('IDLE')
  const data = ref<RunData>({ ...DEGRADED_RUN_DATA })
  const errorHint = ref('')

  async function processImage(file: File): Promise<void> {
    state.value = 'UPLOADING'
    await new Promise((r) => setTimeout(r, 500))
    let errorType: string | null = null
    try {
      state.value = 'RECOGNIZING'
      const result = await fetchOcrWithTimeout(file)
      if (!isRecognizedPayload(result)) {
        errorType = 'low-confidence'
        throw new Error(errorType)
      }
      data.value = {
        distance: result.distance,
        paceSec: result.paceSec,
        avgHr: result.avgHr ?? 140,
      }
      state.value = 'SUCCESS'
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'unknown'
      errorType = errorType ?? msg
      await logClientEvent('OCR_FAIL', { error: errorType, fileSize: file.size })
      errorHint.value = ''
      data.value = { ...DEGRADED_RUN_DATA }
      state.value = 'FAIL_DEGRADED'
    }
  }

  function reset(): void {
    state.value = 'IDLE'
    errorHint.value = ''
    data.value = { ...DEGRADED_RUN_DATA }
  }

  return { state, data, errorHint, processImage, reset }
}
