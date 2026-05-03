import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        secure: false,
      },
      // proxy socket.io websocket connections
      '/socket.io': {
        target: 'ws://localhost:4000',
        ws: true,
      }
    }
  }
})
