import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * ACTIVE THEME - the one place to switch themes.
 * Folder name under src/theme/ ('tax-ridge' or 'classic').
 * Override without editing this file: VITE_THEME=classic in .env / .env.production,
 * or on the command line (VITE_THEME=classic npm run build).
 */
const DEFAULT_THEME = 'tax-ridge'

export default defineConfig(({ mode }) => {
  // loadEnv also picks up VITE_* variables set in the shell.
  const env = loadEnv(mode, '.', 'VITE_')
  const theme = env.VITE_THEME || DEFAULT_THEME

  return {
    plugins: [react()],
    server: { port: 5173 },
    resolve: {
      // `@theme/...` in the source resolves to src/theme/<active theme>/...
      alias: { '@theme': `/src/theme/${theme}` },
    },
  }
})
