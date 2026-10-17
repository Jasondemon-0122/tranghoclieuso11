import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Lắng nghe trên mọi địa chỉ mạng (0.0.0.0)
    allowedHosts: true // Cho phép truy cập qua Cloudflare Tunnel (*.trycloudflare.com), ngrok, IP nội bộ
  },
  preview: {
    host: true,
    allowedHosts: true
  }
})