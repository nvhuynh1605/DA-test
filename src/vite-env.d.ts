/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL gốc của backend API, vd: https://api.dat.vn/v1 */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
