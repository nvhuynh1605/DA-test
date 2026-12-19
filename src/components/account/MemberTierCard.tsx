import { CrownOutlined } from '@ant-design/icons';
import { Alert, Progress, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useMemberTier } from '../../hooks/useVouchers';
import { cn } from '../../lib/cn';
import { getErrorMessage } from '../../lib/errors';
import { formatPrice } from '../../lib/format';
import { ROUTES } from '../../routes';
import { TierBadge } from '../voucher/TierBadge';

/** Hạng thành viên trên trang tài khoản: hạng hiện tại, chi tiêu, tiến độ lên hạng, quyền lợi từng hạng */
export function MemberTierCard() {
  const { t } = useTranslation();
  const { data: tier, isError, error } = useMemberTier();

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-slate-900">
        <CrownOutlined className="text-amber-500" aria-hidden />
        {t('tier.title')}
      </h2>
      {isError ? (
        <Alert type="error" showIcon title={getErrorMessage(error, t)} />
      ) : !tier ? (
        <Skeleton active paragraph={{ rows: 3 }} title={false} />
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <TierBadge tier={tier.tier} className="text-base" />
            <span className="text-sm text-slate-600">
              {tier.bonusPercent > 0 ? t('tier.bonus', { percent: tier.bonusPercent }) : t('tier.noBonus')}
            </span>
          </div>
          <p className="text-sm text-slate-500">
            {t('tier.spent', { months: Math.round(tier.windowDays / 30.4) })}:{' '}
            <b className="text-slate-800">{formatPrice(tier.spent)}</b>
          </p>
          {tier.nextTier && tier.nextSpend ? (
            <>
              <Progress
                percent={Math.min(100, (tier.spent / tier.nextSpend) * 100)}
                showInfo={false}
                strokeColor="#f59e0b"
                aria-label={t('tier.toNext', {
                  amount: formatPrice(tier.remaining),
                  tier: t(`tier.name.${tier.nextTier}`),
                })}
              />
              <p className="text-sm text-slate-700">
                {t('tier.toNext', { amount: formatPrice(tier.remaining), tier: t(`tier.name.${tier.nextTier}`) })}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-amber-700">{t('tier.top')}</p>
          )}

          <ul className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
            {tier.tiers.map((info) => (
              <li
                key={info.tier}
                className={cn(
                  'rounded-lg border p-2',
                  info.tier === tier.tier ? 'border-amber-300 bg-amber-50' : 'border-slate-100',
                )}
                aria-current={info.tier === tier.tier ? 'true' : undefined}
              >
                <p className="font-semibold text-slate-800">{t(`tier.name.${info.tier}`)}</p>
                <p className="text-slate-500">{t('tier.from', { value: formatPrice(info.minSpend) })}</p>
                <p className="text-slate-600">
                  {info.bonusPercent > 0 ? t('tier.bonus', { percent: info.bonusPercent }) : t('tier.noBonus')}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">{t('tier.note')}</p>
          <Link
            to={`${ROUTES.vouchers}?tab=wallet`}
            className="mt-2 inline-block text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            {t('tier.viewWallet')} →
          </Link>
        </>
      )}
    </section>
  );
}
