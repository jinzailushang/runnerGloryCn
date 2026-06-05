// Nuxt 3 配置：SSG 静态壳 + API 分离（模块 5.1）
export default defineNuxtConfig({
  modules: ['@nuxtjs/tailwindcss'],

  // ① 静态壳 SSG：首屏 HTML 预渲染走 CDN，API 走 Node 运行时
  ssr: true,
  nitro: {
    preset: 'node-server',
    prerender: {
      routes: ['/'],
      crawlLinks: false,
    },
  },

  devtools: { enabled: false },

  runtimeConfig: {
    ocrMockMode: process.env.OCR_MOCK_MODE ?? 'auto',
    supabaseUrl: process.env.SUPABASE_URL ?? '',
    supabaseServiceKey: process.env.SUPABASE_SERVICE_KEY ?? '',
    phoneHmacSecret: process.env.PHONE_HMAC_SECRET ?? '',
    aesKey: process.env.AES_KEY ?? '',
    hupijiaoAppId: process.env.HUPIJIAO_APP_ID ?? '',
    hupijiaoAppSecret: process.env.HUPIJIAO_APP_SECRET ?? '',
    siteUrl: process.env.SITE_URL ?? '',
    public: {},
  },

  app: {
    head: {
      title: 'Runner Glory · 跑者荣耀',
      meta: [
        {
          name: 'viewport',
          content:
            'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover',
        },
        { name: 'x5-page-mode', content: 'app' },
        { name: 'format-detection', content: 'telephone=no' },
      ],
      style: [
        {
          children: 'html,body{background:#0D0E10;margin:0}',
        },
      ],
    },
  },

  tailwindcss: {
    config: {
      content: [
        './components/**/*.{vue,ts}',
        './pages/**/*.vue',
        './app.vue',
      ],
      safelist: ['bg-[#D4AF37]', 'bg-[#00E5FF]', 'aspect-[4/5]'],
    },
  },

  // ⑤ 重库拆 chunk：Week2 引入 mp4-muxer / three 后取消注释
  // vite: { build: { rollupOptions: { output: { manualChunks: { ... } } } } } },

  compatibilityDate: '2024-11-01',
})
