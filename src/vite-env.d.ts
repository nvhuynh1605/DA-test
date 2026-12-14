/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL gốc của backend API, vd: https://api.dat.vn/v1 */
  readonly VITE_API_URL?: string;
  /** OAuth Client ID của Google (cùng giá trị với GOOGLE_CLIENT_ID ở backend). Trống => ẩn nút Google */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
