import type { RunData } from '~/composables/useOcrMachine'
import { resolveMockSuccess } from '~/utils/ocrMock'

export default defineEventHandler(async (event) => {
  const cfg = useRuntimeConfig()
  const form = await readMultipartFormData(event)
  const filePart = form?.find((p) => p.name === 'img')
  const filename = filePart?.filename ?? 'unknown.jpg'

  const shouldSucceed = resolveMockSuccess(filename, cfg.ocrMockMode as string)

  if (!shouldSucceed) {
    return { distance: 0, paceSec: 0, avgHr: 0 }
  }

  const payload: RunData = {
    distance: 15.2,
    paceSec: 318,
    avgHr: 142,
  }
  return payload
})
