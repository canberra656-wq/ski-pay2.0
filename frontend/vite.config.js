import { defineConfig } from 'vite'
import path from 'path'

export default defineConfig({
  plugins: [],
  esbuild: {
    loader: 'jsx',
    jsx: 'automatic',
    jsxImportSource: 'react',
    include: /src\/.*\.[jt]sx?$/,
    exclude: [],
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
        '.jsx': 'jsx',
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Keep REACT_APP_ prefix working
  envPrefix: 'REACT_APP_',
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001',
        changeOrigin: true,
      },
    },
  },
})
