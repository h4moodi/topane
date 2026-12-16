import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Lets the app read GOOGLE_PLACES_API_KEY / GOOGLE_MAPS_API_KEY from .env.
  // Anything read here ends up in the browser bundle, so restrict the key (see README).
  envPrefix: ['VITE_', 'GOOGLE_'],
})
