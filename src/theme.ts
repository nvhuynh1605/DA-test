import type { ThemeConfig } from 'antd';

/** Màu nhận diện DAT — đồng bộ với --color-brand-500 trong src/index.css */
export const BRAND_COLOR = '#0ea5e9';

/**
 * Design token cho antd.
 * Đổi giao diện antd ở đây thay vì override CSS class .ant-*.
 */
export const theme: ThemeConfig = {
  token: {
    colorPrimary: BRAND_COLOR,
    colorLink: '#0284c7', // brand-600: đậm hơn chút để chữ link đủ tương phản trên nền trắng
    borderRadius: 10,
    fontFamily: '"Be Vietnam Pro", ui-sans-serif, system-ui, sans-serif',
  },
  components: {
    Button: {
      controlHeightLG: 48,
      fontWeight: 600,
      primaryShadow: 'none',
    },
    Input: {
      controlHeightLG: 46,
    },
  },
};
