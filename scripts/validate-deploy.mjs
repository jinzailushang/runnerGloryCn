#!/usr/bin/env node
/**
 * 部署前校验：拦截占位符未替换的配置，防止 cron 打到错误地址或使用弱密钥
 */
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const PLACEHOLDERS = [
  { file: 'supabase/migrations/001_pg_cron_nightly_brief.sql', patterns: ['<project-ref>', 'your-random-secret'] },
  { file: 'supabase/config.toml', patterns: ['your-project-ref'] },
]

let failed = false

for (const { file, patterns } of PLACEHOLDERS) {
  const fullPath = join(root, file)
  let content
  try {
    content = readFileSync(fullPath, 'utf8')
  } catch {
    console.error(`❌ 文件不存在: ${file}`)
    failed = true
    continue
  }

  for (const pattern of patterns) {
    if (content.includes(pattern)) {
      console.error(`❌ ${file} 仍含占位符 "${pattern}"，部署前必须替换`)
      failed = true
    }
  }
}

if (failed) {
  console.error('\n部署校验未通过，请修正后重试。')
  process.exit(1)
}

console.log('✅ 部署校验通过：未发现占位符')
