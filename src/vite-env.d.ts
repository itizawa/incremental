/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_RANKING_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
