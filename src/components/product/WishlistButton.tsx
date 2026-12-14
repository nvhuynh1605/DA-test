import { HeartFilled, HeartOutlined } from '@ant-design/icons';
import { Button, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { useWishlist } from '../../hooks/useWishlist';
import type { Product } from '../../types';

type Props = {
  product: Product;
  /** card: nút tròn nhỏ đè lên ảnh; detail: nút cạnh "Thêm vào giỏ" */
  variant?: 'card' | 'detail';
};

export function WishlistButton({ product, variant = 'card' }: Props) {
  const { t } = useTranslation();
  const wishlist = useWishlist();
  if (!wishlist.enabled) return null;

  const liked = wishlist.has(product.id);
  const label = t(liked ? 'wishlist.remove' : 'wishlist.add');
  const icon = liked ? <HeartFilled className="text-rose-500" /> : <HeartOutlined />;

  if (variant === 'detail') {
    return (
      <Button size="large" icon={icon} onClick={() => wishlist.toggle(product)} aria-pressed={liked}>
        {label}
      </Button>
    );
  }
  return (
    <Tooltip title={label}>
      <Button
        shape="circle"
        icon={icon}
        onClick={() => wishlist.toggle(product)}
        aria-pressed={liked}
        aria-label={`${label}: ${product.name}`}
        className="border-0 bg-white/90 shadow-sm backdrop-blur"
      />
    </Tooltip>
  );
}
