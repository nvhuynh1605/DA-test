import { ShareAltOutlined } from '@ant-design/icons';
import { App, Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { productShareUrl } from '../../lib/seo';

/**
 * Chia sẻ sản phẩm: dùng bảng chia sẻ của điện thoại nếu có, không thì sao chép link.
 * Link trỏ tới trang chia sẻ của backend (có ảnh, giá khi dán vào Facebook / Zalo).
 */
export function ShareButton({ slug, name }: { slug: string; name: string }) {
  const { t } = useTranslation();
  const { message } = App.useApp();

  const share = async () => {
    const url = productShareUrl(slug);
    if (navigator.share) {
      try {
        await navigator.share({ title: name, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return; // người dùng đóng bảng chia sẻ
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      void message.success(t('product.share.copied'));
    } catch {
      void message.info(url);
    }
  };

  return (
    <Button size="large" icon={<ShareAltOutlined />} onClick={() => void share()} aria-label={t('product.share.label')}>
      <span className="sm:hidden lg:inline">{t('product.share.button')}</span>
    </Button>
  );
}
