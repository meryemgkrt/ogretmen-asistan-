import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { handleAI } from './server/ai.js'

// Aşama 4: /api/ai adresini geliştirme (npm run dev) ve önizleme (npm run preview)
// sunucusuna bağlar. Anahtar .env.local dosyasından okunur ve SADECE sunucuda kalır:
// Vite tarayıcıya yalnızca VITE_ ile başlayan değişkenleri verir.
// Bilgisayarında şifre isteğe bağlıdır: .env.local içine APP_PASSWORD yazarsan burada da sorulur.
function aiApi(apiKey, password) {
  const mount = (server) => {
    server.middlewares.use('/api/ai', (req, res) => { handleAI(req, res, { apiKey, password }) })
  }
  return { name: 'ogretmen-asistani-api', configureServer: mount, configurePreviewServer: mount }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), aiApi(env.ANTHROPIC_API_KEY, env.APP_PASSWORD)],
  }
})
