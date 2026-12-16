/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly GOOGLE_PLACES_API_KEY?: string
  readonly GOOGLE_MAPS_API_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
