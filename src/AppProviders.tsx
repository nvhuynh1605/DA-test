import type { ReactNode } from 'react';
import { StyleProvider } from '@ant-design/cssinjs';
import { App as AntApp, ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import viVN from 'antd/locale/vi_VN';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { AuthProvider } from './contexts/AuthProvider';
import { CartProvider } from './contexts/CartProvider';
import { theme } from './theme';

export function AppProviders({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation();

  return (
    // layer: đưa CSS của antd vào @layer antd (xem thứ tự layer trong index.css)
    <StyleProvider layer>
      <ConfigProvider theme={theme} locale={i18n.language === 'en' ? enUS : viVN}>
        {/* AntApp: để message/notification/modal dùng đúng theme (qua App.useApp()) */}
        <AntApp>
          {/*
           * LazyMotion + component `m` (motion/react-m) thay cho `motion.*` => bundle nhẹ hơn ~25KB gzip.
           * strict: báo lỗi nếu lỡ dùng `motion.div` ở đâu đó.
           * MotionConfig: tôn trọng cài đặt "giảm chuyển động" của hệ điều hành.
           */}
          <LazyMotion features={domAnimation} strict>
            <MotionConfig reducedMotion="user">
              <AuthProvider>
                <CartProvider>{children}</CartProvider>
              </AuthProvider>
            </MotionConfig>
          </LazyMotion>
        </AntApp>
      </ConfigProvider>
    </StyleProvider>
  );
}
