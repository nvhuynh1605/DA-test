import type { ReactNode } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { DatePicker, Input, Select, Table, Tag } from 'antd';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { LoadError } from '../../components/ui/LoadError';
import { formatDateTime, formatPrice } from '../../lib/format';
import { ROUTES } from '../../routes';
import { staffService, type AuditLogFilter } from '../../services/staff';
import type { AuditLog } from '../../types';

const PAGE_SIZE = 20;
const DATE = 'YYYY-MM-DD';

/** Các thao tác được ghi (khớp @Audited ở backend), theo nhóm */
const ACTIONS: Record<string, string[]> = {
  order: ['status', 'export'],
  return: ['status'],
  product: ['create', 'update', 'delete', 'import', 'export'],
  category: ['create', 'update', 'delete'],
  inventory: ['receipt', 'adjust'],
  coupon: ['create', 'update', 'delete'],
  flashSale: ['create', 'update', 'end', 'delete'],
  question: ['answer', 'delete'],
  review: ['delete'],
  banner: ['create', 'update', 'reorder', 'delete'],
  bundle: ['create', 'update', 'delete'],
  cartReminder: ['settings', 'run'],
  upload: ['image'],
  report: ['export'],
  user: ['role', 'reset2fa'],
  staffRole: ['create', 'update', 'delete'],
};

const MONEY_KEYS = new Set(['price', 'totalCost', 'refundAmount', 'costPrice']);

