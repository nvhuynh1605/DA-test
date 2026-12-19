import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CheckCircleFilled, DeleteOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { useIsFetching, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Empty, Form, Input, Pagination, Popconfirm, Skeleton, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../../contexts/auth-context';
import { getErrorMessage } from '../../lib/errors';
import { formatDate } from '../../lib/format';
import { queryKeys } from '../../lib/query';
import { scrollIntoViewWhenSettled } from '../../lib/scroll';
import { ROUTES } from '../../routes';
import { questionService } from '../../services/questions';
import type { ProductQuestion } from '../../types';
import { LoadError } from '../ui/LoadError';

const PAGE_SIZE = 5;
const MIN_LENGTH = 10;
const MAX_LENGTH = 500;

/**
 * Mục "Hỏi đáp" ở trang chi tiết (#qa): câu hỏi đã được cửa hàng trả lời, form đặt câu hỏi,
 * câu hỏi đang chờ trả lời của chính mình.
 */
export function ProductQa({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const { hash } = useLocation();
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.questions(slug, page),
    queryFn: () => questionService.list(slug, page, PAGE_SIZE),
    placeholderData: (previous) => previous,
  });

  // Mở từ thông báo (/products/x#qa): mục này chỉ có sau khi tải xong sản phẩm, còn mục đánh giá phía trên và
  // phần bên dưới đổi chiều cao khi tải xong => đợi các truy vấn của trang xong, cuộn tới và giữ vị trí tới khi ổn định
  const fetching = useIsFetching();
  const scrolled = useRef(false);
  const stopScroll = useRef<() => void>(undefined);
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (hash === '#qa' && data && fetching === 0 && !scrolled.current && sectionRef.current) {
      scrolled.current = true;
      stopScroll.current = scrollIntoViewWhenSettled(sectionRef.current);
    }
  }, [hash, data, fetching]);
  useEffect(() => () => stopScroll.current?.(), []);

  return (
    <section ref={sectionRef} id="qa" className="mt-14 scroll-mt-24" aria-labelledby="qa-title">
      <h2 id="qa-title" className="mb-6 flex items-baseline gap-2 text-xl font-bold text-slate-900">
        {t('product.qa.title')}
        {data && data.totalItems > 0 && (
          <span className="text-base font-normal text-slate-500">({data.totalItems})</span>
        )}
      </h2>

      <div className="grid gap-10 lg:grid-cols-[320px_1fr] [&>*]:min-w-0">
        <AskQuestion slug={slug} />

        <div>
          {isError ? (
            <LoadError error={error} onRetry={() => void refetch()} />
          ) : isPending ? (
            <Skeleton active paragraph={{ rows: 4 }} />
          ) : data.items.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('product.qa.empty')} />
          ) : (
            <>
              <ul className="divide-y divide-slate-100">
                {data.items.map((q) => (
                  <QuestionItem key={q.id} question={q} />
                ))}
              </ul>
              {data.totalPages > 1 && (
                <Pagination
                  className="mt-6"
                  align="center"
                  current={page}
                  pageSize={PAGE_SIZE}
                  total={data.totalItems}
                  showSizeChanger={false}
                  onChange={setPage}
                />
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function QuestionItem({ question: q, action }: { question: ProductQuestion; action?: ReactNode }) {
  const { t, i18n } = useTranslation();
  return (
    <li className="py-4 first:pt-0">
      <div className="flex gap-3">
        <span
          className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-600"
          aria-hidden
        >
          {t('product.qa.q')}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium break-words whitespace-pre-line text-slate-800">{q.question}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span>{q.askerName}</span>
            {q.verifiedBuyer && (
              <span className="inline-flex items-center gap-1 text-emerald-600">
                <CheckCircleFilled aria-hidden /> {t('product.qa.verifiedBuyer')}
              </span>
            )}
            <span>· {formatDate(q.createdAt, i18n.language)}</span>
            {action}
          </p>
        </div>
      </div>
      {q.answer && (
        <div className="mt-3 ml-9 rounded-xl bg-slate-50 p-3">
          <p className="mb-1 text-xs text-slate-500">
            <span className="font-semibold text-brand-600">{t('product.qa.shopAnswer')}</span>
            {q.answeredAt && ` · ${formatDate(q.answeredAt, i18n.language)}`}
          </p>
          <p className="text-sm break-words whitespace-pre-line text-slate-700">{q.answer}</p>
        </div>
      )}
    </li>
  );
}

function AskQuestion({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-slate-50 p-5">
        <p className="mb-1 flex items-center gap-2 font-semibold text-slate-900">
          <QuestionCircleOutlined className="text-brand-600" aria-hidden />
          {t('product.qa.askTitle')}
        </p>
        <p className="mb-4 text-sm text-slate-500">{t('product.qa.hint')}</p>
        {user ? (
          <AskForm slug={slug} />
        ) : (
          <Link to={ROUTES.login} state={{ from: `${location.pathname}#qa` }}>
            <Button type="primary" block>
              {t('product.qa.loginToAsk')}
            </Button>
          </Link>
        )}
      </div>
      {user && <MyPendingQuestions slug={slug} userId={user.id} />}
    </div>
  );
}

function AskForm({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<{ question: string }>();
  const ask = useMutation({
    mutationFn: (question: string) => questionService.ask(slug, question),
    onSuccess: () => {
      form.resetFields();
      void queryClient.invalidateQueries({ queryKey: ['products', 'questions', slug, 'mine'] });
      void message.success(t('product.qa.sent'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  return (
    <Form form={form} layout="vertical" onFinish={(values) => ask.mutate(values.question.trim())} requiredMark={false}>
      <Form.Item
        name="question"
        className="mb-8"
        rules={[
          { required: true, whitespace: true, message: t('product.qa.required') },
          {
            validator: (_, value?: string) =>
              !value?.trim() || value.trim().length >= MIN_LENGTH
                ? Promise.resolve()
                : Promise.reject(new Error(t('product.qa.length', { min: MIN_LENGTH, max: MAX_LENGTH }))),
          },
        ]}
      >
        <Input.TextArea
          rows={3}
          maxLength={MAX_LENGTH}
          showCount
          placeholder={t('product.qa.placeholder')}
          aria-label={t('product.qa.askTitle')}
        />
      </Form.Item>
      <Button type="primary" htmlType="submit" block loading={ask.isPending}>
        {t('product.qa.submit')}
      </Button>
    </Form>
  );
}

/** Câu hỏi của tôi đang chờ trả lời (câu đã trả lời nằm trong danh sách chung) */
function MyPendingQuestions({ slug, userId }: { slug: string; userId: string }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: queryKeys.myQuestions(slug, userId),
    queryFn: () => questionService.mine(slug),
  });
  const remove = useMutation({
    mutationFn: (id: string) => questionService.remove(slug, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['products', 'questions', slug] });
      void message.success(t('product.qa.deleted'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });
  const pending = data?.filter((q) => !q.answer) ?? [];
  if (pending.length === 0) return null;

  return (
    <div>
      <h3 className="mb-3 font-semibold text-slate-900">{t('product.qa.yourPending')}</h3>
      <ul className="divide-y divide-slate-100">
        {pending.map((q) => (
          <QuestionItem
            key={q.id}
            question={q}
            action={
              <>
                <Tag color="gold" className="m-0">
                  {t('product.qa.pending')}
                </Tag>
                <Popconfirm
                  title={t('product.qa.deleteConfirm')}
                  onConfirm={() => remove.mutateAsync(q.id).catch(() => undefined)}
                  okButtonProps={{ danger: true }}
                  okText={t('common.actions.delete')}
                  cancelText={t('common.actions.cancel')}
                >
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label={`${t('product.qa.delete')}: ${q.question}`}
                  />
                </Popconfirm>
              </>
            }
          />
        ))}
      </ul>
    </div>
  );
}
