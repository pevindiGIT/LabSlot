import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// The token is readable by scripts on the page, so only this app's own scripts may run. A web server in front
// of the app should send this as a header too, with `frame-ancestors 'none'`, which a meta tag cannot set.
const policy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com',
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

// Builds only: the dev server needs inline scripts and styles for hot reloading.
const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
  ],
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), contentSecurityPolicy],
  server: {
    proxy: {
      // The preview server uses this too. The end-to-end tests point it at their own backend.
      '/api': process.env.API_URL ?? 'http://localhost:8080',
    },
  },
})
