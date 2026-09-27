import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, '')
  const apiUrl = env.VITE_API_URL || 'http://localhost:3006'

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          /**
           * Satici kodu ayri parcalarda: uygulama guncellemeleri
           * kutuphane onbellegini bosa cikarmasin.
           * rolldown fonksiyon bekliyor, nesne bicimi kabul etmiyor.
           */
          manualChunks(id: string) {
            if (!id.includes('node_modules')) {
              return undefined
            }

            // Windows'ta yol ayraci ters bolu; kiyaslamadan once duzlestir.
            const modulePath = id.split('\\').join('/')
            const inPackage = (name: string) =>
              modulePath.includes(`/node_modules/${name}/`)

            if (
              ['react', 'react-dom', 'react-router', 'react-router-dom', 'scheduler'].some(
                inPackage,
              )
            ) {
              return 'vendor-react'
            }

            if (id.includes('@tanstack')) {
              return 'vendor-query'
            }

            if (
              id.includes('react-hook-form') ||
              id.includes('@hookform') ||
              id.includes('zod')
            ) {
              return 'vendor-forms'
            }

            if (id.includes('lucide-react') || id.includes('sonner')) {
              return 'vendor-ui'
            }

            return 'vendor'
          },
        },
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: apiUrl,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
  }
})
