import { insertClientEvent } from '~/server/utils/clientEventLog'
import { isClientFailEventType } from '~/utils/clientEventTypes'

/** 客户端事件上报：写入 client_events 供企微日报统计 */
export default defineEventHandler(async (event) => {
  const body = await readBody<{
    type: string
    error?: string
    fileSize?: number
    stage?: string
  }>(event)

  if (!body?.type) {
    throw createError({ statusCode: 400, message: 'type required' })
  }
  if (!isClientFailEventType(body.type)) {
    throw createError({ statusCode: 400, message: 'invalid event type' })
  }

  const payload: Record<string, unknown> = {}
  if (body.error) payload.error = body.error
  if (body.fileSize != null) payload.file_size = body.fileSize
  if (body.stage) payload.stage = body.stage

  await insertClientEvent(body.type, payload)
  return { ok: true }
})
