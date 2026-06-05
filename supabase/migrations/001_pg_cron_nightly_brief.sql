-- 模块 5.2：每晚 21:00（北京时间）企微日报
-- 部署前请替换 <project-ref> 为 Supabase 项目 ID

-- ① 启用扩展（Supabase Dashboard > Database > Extensions 亦可手动开启）
create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;

-- ② 设置 cron 鉴权密钥（与 Edge Function Secrets 中 CRON_SECRET_TOKEN 保持一致）
-- 执行前将 your-random-secret 替换为强随机字符串
alter database postgres set "app.cron_secret" = 'your-random-secret';

-- ③ 幂等：先移除同名任务再注册（避免重复调度）
select cron.unschedule(jobid)
from cron.job
where jobname = 'rg-nightly-brief';

select cron.schedule(
  'rg-nightly-brief',
  '0 13 * * *',  -- UTC 13:00 = 北京时间 21:00
  $$
  select net.http_post(
    url     := 'https://<project-ref>.supabase.co/functions/v1/nightly-brief',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.cron_secret')
    ),
    body    := '{}'::jsonb
  );
  $$
);

-- Edge Function Secrets（Dashboard > Edge Functions > Secrets）：
--   CRON_SECRET_TOKEN = 与 app.cron_secret 相同
--   WX_BOT_WEBHOOK    = 企业微信群机器人 Webhook URL
