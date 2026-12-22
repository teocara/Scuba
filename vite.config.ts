import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** Puts the script and styles inside index.html, for hosts that serve one page. */
function singleFile(): Plugin {
  return {
    name: 'single-file',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const page = bundle['index.html']
      if (page?.type !== 'asset') return
      let html = String(page.source)
      for (const [name, file] of Object.entries(bundle)) {
        if (file.type === 'chunk') {
          html = html.replace(/\s*<script type="module"[^>]*src="[^"]*"><\/script>/, '')
          const code = file.code.replaceAll('</script', '<\\/script')
          html = html.replace('</body>', () => `<script type="module">\n${code}\n</script>\n  </body>`)
        } else if (name.endsWith('.css')) {
          html = html.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>\n${file.source}\n</style>`)
        } else continue
        delete bundle[name]
      }
      page.source = html.replace(/\s*<link rel="icon"[^>]*>/, '')
    },
  }
}

export default defineConfig(({ mode }) => {
  const artifact = mode === 'artifact'
  return {
    // Relative, so the build works at any path (GitHub Pages serves it under /Scuba/).
    base: './',
    publicDir: artifact ? false : 'public',
    plugins: [react(), artifact && singleFile()],
    build: artifact ? { outDir: 'dist-artifact', assetsInlineLimit: Infinity, modulePreload: false } : {},
  }
})
