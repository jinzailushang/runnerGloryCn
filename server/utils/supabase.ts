import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null = null

/** 服务端 Supabase 单例（service_role，仅 Nitro 使用） */
export function serverSupabase(): SupabaseClient {
  if (client) return client
  const cfg = useRuntimeConfig()
  const url = cfg.supabaseUrl as string | undefined
  const key = cfg.supabaseServiceKey as string | undefined
  if (!url || !key) {
    throw createError({
      statusCode: 503,
      message: 'Supabase 未配置，请设置 SUPABASE_URL 与 SUPABASE_SERVICE_KEY',
    })
  }
  client = createClient(url, key, { auth: { persistSession: false } })
  return client
}
