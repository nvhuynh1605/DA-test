import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  Checkbox,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Segmented,
  Skeleton,
  Table,
} from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { ReturnRequestView } from '../../components/returns/ReturnRequestView';
import { ReturnStatusTag } from '../../components/returns/ReturnStatusTag';
import { LoadError } from '../../components/ui/LoadError';
import { getErrorMessage } from '../../lib/errors';
import { formatDateTime, formatPrice } from '../../lib/format';
import { ROUTES } from '../../routes';
import { adminService } from '../../services/admin';
import type { ReturnRequest, ReturnStatus, UpdateReturnStatusPayload } from '../../types';

const PAGE_SIZE = 20;
const STATUSES: ReturnStatus[] = ['REQUESTED', 'APPROVED', 'RECEIVED', 'COMPLETED', 'REJECTED', 'CANCELLED'];

/** Bước tiếp theo quản trị viên được chọn ở mỗi trạng thái (từ chối luôn ở cuối) */
const NEXT: Partial<Record<ReturnStatus, ReturnStatus[]>> = {
  REQUESTED: ['APPROVED', 'REJECTED'],
  APPROVED: ['RECEIVED', 'REJECTED'],
  RECEIVED: ['COMPLETED', 'REJECTED'],
};

/** Danh sách yêu cầu đổi trả. Bộ lọc nằm trên URL (?status=&q=&page=&code=) */
export function AdminReturnsPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const statusParam = params.get('status') as ReturnStatus | null;
  const status = statusParam && STATUSES.includes(statusParam) ? statusParam : undefined;
  const keyword = params.get('q') ?? undefined;
  const page = Math.max(1, Number(params.get('page')) || 1);
  const openCode = params.get('code');

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  };

  const search = { status, keyword, page, size: PAGE_SIZE };
  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'returns', search],
    queryFn: () => adminService.returns(search),
    placeholderData: keepPreviousData,
  });

  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.returns')}</h1>

      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          value={status ?? 'ALL'}
          onChange={(value) => update({ status: value === 'ALL' ? null : String(value), page: null })}
          options={[
            { value: 'ALL', label: t('admin.all') },
            ...STATUSES.map((s) => ({ value: s, label: t(`returns.status.${s}`) })),
          ]}
          className="max-w-full overflow-x-auto"
        />
        <Input.Search
          allowClear
          defaultValue={keyword}
          placeholder={t('admin.returns.searchPlaceholder')}
          onSearch={(value) => update({ q: value.trim() || null, page: null })}
          className="max-w-xs"
        />
      </div>

      <Table<ReturnRequest>
        rowKey="code"
        loading={isFetching}
        dataSource={data?.items}
        scroll={{ x: 900 }}
        onRow={(r) => ({ onClick: () => update({ code: r.code }), className: 'cursor-pointer' })}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: data?.totalItems,
          showSizeChanger: false,
          onChange: (next) => update({ page: next > 1 ? String(next) : null }),
        }}
        columns={[
          {
            title: t('returns.code'),
            dataIndex: 'code',
            render: (code: string, r) => (
              <>
                <p className="font-medium text-brand-600">{code}</p>
                <p className="text-xs text-slate-500">
                  {t('returns.order')} #{r.orderCode}
                </p>
              </>
            ),
          },
          {
            title: t('returns.customer'),
            key: 'customer',
            render: (_, r) => (
              <>
                <p>{r.customer.fullName}</p>
                <p className="text-xs text-slate-500">{r.customer.email}</p>
              </>
            ),
          },
          {
            title: t('returns.type.label'),
            key: 'type',
            width: 200,
            render: (_, r) => (
              <>
                <p>{t(`returns.type.${r.type}`)}</p>
                <p className="text-xs text-slate-500">{t(`returns.reason.${r.reason}`)}</p>
              </>
            ),
          },
          {
            title: t('returns.createdAt'),
            dataIndex: 'createdAt',
            width: 160,
            render: (v: string) => formatDateTime(v, i18n.language),
          },
          {
            title: t('returns.amount'),
            key: 'amount',
            align: 'right',
            width: 130,
            render: (_, r) => (r.type === 'REFUND' ? <b>{formatPrice(r.refundAmount ?? r.maxRefund)}</b> : '—'),
          },
          {
            title: t('admin.products.status'),
            dataIndex: 'status',
            width: 170,
            render: (s: ReturnStatus) => <ReturnStatusTag status={s} />,
          },
        ]}
      />

      <Drawer
        open={Boolean(openCode)}
        onClose={() => update({ code: null })}
        size={640}
        title={openCode ? `${t('returns.code')} #${openCode}` : undefined}
        destroyOnHidden
      >
        {openCode && <ReturnDetail code={openCode} />}
      </Drawer>
    </div>
  );
}

