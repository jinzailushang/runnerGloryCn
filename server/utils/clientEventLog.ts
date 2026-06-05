import type { ClientFailEventType } from '~/utils/clientEventTypes'
import { serverSupabase } from '~/server/utils/supabase'

export interface ServerEventExtra {
  order_id?: string
  asset_id?: string
  phone_hash?: string
}

/** 服务端写入 client_events（静默失败，供 webhook 等链路复用） */
export async function insertClientEvent(
  type: ClientFailEventType,
  payload?: Record<string, unknown>,
  extra?: ServerEventExtra,
): Promise<void> {
  try {
    const supa = serverSupabase()
    await supa.from('client_events').insert({
      type,
      payload: payload && Object.keys(payload).length ? payload : null,
      ...extra,
    })
  } catch (e) {
    console.warn('[client_event] 落库失败', e)
  }
}
