import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { runNightlyBrief } from '../_shared/nightlyBriefHandler.ts'

/** 每晚 21:00（北京时间）由 pg_cron 触发，聚合当日数据推送企微 */
Deno.serve(async (req) => {
  const result = await runNightlyBrief(
    { authHeader: req.headers.get('Authorization') },
    {
      cronToken: Deno.env.get('CRON_SECRET_TOKEN'),
      webhookUrl: Deno.env.get('WX_BOT_WEBHOOK'),
      supabaseUrl: Deno.env.get('SUPABASE_URL'),
      serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
    },
    { createClient, fetch },
  )
  return new Response(result.body, { status: result.status })
})
