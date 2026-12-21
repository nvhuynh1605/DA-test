import { useState } from 'react';
import { ShoppingCartOutlined } from '@ant-design/icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { App, Button, Modal } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../contexts/auth-context';
import { getErrorMessage } from '../../lib/errors';
import { formatPrice } from '../../lib/format';
import { queryKeys } from '../../lib/query';
import { ROUTES } from '../../routes';
import { orderService } from '../../services/orders';
import type { ReorderResult } from '../../types';

/**
 * "Mua lại": thêm các sản phẩm của đơn vào giỏ. Thêm đủ, giá không đổi => sang thẳng giỏ hàng;
 * có dòng hết hàng / ngừng bán / đổi giá => hiện bảng tóm tắt.
 */
export function ReorderButton({ code, total }: { code: string; total: number }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [result, setResult] = useState<ReorderResult | null>(null);

  const reorder = useMutation({
    mutationFn: () => orderService.reorder(code),
    onSuccess: (data) => {
      if (user) queryClient.setQueryData(queryKeys.cart(user.id), data.cart);
      if (data.issues.length === 0 && data.priceChanges.length === 0) {
        void message.success(t('orders.reorder.added', { count: data.addedLines }));
        void navigate(ROUTES.cart);
      } else {
        setResult(data);
      }
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  const anyAdded = (result?.addedLines ?? 0) > 0;

  return (
    <>
      <Button icon={<ShoppingCartOutlined />} loading={reorder.isPending} onClick={() => reorder.mutate()}>
        {t('orders.reorder.button')}
      </Button>
      <Modal
        open={result !== null}
        title={
          anyAdded
            ? t('orders.reorder.partialTitle', { added: result?.addedLines ?? 0, total })
            : t('orders.reorder.noneTitle')
        }
        onCancel={() => setResult(null)}
        footer={[
          <Button key="close" onClick={() => setResult(null)}>
            {t('common.actions.close')}
          </Button>,
          anyAdded && (
            <Button key="cart" type="primary" onClick={() => void navigate(ROUTES.cart)}>
              {t('orders.reorder.viewCart')}
            </Button>
          ),
        ]}
      >
        {result && result.issues.length > 0 && (
          <section className="mb-4">
            <h3 className="mb-2 font-semibold text-slate-800">{t('orders.reorder.issuesTitle')}</h3>
            <ul className="space-y-2" data-testid="reorder-issues">
              {result.issues.map((issue) => (
                <li key={issue.name} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <div className="font-medium text-slate-800">{issue.name}</div>
                  <div className="text-slate-500">
                    {t(`orders.reorder.reason.${issue.reason}`, { added: issue.added, requested: issue.requested })}
                    {issue.slug && issue.reason !== 'PARTIAL' && (
                      <Link to={ROUTES.product(issue.slug)} className="ml-2 text-brand-600">
                        {t('orders.reorder.viewProduct')}
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        {result && result.priceChanges.length > 0 && (
          <section>
            <h3 className="mb-2 font-semibold text-slate-800">{t('orders.reorder.priceTitle')}</h3>
            <ul className="space-y-2" data-testid="reorder-prices">
              {result.priceChanges.map((change) => (
                <li key={change.name} className="flex justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <span className="min-w-0 truncate text-slate-800">{change.name}</span>
                  <span className="shrink-0">
                    <span className="text-slate-400 line-through">{formatPrice(change.oldPrice)}</span>
                    <span
                      className={`ml-2 font-semibold ${change.newPrice > change.oldPrice ? 'text-red-600' : 'text-green-600'}`}
                    >
                      {formatPrice(change.newPrice)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Modal>
    </>
  );
}
