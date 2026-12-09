import { useState } from 'react';
import { App } from 'antd';
import { useTranslation } from 'react-i18next';
import { useCart } from '../contexts/cart-context';
import { getErrorMessage } from '../lib/errors';
import type { Product } from '../types';

/** Thêm vào giỏ + thông báo thành công/thất bại (vd: hết hàng) */
export function useAddToCart() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { addItem } = useCart();
  const [pending, setPending] = useState(false);

  const add = async (product: Product, quantity = 1) => {
    setPending(true);
    try {
      await addItem(product, quantity);
      void message.success(t('common.addedToCart', { name: product.name }));
      return true;
    } catch (error) {
      void message.error(getErrorMessage(error, t));
      return false;
    } finally {
      setPending(false);
    }
  };

  return { add, pending };
}
