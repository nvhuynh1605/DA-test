import { Button, Empty, Modal, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useVoucherWallet } from '../../hooks/useVouchers';
import { ROUTES } from '../../routes';
import { LoadError } from '../ui/LoadError';
import { VoucherCard } from './VoucherCard';
import { voucherBlockedReason } from './voucher-state';

type Props = {
  open: boolean;
  /** Tạm tính hiện tại để xét đơn tối thiểu */
  subtotal: number;
  /** Mã đang áp dụng */
  current?: string;
  onPick: (code: string) => void;
  onClose: () => void;
};

/** Chọn voucher trong ví ở trang thanh toán: mã dùng được lên trước, mã chưa đủ điều kiện ghi rõ lý do */
export function VoucherPicker({ open, subtotal, current, onPick, onClose }: Props) {
  const { t } = useTranslation();
  const wallet = useVoucherWallet(open);
  const vouchers = (wallet.data ?? [])
    .map((v) => ({ v, reason: voucherBlockedReason(t, v, subtotal) }))
    .sort((a, b) => Number(a.reason != null) - Number(b.reason != null));

  return (
    <Modal open={open} title={t('vouchers.pickerTitle')} footer={null} onCancel={onClose} width={560} destroyOnHidden>
      {wallet.isPending ? (
        <Skeleton active paragraph={{ rows: 4 }} title={false} />
      ) : wallet.isError ? (
        <LoadError onRetry={() => void wallet.refetch()} />
      ) : vouchers.length === 0 ? (
        <Empty description={t('vouchers.emptyWallet')}>
          <Link to={ROUTES.vouchers} className="font-medium text-brand-600">
            {t('vouchers.getMore')}
          </Link>
        </Empty>
      ) : (
        <>
          <ul className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
            {vouchers.map(({ v, reason }) => (
              <li key={v.id}>
                <VoucherCard
                  voucher={v}
                  blockedReason={reason}
                  highlighted={current === v.code}
                  action={
                    current === v.code ? (
                      <span className="text-sm font-medium text-brand-600">{t('vouchers.inUse')}</span>
                    ) : (
                      <Button
                        type="primary"
                        size="small"
                        disabled={reason != null}
                        onClick={() => onPick(v.code)}
                        aria-label={`${t('vouchers.use')} ${v.code}`}
                      >
                        {t('vouchers.use')}
                      </Button>
                    )
                  }
                />
              </li>
            ))}
          </ul>
          <p className="mt-3 text-center text-sm">
            <Link to={ROUTES.vouchers} className="font-medium text-brand-600">
              {t('vouchers.getMore')}
            </Link>
          </p>
        </>
      )}
    </Modal>
  );
}
