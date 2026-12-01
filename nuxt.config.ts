import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['shadcn-nuxt'],

  shadcn: {
    // Prefix for all the imported components
    prefix: '',
    // Directory that the components live in
    componentDir: '@/components/ui'
  },

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()]
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en-AU' },
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' }
      ]
    },
    pageTransition: {
      name: 'page',
      mode: 'out-in'
    }
  },

  // Static build, served by a Cloudflare Worker as static assets (see
  // wrangler.jsonc). Pinned to 'static' to match the Mindweb client sites,
  // rather than letting Cloudflare's build servers auto-detect a preset.
  nitro: {
    preset: 'static',
    prerender: {
      crawlLinks: false,
      routes: ['/', '/contact', '/experience', '/projects', '/services']
    }
  },

  compatibilityDate: '2025-07-15',

  devtools: { enabled: true }
})