function ReturnDetail({ code }: { code: string }) {
  const { t } = useTranslation();
  const [target, setTarget] = useState<ReturnStatus | null>(null);
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'returns', 'detail', code],
    queryFn: () => adminService.returnDetail(code),
  });

  if (isPending) return <Skeleton active paragraph={{ rows: 10 }} />;
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  const next = NEXT[data.status] ?? [];
  return (
    <>
      {data.status === 'APPROVED' && (
        <Alert type="info" showIcon className="mb-4" title={t('admin.returns.waitingGoods')} />
      )}
      <ReturnRequestView
        request={data}
        adminView
        actions={
          <>
            <Link to={`${ROUTES.adminOrders}?code=${encodeURIComponent(data.orderCode)}`}>
              <Button>{t('admin.returns.viewOrder')}</Button>
            </Link>
            {next.map((status) => (
              <Button
                key={status}
                type={status === 'REJECTED' ? 'default' : 'primary'}
                danger={status === 'REJECTED'}
                onClick={() => setTarget(status)}
              >
                {t(`admin.returns.action.${status}`)}
              </Button>
            ))}
          </>
        }
      />
      {target && <StatusModal request={data} status={target} onClose={() => setTarget(null)} />}
    </>
  );
}

type StatusForm = { note?: string; refundAmount?: number | null; restock?: boolean };

/** Xác nhận chuyển trạng thái: ghi chú (bắt buộc khi từ chối); hoàn tất => số tiền hoàn + nhập lại kho */
function StatusModal({
  request,
  status,
  onClose,
}: {
  request: ReturnRequest;
  status: ReturnStatus;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<StatusForm>();
  const completing = status === 'COMPLETED';
  const refund = request.type === 'REFUND';

  const save = useMutation({
    mutationFn: (payload: UpdateReturnStatusPayload) => adminService.updateReturnStatus(request.code, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['admin', 'returns', 'detail', request.code], updated);
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      void message.success(t('admin.returns.updated'));
      onClose();
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  return (
    <Modal
      open
      title={t(`admin.returns.action.${status}`)}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={t('common.actions.confirm')}
      okButtonProps={{ danger: status === 'REJECTED' }}
      cancelText={t('common.actions.cancel')}
      confirmLoading={save.isPending}
      destroyOnHidden
    >
      <Form<StatusForm>
        form={form}
        layout="vertical"
        className="mt-4"
        // Hàng lỗi thường không bán lại được => mặc định không nhập kho
        initialValues={{ refundAmount: request.maxRefund, restock: request.reason !== 'DEFECTIVE' }}
        onFinish={(values) =>
          save.mutate({
            status,
            note: values.note?.trim() || undefined,
            refundAmount: completing && refund ? values.refundAmount : undefined,
            restock: completing ? Boolean(values.restock) : undefined,
          })
        }
      >
        {completing && (
          <>
            {refund ? (
              <>
                <Alert
                  type="info"
                  showIcon
                  className="mb-4"
                  title={t('admin.returns.refundTo', {
                    bank: request.bankAccount
                      ? `${request.bankAccount.bankName} · ${request.bankAccount.accountNumber} · ${request.bankAccount.accountHolder}`
                      : '—',
                  })}
                  description={t('admin.returns.refundHint')}
                />
                <Form.Item
                  name="refundAmount"
                  label={t('admin.returns.refundAmount', { max: formatPrice(request.maxRefund) })}
                  rules={[{ required: true }]}
                >
                  <InputNumber<number>
                    min={0}
                    max={request.maxRefund}
                    step={1000}
                    className="w-full"
                    formatter={(v) => `${v ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
                    parser={(v) => Number((v ?? '').replace(/\./g, ''))}
                    suffix="₫"
                  />
                </Form.Item>
              </>
            ) : (
              <Alert type="info" showIcon className="mb-4" title={t('admin.returns.exchangeHint')} />
            )}
            <Form.Item name="restock" valuePropName="checked">
              <Checkbox>{t('admin.returns.restock')}</Checkbox>
            </Form.Item>
          </>
        )}
        <Form.Item
          name="note"
          label={status === 'REJECTED' ? t('admin.returns.rejectReason') : t('admin.returns.note')}
          rules={[
            { required: status === 'REJECTED', whitespace: true, message: t('admin.returns.rejectReasonRequired') },
            { max: 500 },
          ]}
        >
          <Input.TextArea rows={3} maxLength={500} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
