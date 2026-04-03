import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Node.js-ийн сангуудыг Browser-д ойлгомжтой болгох полифилл
    nodePolyfills({
      include: ['stream', 'util', 'zlib', 'process', 'buffer'],
      globals: {
        Buffer: true, 
        global: true,
        process: true,
      },
    }),
  ],
  define: {
    'process.env': {},
  },
  resolve: {
    alias: {
      stream: 'stream-browserify',
      zlib: 'browserify-zlib',
    },
  },
})