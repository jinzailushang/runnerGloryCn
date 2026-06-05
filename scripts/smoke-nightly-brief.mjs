#!/usr/bin/env node
/**
 * nightly-brief 冒烟测试：手动触发 Edge Function 验证鉴权与推送链路
 *
 * 环境变量：
 *   SUPABASE_URL        — 项目 URL（如 https://xxx.supabase.co）
 *   CRON_SECRET_TOKEN   — 与 pg_cron / Edge Function Secrets 一致
 */
const supabaseUrl = process.env.SUPABASE_URL
const cronToken = process.env.CRON_SECRET_TOKEN

if (!supabaseUrl || !cronToken) {
  console.error('❌ 缺少环境变量：SUPABASE_URL 与 CRON_SECRET_TOKEN 必填')
  process.exit(1)
}

const endpoint = `${supabaseUrl.replace(/\/$/, '')}/functions/v1/nightly-brief`

console.log(`→ POST ${endpoint}`)

const res = await fetch(endpoint, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${cronToken}`,
    'Content-Type': 'application/json',
  },
  body: '{}',
})

const body = await res.text()
console.log(`← ${res.status} ${body}`)

if (res.status === 200 && body === 'ok') {
  console.log('✅ nightly-brief 冒烟通过')
  process.exit(0)
}

console.error('❌ nightly-brief 冒烟失败')
process.exit(1)
