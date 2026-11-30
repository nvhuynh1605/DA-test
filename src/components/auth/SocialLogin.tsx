import { FacebookFilled, GoogleOutlined } from '@ant-design/icons';
import { App, Button, Divider } from 'antd';
import { useTranslation } from 'react-i18next';

/**
 * Nút đăng nhập mạng xã hội — hiện chỉ là giao diện.
 * Cần backend hỗ trợ OAuth (Google/Facebook) rồi chuyển hướng tới URL của backend.
 */
export function SocialLogin() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const comingSoon = () => void message.info(t('common.comingSoon'));

  return (
    <>
      <Divider plain className="my-6 text-sm text-slate-400">
        {t('auth.orContinue')}
      </Divider>
      <div className="grid grid-cols-2 gap-3">
        <Button size="large" icon={<GoogleOutlined className="text-red-500" />} onClick={comingSoon}>
          Google
        </Button>
        <Button size="large" icon={<FacebookFilled className="text-blue-600" />} onClick={comingSoon}>
          Facebook
        </Button>
      </div>
    </>
  );
}
