import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  server: {
        proxy: {
            '/users': {
                target: 'http://localhost:3000',
                changeOrigin: true
            },
            '/games': {
                target: 'http://localhost:3000',
                changeOrigin: true
            },
            '/posts': {
                target: 'http://localhost:3000',
                changeOrigin: true
            },
            '/comments': {
                target: 'http://localhost:3000',
                changeOrigin: true
            },
            '/auth': {
                target: 'http://localhost:3000',
                changeOrigin: true
            }
        }
    }
})
