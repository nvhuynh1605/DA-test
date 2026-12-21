import { CheckOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Empty, Segmented, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { Seo } from '../components/seo/Seo';
import type { ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { PageContainer } from '../components/ui/PageContainer';
import { LoadError } from '../components/ui/LoadError';
import { TierBadge } from '../components/voucher/TierBadge';
import { VoucherCard } from '../components/voucher/VoucherCard';
import { voucherBlockedReason } from '../components/voucher/voucher-state';
import { useAuth } from '../contexts/auth-context';
import { useCollectibleVouchers, useMemberTier, useSaveVoucher, useVoucherWallet } from '../hooks/useVouchers';
import { ROUTES } from '../routes';
import type { Voucher } from '../types';

type Tab = 'available' | 'wallet';

/** Mã giảm giá: lưu mã đang có vào ví, xem ví voucher của tôi (?tab=wallet) */
export function VouchersPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'wallet' ? 'wallet' : 'available';
  const wallet = useVoucherWallet(Boolean(user));
  const tier = useMemberTier();

  return (
    <PageContainer title={t('vouchers.title')}>
      <Seo title={t('vouchers.title')} description={t('seo.vouchersDescription')} path={ROUTES.vouchers} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Segmented<Tab>
          value={tab}
          onChange={(value) => setParams(value === 'wallet' ? { tab: 'wallet' } : {}, { replace: true })}
          options={[
            { value: 'available', label: t('vouchers.available') },
            {
              value: 'wallet',
              label: wallet.data ? t('vouchers.walletCount', { count: wallet.data.length }) : t('vouchers.wallet'),
            },
          ]}
        />
        {tier.data && (
          <Link to={ROUTES.account} className="flex items-center gap-2 text-sm text-slate-600 hover:text-brand-600">
            {t('vouchers.yourTier')} <TierBadge tier={tier.data.tier} />
          </Link>
        )}
      </div>
      {tab === 'available' ? <AvailableVouchers /> : <WalletVouchers />}
    </PageContainer>
  );
}

function AvailableVouchers() {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useCollectibleVouchers();
  const { saved, toggle, pendingId } = useSaveVoucher();

  if (isPending) return <Skeleton active paragraph={{ rows: 6 }} />;
  if (isError) return <LoadError onRetry={() => void refetch()} />;
  if (data.length === 0) return <Empty description={t('vouchers.emptyAvailable')} />;

  return (
    <VoucherGrid
      vouchers={data}
      action={(v) => {
        const isSaved = saved.has(v.id);
        return (
          <Button
            size="small"
            type={isSaved ? 'default' : 'primary'}
            icon={isSaved ? <CheckOutlined /> : <PlusOutlined />}
            loading={pendingId === v.id}
            onClick={() => toggle(v.id)}
            aria-pressed={isSaved}
            aria-label={`${isSaved ? t('vouchers.savedLabel') : t('vouchers.save')} ${v.code}`}
          >
            {isSaved ? t('vouchers.savedLabel') : t('vouchers.save')}
          </Button>
        );
      }}
    />
  );
}

function WalletVouchers() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, isPending, isError, refetch } = useVoucherWallet(Boolean(user));
  const { toggle, pendingId } = useSaveVoucher();

  if (!user) {
    return (
      <Empty description={t('vouchers.loginToSee')}>
        <Button
          type="primary"
          onClick={() => navigate(ROUTES.login, { state: { from: `${ROUTES.vouchers}?tab=wallet` } })}
        >
          {t('common.actions.login')}
        </Button>
      </Empty>
    );
  }
  if (isPending) return <Skeleton active paragraph={{ rows: 6 }} />;
  if (isError) return <LoadError onRetry={() => void refetch()} />;
  if (data.length === 0) return <Empty description={t('vouchers.emptyWallet')} />;

  return (
    <VoucherGrid
      vouchers={data}
      blockedReason={(v) => voucherBlockedReason(t, v)}
      action={(v) => (
        <div className="flex gap-1">
          {v.state === 'USABLE' && (
            <Button size="small" type="link" className="px-1" onClick={() => navigate(ROUTES.products)}>
              {t('vouchers.useNow')}
            </Button>
          )}
          <Button
            size="small"
            type="text"
            danger
            loading={pendingId === v.id}
            onClick={() => toggle(v.id)}
            aria-label={`${t('vouchers.remove')} ${v.code}`}
          >
            {t('vouchers.remove')}
          </Button>
        </div>
      )}
    />
  );
}

function VoucherGrid({
  vouchers,
  action,
  blockedReason,
}: {
  vouchers: Voucher[];
  action: (v: Voucher) => ReactNode;
  blockedReason?: (v: Voucher) => string | null;
}) {
  return (
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {vouchers.map((v) => (
        <li key={v.id}>
          <VoucherCard voucher={v} action={action(v)} blockedReason={blockedReason?.(v)} />
        </li>
      ))}
    </ul>
  );
}
