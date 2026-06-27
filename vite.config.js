import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' faz os caminhos de assets serem relativos, o que facilita
// rodar o app abrindo o index.html ou empacotando depois (Tauri/Electron).
export default defineConfig({
  plugins: [react()],
  base: './',
})