/** Nhật ký thao tác quản trị (chỉ ADMIN): ai đã làm gì, lúc nào — bộ lọc lưu trên URL */
export function AdminAuditLogsPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const fromParam = dayjs(params.get('from') ?? '', DATE, true);
  const toParam = dayjs(params.get('to') ?? '', DATE, true);
  const filter: AuditLogFilter = {
    actorId: params.get('actorId') ?? undefined,
    action: params.get('action') ?? undefined,
    from: fromParam.isValid() ? fromParam.format(DATE) : undefined,
    to: toParam.isValid() ? toParam.format(DATE) : undefined,
    q: params.get('q') ?? undefined,
    page: Math.max(1, Number(params.get('page')) || 1),
    size: PAGE_SIZE,
  };

  const update = (changes: Record<string, string | null | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!('page' in changes)) next.delete('page'); // đổi bộ lọc => về trang 1
    setParams(next);
  };

  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'audit-logs', filter],
    queryFn: () => staffService.auditLogs(filter),
    placeholderData: keepPreviousData,
  });
  const { data: actors = [] } = useQuery({
    queryKey: ['admin', 'audit-logs', 'actors'],
    queryFn: staffService.auditActors,
  });

  const actionLabel = (action: string) => t(`admin.audit.actions.${action}`, { defaultValue: action });

  const renderValue = (log: AuditLog, key: string, value: unknown): ReactNode => {
    if (value == null || value === '') return '—';
    if (key === 'status') {
      const scope = log.action.startsWith('return.') ? 'returns.status' : 'orders.status';
      return t(`${scope}.${String(value)}`, { defaultValue: String(value) });
    }
    if (key === 'placement') return t(`admin.banners.placement.${String(value)}`, { defaultValue: String(value) });
    if (key === 'role') return t(`admin.users.role.${String(value)}`, { defaultValue: String(value) });
    if (key === 'permissions' && Array.isArray(value)) {
      return value
        .map((p) => t(`admin.staffRoles.permissions.${String(p)}.label`, { defaultValue: String(p) }))
        .join(', ');
    }
    if (MONEY_KEYS.has(key) && typeof value === 'number') return formatPrice(value);
    if (typeof value === 'boolean') return value ? t('admin.audit.yes') : t('admin.audit.no');
    return String(value);
  };

  const targetLink = (log: AuditLog) => {
    if (!log.targetId) return null;
    const code = encodeURIComponent(log.targetId);
    if (log.action === 'order.status') return `${ROUTES.adminOrders}?code=${code}`;
    if (log.action === 'return.status') return `${ROUTES.adminReturns}?code=${code}`;
    if (log.action === 'inventory.receipt') return `${ROUTES.adminInventory}?tab=receipts&code=${code}`;
    return null;
  };

  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.auditLogs')}</h1>
        <p className="mt-1 text-slate-500">{t('admin.audit.intro')}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Select
          allowClear
          showSearch={{ optionFilterProp: 'label' }}
          value={filter.actorId}
          onChange={(actorId?: string) => update({ actorId })}
          placeholder={t('admin.audit.allActors')}
          aria-label={t('admin.audit.actor')}
          className="w-full sm:w-64"
          options={actors.map((a) => ({ value: a.id, label: `${a.name} (${a.email})` }))}
        />
        <Select
          allowClear
          value={filter.action}
          onChange={(action?: string) => update({ action })}
          placeholder={t('admin.audit.allActions')}
          aria-label={t('admin.audit.action')}
          className="w-full sm:w-64"
          popupMatchSelectWidth={false}
          options={Object.entries(ACTIONS).map(([group, actions]) => ({
            label: t(`admin.audit.groups.${group}`),
            title: group,
            options: [
              { value: group, label: t('admin.audit.wholeGroup', { group: t(`admin.audit.groups.${group}`) }) },
              ...actions.map((a) => ({ value: `${group}.${a}`, label: actionLabel(`${group}.${a}`) })),
            ],
          }))}
        />
        <DatePicker.RangePicker
          value={[fromParam.isValid() ? fromParam : null, toParam.isValid() ? toParam : null]}
          allowEmpty={[true, true]}
          onChange={(range) => update({ from: range?.[0]?.format(DATE) ?? null, to: range?.[1]?.format(DATE) ?? null })}
          disabledDate={(d) => d.isAfter(dayjs(), 'day')}
          aria-label={t('admin.audit.dateRange')}
          className="w-full sm:w-auto"
        />
        <Input.Search
          allowClear
          defaultValue={filter.q}
          placeholder={t('admin.audit.searchPlaceholder')}
          onSearch={(q) => update({ q: q.trim() || null })}
          className="w-full sm:max-w-xs"
        />
      </div>

      <Table<AuditLog>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.items}
        scroll={{ x: 1100 }}
        locale={{ emptyText: t('admin.audit.empty') }}
        pagination={{
          current: filter.page,
          pageSize: PAGE_SIZE,
          total: data?.totalItems,
          showSizeChanger: false,
          onChange: (page) => update({ page: String(page) }),
        }}
        columns={[
          {
            title: t('admin.audit.time'),
            dataIndex: 'createdAt',
            width: 150,
            render: (v: string) => <span className="whitespace-nowrap">{formatDateTime(v, i18n.language)}</span>,
          },
          {
            title: t('admin.audit.actor'),
            key: 'actor',
            width: 230,
            render: (_, log) => (
              <>
                <p className="font-medium">
                  {log.actorName}{' '}
                  {log.actorRole === 'ADMIN' ? (
                    <Tag color="purple">{t('admin.users.role.ADMIN')}</Tag>
                  ) : (
                    <Tag color="blue">{log.actorStaffRole ?? t('admin.users.role.STAFF')}</Tag>
                  )}
                </p>
                <p className="text-xs text-slate-500">{log.actorEmail}</p>
              </>
            ),
          },
          {
            title: t('admin.audit.action'),
            dataIndex: 'action',
            width: 190,
            render: (action: string) => <span className="font-medium">{actionLabel(action)}</span>,
          },
          {
            title: t('admin.audit.target'),
            key: 'target',
            render: (_, log) => {
              const link = targetLink(log);
              const label = log.targetLabel ?? log.targetId ?? '—';
              return (
                <>
                  <p className="break-words">{link ? <Link to={link}>{label}</Link> : label}</p>
                  {log.targetId && log.targetLabel && (
                    <p className="text-xs text-slate-500">
                      <code>{/^\d+$/.test(log.targetId) ? `#${log.targetId}` : log.targetId}</code>
                    </p>
                  )}
                </>
              );
            },
          },
          {
            title: t('admin.audit.details'),
            key: 'metadata',
            width: 260,
            render: (_, log) =>
              log.metadata && Object.keys(log.metadata).length > 0 ? (
                <dl className="space-y-0.5 text-xs">
                  {Object.entries(log.metadata).map(([key, value]) => (
                    <div key={key} className="flex gap-1">
                      <dt className="shrink-0 text-slate-500">
                        {t(`admin.audit.meta.${key}`, { defaultValue: key })}:
                      </dt>
                      <dd className="break-words">{renderValue(log, key, value)}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <span className="text-slate-400">—</span>
              ),
          },
          {
            title: t('admin.audit.ip'),
            dataIndex: 'ipAddress',
            width: 120,
            render: (v?: string | null) => <code className="text-xs text-slate-500">{v ?? '—'}</code>,
          },
        ]}
      />
    </div>
  );
}
