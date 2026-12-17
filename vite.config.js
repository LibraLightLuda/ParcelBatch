import {defineConfig} from 'vite'
import ocrAssets from './ocr-assets.js'
import react from '@vitejs/plugin-react'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Produce a double-clickable file that makes no CDN requests.
export default defineConfig({
  base: './',
  plugins: [react(), ocrAssets, {
    name: 'portable-page',
    apply: 'build',
    writeBundle(){
      const file = resolve('dist/index.html')
      const load = name => readFileSync(resolve('dist', name), 'utf8')
      const html = readFileSync(file, 'utf8')
        .replace(/href="([^"]+\.svg)"/g, (_,src)=>'href="data:image/svg+xml;base64,'+Buffer.from(load(src)).toString('base64')+'"')
        .replace(/<script[^>]+src="([^"]+)"[^>]*><\/script>/g, (_,src)=>'<script type="module">'+load(src).replaceAll('</script','<\\/script')+'</script>')
        .replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,(_,src)=>'<style>'+load(src)+'</style>')
      writeFileSync(file,html)
    }
  }],
  build:{assetsInlineLimit:6000000,cssCodeSplit:false,rollupOptions:{output:{codeSplitting:false}}}
})
