import type { RunData } from '~/composables/useOcrMachine'

/** 判断 OCR 返回是否可信 */
export function isRecognizedPayload(
  result: Partial<RunData> | null | undefined,
): result is RunData {
  if (!result?.distance || !result?.paceSec) return false
  return result.distance > 0 && result.paceSec > 0
}
