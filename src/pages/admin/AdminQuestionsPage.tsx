import { useState } from 'react';
import { CheckCircleFilled, DeleteOutlined } from '@ant-design/icons';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Form, Input, Modal, Popconfirm, Segmented, Table, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { LoadError } from '../../components/ui/LoadError';
import { ProductImage } from '../../components/ui/ProductImage';
import { getErrorMessage } from '../../lib/errors';
import { formatDateTime } from '../../lib/format';
import { ROUTES } from '../../routes';
import { questionService } from '../../services/questions';
import type { AdminQuestion, QuestionStatus } from '../../types';

const PAGE_SIZE = 20;
const STATUSES: QuestionStatus[] = ['PENDING', 'ANSWERED'];
const MAX_ANSWER = 1000;

/**
 * Hỏi đáp sản phẩm. Mặc định mở "Chờ trả lời" (câu cũ trước). Bộ lọc nằm trên URL (?status=&q=&page=);
 * ?status=ALL để xem tất cả.
 */
export function AdminQuestionsPage() {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const statusParam = params.get('status');
  const status: QuestionStatus | undefined =
    statusParam === 'ALL' ? undefined : (STATUSES.find((s) => s === statusParam) ?? 'PENDING');
  const keyword = params.get('q') ?? undefined;
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [answering, setAnswering] = useState<AdminQuestion | null>(null);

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
    queryKey: ['admin', 'questions', search],
    queryFn: () => questionService.adminList(search),
    placeholderData: keepPreviousData,
  });
  const remove = useMutation({
    mutationFn: questionService.adminRemove,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'questions'] });
      void queryClient.invalidateQueries({ queryKey: ['products', 'questions'] });
      void message.success(t('admin.questions.deleted'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.questions')}</h1>

      <div className="flex flex-wrap items-center gap-3">
        <Segmented<string>
          value={status ?? 'ALL'}
          onChange={(value) => update({ status: value === 'PENDING' ? null : value, page: null })}
          options={[
            ...STATUSES.map((s) => ({ value: s, label: t(`admin.questions.status.${s}`) })),
            { value: 'ALL', label: t('admin.all') },
          ]}
        />
        <Input.Search
          allowClear
          defaultValue={keyword}
          placeholder={t('admin.questions.searchPlaceholder')}
          onSearch={(value) => update({ q: value.trim() || null, page: null })}
          className="max-w-xs"
        />
      </div>

      <Table<AdminQuestion>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.items}
        scroll={{ x: 960 }}
        locale={{
          emptyText: status === 'PENDING' && !keyword ? t('admin.questions.allAnswered') : undefined,
        }}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: data?.totalItems,
          showSizeChanger: false,
          onChange: (next) => update({ page: next > 1 ? String(next) : null }),
        }}
        columns={[
          {
            title: t('admin.questions.product'),
            key: 'product',
            width: 240,
            render: (_, q) => (
              <Link
                to={`${ROUTES.product(q.productSlug)}#qa`}
                target="_blank"
                className="flex items-center gap-3 text-inherit hover:text-brand-600"
              >
                <ProductImage
                  name={q.productName}
                  imageUrl={q.productImage}
                  placeholder={q.productPlaceholder}
                  className="h-10 w-10"
                  emojiClassName="text-xl"
                />
                <span className="line-clamp-2 font-medium">{q.productName}</span>
              </Link>
            ),
          },
          {
            title: t('admin.questions.question'),
            key: 'question',
            render: (_, q) => (
              <>
                <p className="break-words whitespace-pre-line text-slate-800">{q.question}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {q.askerName} · {q.askerEmail}
                  {q.verifiedBuyer && (
                    <span className="ml-2 text-emerald-600">
                      <CheckCircleFilled aria-hidden /> {t('product.qa.verifiedBuyer')}
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-400">{formatDateTime(q.createdAt, i18n.language)}</p>
              </>
            ),
          },
          {
            title: t('admin.questions.answer'),
            key: 'answer',
            render: (_, q) =>
              q.answer ? (
                <>
                  <p className="line-clamp-3 break-words whitespace-pre-line text-slate-700">{q.answer}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {[q.answeredByName, q.answeredAt && formatDateTime(q.answeredAt, i18n.language)]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </>
              ) : (
                <Tag color="gold">{t('admin.questions.status.PENDING')}</Tag>
              ),
          },
          {
            title: t('admin.actions'),
            key: 'actions',
            width: 170,
            render: (_, q) => (
              <div className="flex items-center gap-1">
                <Button
                  size="small"
                  type={q.answer ? 'default' : 'primary'}
                  onClick={() => setAnswering(q)}
                  aria-label={`${q.answer ? t('admin.questions.editAnswer') : t('admin.questions.reply')}: ${q.question}`}
                >
                  {q.answer ? t('admin.questions.editAnswer') : t('admin.questions.reply')}
                </Button>
                <Popconfirm
                  title={t('admin.questions.deleteConfirm')}
                  onConfirm={() => remove.mutateAsync(q.id).catch(() => undefined)}
                  okButtonProps={{ danger: true }}
                  okText={t('common.actions.delete')}
                  cancelText={t('common.actions.cancel')}
                >
                  <Button
                    size="small"
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label={`${t('common.actions.delete')}: ${q.question}`}
                  />
                </Popconfirm>
              </div>
            ),
          },
        ]}
      />

      <AnswerModal question={answering} onClose={() => setAnswering(null)} />
    </div>
  );
}

function AnswerModal({ question, onClose }: { question: AdminQuestion | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<{ answer: string }>();
  const save = useMutation({
    mutationFn: (answer: string) => questionService.answer(question!.id, answer),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'questions'] });
      void queryClient.invalidateQueries({ queryKey: ['products', 'questions'] });
      void message.success(t('admin.questions.saved'));
      onClose();
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  return (
    <Modal
      open={question != null}
      title={question?.answer ? t('admin.questions.editAnswer') : t('admin.questions.reply')}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={t('common.actions.save')}
      cancelText={t('common.actions.cancel')}
      confirmLoading={save.isPending}
      destroyOnHidden
    >
      {question && (
        <>
          <div className="mb-4 rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">
              {question.productName} · {question.askerName}
            </p>
            <p className="mt-1 break-words whitespace-pre-line text-slate-800">{question.question}</p>
          </div>
          {!question.answer && <Alert type="info" showIcon className="mb-4" title={t('admin.questions.notifyHint')} />}
          <Form
            form={form}
            layout="vertical"
            initialValues={{ answer: question.answer ?? '' }}
            onFinish={(values) => save.mutate(values.answer.trim())}
          >
            <Form.Item
              name="answer"
              label={t('admin.questions.answer')}
              rules={[{ required: true, whitespace: true, message: t('admin.questions.answerRequired') }]}
            >
              <Input.TextArea
                rows={5}
                maxLength={MAX_ANSWER}
                showCount
                autoFocus
                placeholder={t('admin.questions.answerPlaceholder')}
              />
            </Form.Item>
          </Form>
        </>
      )}
    </Modal>
  );
}
