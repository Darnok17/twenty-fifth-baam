import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// `npm run build`          -> normal build in dist/ (deploy this to Vercel / Cloudflare Pages)
// `npm run build:artifact` -> build for Claude's artifact preview in dist-artifact/
export default defineConfig(({ mode }) => ({
  base: './', // relative paths so the build works from any folder or host
  plugins: [react(), tailwindcss()],
  publicDir: mode === 'artifact' ? 'public-artifact' : 'public',
  build: mode === 'artifact' ? { outDir: 'dist-artifact', assetsInlineLimit: 0 } : { assetsInlineLimit: 0 },
}))
