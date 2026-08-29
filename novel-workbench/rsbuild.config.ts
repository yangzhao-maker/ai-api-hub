import { defineConfig } from '@rsbuild/core'
import { pluginReact } from '@rsbuild/plugin-react'

export default defineConfig({
  plugins: [pluginReact()],
  source: {
    entry: {
      index: './src/main.tsx',
    },
  },
  dev: {
    assetPrefix: '/',
  },
  server: {
    port: 5188,
  },
  output: {
    assetPrefix: './',
  },
})
