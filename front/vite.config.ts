import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'

// HTTPS local (mkcert) : nécessaire pour tester la caméra (scanner QR) depuis
// un autre appareil sur le réseau — getUserMedia exige un contexte sécurisé,
// et une IP réseau en http:// n'en est pas un. Optionnel : si les fichiers
// n'existent pas (pas de mkcert généré), on retombe sur du http:// normal.
const keyPath = path.resolve(import.meta.dirname, 'localhost+1-key.pem')
const certPath = path.resolve(import.meta.dirname, 'localhost+1.pem')
const hasLocalCert = fs.existsSync(keyPath) && fs.existsSync(certPath)

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    https: hasLocalCert ? { key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) } : undefined,
    proxy: {
      '/api': 'http://localhost:3000',
      '/health': 'http://localhost:3000',
    },
  },
})
