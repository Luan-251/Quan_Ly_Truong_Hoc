/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Địa chỉ API. Để trống = '/api' (dùng proxy của Vite khi phát triển). */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
