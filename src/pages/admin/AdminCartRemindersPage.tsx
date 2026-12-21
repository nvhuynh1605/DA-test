import { useEffect, useState } from 'react';
import { SendOutlined } from '@ant-design/icons';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Empty, Form, InputNumber, Segmented, Select, Spin, Switch, Table, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { LoadError } from '../../components/ui/LoadError';
import { applyAntdFieldErrors } from '../../lib/antd-form';
import { getErrorMessage } from '../../lib/errors';
import { formatDateTime, formatPrice } from '../../lib/format';
import { adminService } from '../../services/admin';
import type { CartReminderRow, CartReminderSettingsPayload } from '../../types';

const SETTINGS_KEY = ['admin', 'cart-reminders', 'settings'];
const PAGE_SIZE = 20;
const PERIODS = [7, 30, 90] as const;

type FormValues = { enabled: boolean; delayHours: number; couponId?: string | null };

export function AdminCartRemindersPage() {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<FormValues>();
  const [days, setDays] = useState<number>(30);
  const [page, setPage] = useState(1);

  const settings = useQuery({ queryKey: SETTINGS_KEY, queryFn: adminService.cartReminderSettings });
  // Voucher chọn được: cho lưu vào ví và còn dùng được (đang / sắp diễn ra)
  const coupons = useQuery({
    queryKey: ['admin', 'coupons', 'collectible'],
    queryFn: () => adminService.coupons({ size: 100 }),
    select: (data) => data.items.filter((c) => c.collectible && (c.status === 'ACTIVE' || c.status === 'SCHEDULED')),
  });
  const stats = useQuery({
    queryKey: ['admin', 'cart-reminders', 'stats', days],
    queryFn: () => adminService.cartReminderStats(days),
    placeholderData: keepPreviousData,
  });
  const list = useQuery({
    queryKey: ['admin', 'cart-reminders', 'list', page],
    queryFn: () => adminService.cartReminders({ page, size: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (!settings.data) return;
    form.setFieldsValue({
      enabled: settings.data.enabled,
      delayHours: settings.data.delayHours,
      couponId: settings.data.coupon?.id ?? null,
    });
  }, [settings.data, form]);

  const save = useMutation({
    mutationFn: (payload: CartReminderSettingsPayload) => adminService.updateCartReminderSettings(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(SETTINGS_KEY, data);
      void message.success(t('admin.cartReminders.saved'));
    },
    onError: (error) => {
      if (!applyAntdFieldErrors(form, error, ['delayHours', 'couponId'])) void message.error(getErrorMessage(error, t));
    },
  });

  const run = useMutation({
    mutationFn: adminService.runCartReminders,
    onSuccess: (result) => {
      void message.success(t('admin.cartReminders.ran', { count: result.sent }));
      void queryClient.invalidateQueries({ queryKey: ['admin', 'cart-reminders'] });
    },
    onError: (error) => void message.error(getErrorMessage(error, t)),
  });

  if (settings.isError) return <LoadError error={settings.error} onRetry={() => void settings.refetch()} />;

  // Voucher đang chọn nhưng đã hết hạn / không còn cho lưu => vẫn hiện để quản trị biết mà đổi
  const current = settings.data?.coupon;
  const couponOptions = (coupons.data ?? []).map((c) => ({
    value: c.id,
    label: c.description ? `${c.code} — ${c.description}` : c.code,
  }));
  if (current && !couponOptions.some((o) => o.value === current.id)) {
    couponOptions.unshift({
      value: current.id,
      label: `${current.code} (${t(`admin.coupons.status.${current.status}`)})`,
    });
  }

  const s = stats.data;
  const tiles = [
    { key: 'sent', label: t('admin.cartReminders.stats.sent'), value: s ? s.sent.toLocaleString(i18n.language) : '–' },
    {
      key: 'recovered',
      label: t('admin.cartReminders.stats.recovered'),
      value: s ? s.recovered.toLocaleString(i18n.language) : '–',
    },
    {
      key: 'rate',
      label: t('admin.cartReminders.stats.rate'),
      value: s ? `${(s.recoveryRate * 100).toLocaleString(i18n.language, { maximumFractionDigits: 1 })}%` : '–',
    },
    { key: 'revenue', label: t('admin.cartReminders.stats.revenue'), value: s ? formatPrice(s.recoveredRevenue) : '–' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.cartReminders')}</h1>
          <p className="m-0 text-sm text-slate-500">{t('admin.cartReminders.description')}</p>
        </div>
        <Button icon={<SendOutlined />} loading={run.isPending} onClick={() => run.mutate()}>
          {t('admin.cartReminders.run')}
        </Button>
      </div>
      <Alert type="info" showIcon title={t('admin.cartReminders.intro')} />

      <section aria-labelledby="cart-reminder-settings" className="rounded-2xl bg-white p-5">
        <h2 id="cart-reminder-settings" className="mb-4 text-lg font-semibold text-slate-900">
          {t('admin.cartReminders.settings')}
        </h2>
        <Spin spinning={settings.isPending}>
          <Form<FormValues>
            form={form}
            layout="vertical"
            className="max-w-xl"
            onFinish={(values) =>
              save.mutate({ enabled: values.enabled, delayHours: values.delayHours, couponId: values.couponId ?? null })
            }
          >
            <Form.Item name="enabled" label={t('admin.cartReminders.enabled')} valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item
              name="delayHours"
              label={t('admin.cartReminders.delayHours')}
              extra={t('admin.cartReminders.delayHint')}
              rules={[{ required: true, message: t('admin.cartReminders.delayRequired') }]}
            >
              <InputNumber min={1} max={72} precision={0} suffix={t('admin.cartReminders.hours')} className="w-40" />
            </Form.Item>
            <Form.Item
              name="couponId"
              label={t('admin.cartReminders.coupon')}
              extra={t('admin.cartReminders.couponHint')}
            >
              <Select
                allowClear
                showSearch={{ optionFilterProp: 'label' }}
                loading={coupons.isPending}
                placeholder={t('admin.cartReminders.noCoupon')}
                options={couponOptions}
              />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={save.isPending}>
              {t('common.actions.save')}
            </Button>
          </Form>
        </Spin>
      </section>

      <section aria-labelledby="cart-reminder-stats" className="rounded-2xl bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="cart-reminder-stats" className="m-0 text-lg font-semibold text-slate-900">
            {t('admin.cartReminders.stats.title')}
          </h2>
          <Segmented<number>
            value={days}
            onChange={setDays}
            options={PERIODS.map((d) => ({ value: d, label: t('admin.cartReminders.stats.days', { count: d }) }))}
          />
        </div>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {tiles.map((tile) => (
            <div key={tile.key} className="rounded-xl bg-slate-50 p-4" data-testid={`cart-reminder-${tile.key}`}>
              <dt className="text-sm text-slate-500">{tile.label}</dt>
              <dd className="m-0 mt-1 text-2xl font-semibold text-slate-900">{tile.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 mb-0 text-xs text-slate-500">{t('admin.cartReminders.stats.hint')}</p>
      </section>

      {list.isError ? (
        <LoadError error={list.error} onRetry={() => void list.refetch()} />
      ) : (
        <Table<CartReminderRow>
          rowKey="id"
          loading={list.isFetching}
          dataSource={list.data?.items ?? []}
          scroll={{ x: 900 }}
          pagination={{
            current: page,
            pageSize: PAGE_SIZE,
            total: list.data?.totalItems ?? 0,
            hideOnSinglePage: true,
            onChange: setPage,
          }}
          locale={{ emptyText: <Empty description={t('admin.cartReminders.empty')} /> }}
          columns={[
            {
              title: t('admin.cartReminders.table.customer'),
              key: 'customer',
              width: 260,
              render: (_, r) => (
                <div className="min-w-0">
                  <div className="truncate font-medium text-slate-900">{r.customerName}</div>
                  <div className="truncate text-xs text-slate-500">{r.email}</div>
                </div>
              ),
            },
            {
              title: t('admin.cartReminders.table.cart'),
              key: 'cart',
              width: 160,
              render: (_, r) => (
                <div>
                  <div className="font-medium">{formatPrice(r.cartValue)}</div>
                  <div className="text-xs text-slate-500">
                    {t('admin.cartReminders.table.items', { count: r.itemCount })}
                  </div>
                </div>
              ),
            },
            {
              title: t('admin.cartReminders.table.coupon'),
              dataIndex: 'couponCode',
              width: 130,
              render: (code: string | null) => (code ? <Tag>{code}</Tag> : '–'),
            },
            {
              title: t('admin.cartReminders.table.sentAt'),
              dataIndex: 'sentAt',
              width: 170,
              render: (value: string) => formatDateTime(value, i18n.language),
            },
            {
              title: t('admin.cartReminders.table.result'),
              key: 'result',
              width: 220,
              render: (_, r) =>
                r.orderCode ? (
                  <Tag color="green">
                    {t('admin.cartReminders.table.recovered', { code: r.orderCode })}
                    {r.orderTotal != null && ` · ${formatPrice(r.orderTotal)}`}
                  </Tag>
                ) : (
                  <Tag>{t('admin.cartReminders.table.pending')}</Tag>
                ),
            },
          ]}
        />
      )}
    </div>
  );
}
