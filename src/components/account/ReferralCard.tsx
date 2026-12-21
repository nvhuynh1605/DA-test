import { useState } from 'react';
import { CopyOutlined, GiftOutlined, ShareAltOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Input, Skeleton, Space, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth-context';
import { formatDate } from '../../lib/format';
import { referralLink } from '../../lib/referral';
import { accountService } from '../../services/account';
import type { ReferralStatus } from '../../types';

const STATUS_COLOR: Record<ReferralStatus, string> = { PENDING: 'default', REWARDED: 'green', LIMITED: 'orange' };
const PREVIEW = 5;

/** Mã + link giới thiệu bạn bè, số bạn đã mời / đã mua, điểm đã nhận */
export function ReferralCard() {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const { user } = useAuth();
  const [showAll, setShowAll] = useState(false);
  const { data, isPending } = useQuery({
    queryKey: ['account', 'referral', user?.id ?? ''],
    queryFn: accountService.referral,
    enabled: Boolean(user),
  });

  if (!isPending && (!data?.enabled || !data.code)) return null;

  const link = data?.code ? referralLink(data.code) : '';
  const copy = (text: string, done: string) =>
    void navigator.clipboard
      .writeText(text)
      .then(() => message.success(done))
      .catch(() => undefined);
  const share = async () => {
    if (!data) return;
    const text = t('referral.shareText', { points: data.refereePoints });
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: t('referral.title'), text, url: link });
        return;
      } catch {
        // Người dùng đóng bảng chia sẻ => thôi
        return;
      }
    }
    copy(`${text} ${link}`, t('referral.linkCopied'));
  };

  const friends = data?.friends ?? [];
  const visible = showAll ? friends : friends.slice(0, PREVIEW);

  return (
    <section
      className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 md:col-span-2"
      aria-labelledby="referral-title"
    >
      <h2 id="referral-title" className="mb-2 flex items-center gap-2 text-lg font-semibold text-slate-900">
        <GiftOutlined className="text-pink-500" aria-hidden />
        {t('referral.title')}
      </h2>
      {isPending || !data ? (
        <Skeleton active paragraph={{ rows: 3 }} title={false} />
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500">
            {t('referral.description', { referee: data.refereePoints, referrer: data.referrerPoints })}
          </p>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span className="text-sm text-slate-500">{t('referral.yourCode')}</span>
            <span
              className="rounded-lg bg-pink-50 px-3 py-1 font-mono text-lg font-semibold tracking-widest text-pink-700"
              data-testid="referral-code"
            >
              {data.code}
            </span>
            <Button
              size="small"
              icon={<CopyOutlined />}
              onClick={() => copy(data.code!, t('referral.codeCopied'))}
              aria-label={t('referral.copyCode')}
            />
          </div>
          <Space.Compact className="mb-2 w-full">
            <Input readOnly value={link} aria-label={t('referral.link')} />
            <Button icon={<CopyOutlined />} onClick={() => copy(link, t('referral.linkCopied'))}>
              {t('referral.copyLink')}
            </Button>
            <Button type="primary" icon={<ShareAltOutlined />} onClick={() => void share()}>
              {t('referral.share')}
            </Button>
          </Space.Compact>
          <p className="mb-4 text-xs text-slate-400">{t('referral.cap', { count: data.monthlyCap })}</p>

          <dl className="mb-4 grid grid-cols-3 gap-3 text-center">
            {(
              [
                ['invited', data.invited],
                ['completed', data.completed],
                ['points', data.pointsEarned],
              ] as const
            ).map(([key, value]) => (
              <div key={key} className="rounded-xl bg-slate-50 p-3" data-testid={`referral-${key}`}>
                <dt className="text-xs text-slate-500">{t(`referral.stats.${key}`)}</dt>
                <dd className="m-0 text-xl font-semibold text-slate-900">{value.toLocaleString(i18n.language)}</dd>
              </div>
            ))}
          </dl>

          {friends.length > 0 && (
            <>
              <h3 className="mb-2 text-sm font-semibold text-slate-700">{t('referral.friends')}</h3>
              <ul className="divide-y divide-slate-100">
                {visible.map((f, index) => (
                  <li key={`${f.name}-${f.joinedAt}-${index}`} className="flex items-center justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-800">{f.name}</div>
                      <div className="text-xs text-slate-500">
                        {t('referral.joined', { date: formatDate(f.joinedAt, i18n.language) })}
                      </div>
                    </div>
                    <Tag color={STATUS_COLOR[f.status]} className="m-0 shrink-0">
                      {f.status === 'REWARDED'
                        ? t('referral.status.REWARDED', { points: f.pointsEarned })
                        : t(`referral.status.${f.status}`)}
                    </Tag>
                  </li>
                ))}
              </ul>
              {friends.length > PREVIEW && (
                <Button type="link" className="px-0" onClick={() => setShowAll((v) => !v)}>
                  {showAll ? t('referral.showLess') : t('referral.showAll', { count: friends.length })}
                </Button>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
