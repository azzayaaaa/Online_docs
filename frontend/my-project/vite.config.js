import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Node.js-ийн сангуудыг Browser-д ойлгомжтой болгох полифилл
    nodePolyfills({
      // stream, buffer, process зэрэг хэрэгцээт сангуудыг идэвхжүүлэх
      include: ['stream', 'util', 'zlib', 'process', 'buffer'],
      globals: {
        Buffer: true, 
        global: true,
        process: true,
      },
    }),
  ],
  // Зарим хуучин сангуудад зориулсан нэмэлт тохиргоо
  define: {
    'process.env': {},
  },
  resolve: {
    alias: {
      // Хэрэв ямар нэг сан шууд 'stream' гэж дуудаад байвал энд зааж өгч болно
      stream: 'stream-browserify',
      zlib: 'browserify-zlib',
    },
  },
})