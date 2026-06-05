import type { ClientFailEventType } from '~/utils/clientEventTypes'

export interface ClientEventPayload {
  error?: string
  fileSize?: number
  stage?: string
}

/**
 * 客户端静默上报失败事件（不阻断主流程）
 * 供 OCR / 编码 / 找回等前端链路复用
 */
export async function logClientEvent(
  type: ClientFailEventType,
  payload?: ClientEventPayload,
): Promise<void> {
  try {
    await $fetch('/api/events/log', {
      method: 'POST',
      body: { type, ...payload },
    })
  } catch {
    /* 运维上报失败不影响用户体验 */
  }
}
