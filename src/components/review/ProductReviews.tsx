import { useState } from 'react';
import { DeleteOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Empty, Form, Image, Input, Pagination, Popconfirm, Rate, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../../contexts/auth-context';
import { mediaUrl } from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import { formatDate } from '../../lib/format';
import { queryKeys } from '../../lib/query';
import { ROUTES } from '../../routes';
import { reviewService } from '../../services/reviews';
import type { ProductReviews as ProductReviewsData, Review, ReviewPayload } from '../../types';
import { LoadError } from '../ui/LoadError';
import { ReviewImagesField } from './ReviewImagesField';

const PAGE_SIZE = 5;

/** Mục "Đánh giá sản phẩm" ở trang chi tiết: điểm trung bình, phân bố số sao, danh sách và form đánh giá của tôi */
export function ProductReviews({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.reviews(slug, page),
    queryFn: () => reviewService.list(slug, page, PAGE_SIZE),
    placeholderData: (previous) => previous, // đổi trang: giữ danh sách cũ tới khi có dữ liệu mới
  });

  return (
    <section id="reviews" className="mt-14 scroll-mt-24" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="mb-6 text-xl font-bold text-slate-900">
        {t('product.reviews.title')}
      </h2>

      {isError ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : isPending ? (
        <Skeleton active paragraph={{ rows: 6 }} />
      ) : (
        <div className="grid gap-10 lg:grid-cols-[320px_1fr] [&>*]:min-w-0">
          <div className="space-y-6">
            <ReviewSummary summary={data.summary} />
            <MyReview slug={slug} />
          </div>

          <div>
            {data.reviews.items.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('product.reviews.empty')} />
            ) : (
              <>
                <ul className="divide-y divide-slate-100">
                  {data.reviews.items.map((review) => (
                    <ReviewItem key={review.id} review={review} />
                  ))}
                </ul>
                {data.reviews.totalPages > 1 && (
                  <Pagination
                    className="mt-6"
                    align="center"
                    current={page}
                    pageSize={PAGE_SIZE}
                    total={data.reviews.totalItems}
                    showSizeChanger={false}
                    onChange={setPage}
                  />
                )}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function ReviewSummary({ summary }: { summary: ProductReviewsData['summary'] }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-2xl bg-slate-50 p-5">
      <div className="flex items-center gap-4">
        <p className="text-4xl font-bold text-slate-900">{summary.count ? summary.average.toFixed(1) : '–'}</p>
        <div>
          <Rate disabled allowHalf value={Math.round(summary.average * 2) / 2} className="text-base" />
          <p className="text-sm text-slate-500">
            {summary.count ? t('product.reviews.count', { count: summary.count }) : t('product.noReviewsYet')}
          </p>
        </div>
      </div>
      <ul className="mt-4 space-y-1.5" aria-label={t('product.reviews.title')}>
        {[5, 4, 3, 2, 1].map((star) => {
          const count = summary.distribution[String(star)] ?? 0;
          const percent = summary.count ? (count / summary.count) * 100 : 0;
          return (
            <li key={star} className="flex items-center gap-3 text-sm">
              <span className="w-12 shrink-0 text-slate-600">{t('product.reviews.starLabel', { count: star })}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full rounded-full bg-amber-400" style={{ width: `${percent}%` }} />
              </div>
              <span className="w-8 shrink-0 text-right text-slate-600">{count}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ReviewItem({ review }: { review: Review }) {
  const { t, i18n } = useTranslation();
  const { can } = useAuth();
  const canModerate = can('CONTENT'); // gỡ đánh giá vi phạm
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => reviewService.removeByAdmin(review.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void message.success(t('product.reviews.deleted'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });
  const edited = review.updatedAt.slice(0, 19) !== review.createdAt.slice(0, 19);

  return (
    <li className="py-4 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-medium text-slate-800">{review.authorName}</span>
          <Rate disabled value={review.rating} className="text-sm" />
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <span>
            {formatDate(review.createdAt, i18n.language)}
            {edited && ` · ${t('product.reviews.edited')}`}
          </span>
          {canModerate && (
            <Popconfirm
              title={t('product.reviews.adminDeleteConfirm')}
              onConfirm={() => remove.mutateAsync().catch(() => undefined)}
              okButtonProps={{ danger: true }}
              okText={t('common.actions.delete')}
              cancelText={t('common.actions.cancel')}
            >
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
                aria-label={`${t('product.reviews.adminDelete')}: ${review.authorName}`}
              />
            </Popconfirm>
          )}
        </div>
      </div>
      {review.comment && <p className="mt-2 whitespace-pre-line text-slate-600">{review.comment}</p>}
      {review.images && review.images.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Image.PreviewGroup>
            {review.images.map((url, index) => (
              <Image
                key={url}
                src={mediaUrl(url)}
                alt={t('product.reviews.images.alt', { index: index + 1 })}
                width={72}
                height={72}
                className="rounded-lg object-cover"
              />
            ))}
          </Image.PreviewGroup>
        </div>
      )}
    </li>
  );
}

/** Đánh giá của người đang đăng nhập: form viết / sửa / xoá, hoặc lời nhắc đăng nhập / chỉ người mua */
function MyReview({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return (
      <Link to={ROUTES.login} state={{ from: `${location.pathname}#reviews` }}>
        <Button block>{t('product.reviews.loginToReview')}</Button>
      </Link>
    );
  }
  return <MyReviewForm slug={slug} userId={user.id} />;
}

function MyReviewForm({ slug, userId }: { slug: string; userId: string }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<ReviewPayload>();
  const { data, isPending } = useQuery({
    queryKey: queryKeys.myReview(slug, userId),
    queryFn: () => reviewService.mine(slug),
  });

  // Đánh giá thay đổi => cập nhật điểm sản phẩm, danh sách đánh giá, thẻ sản phẩm ở các trang khác
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['products'] });
  const save = useMutation({
    mutationFn: (values: ReviewPayload) => reviewService.save(slug, values),
    onSuccess: () => {
      refresh();
      void message.success(t('product.reviews.saved'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });
  const remove = useMutation({
    mutationFn: () => reviewService.remove(slug),
    onSuccess: () => {
      form.resetFields();
      refresh();
      void message.success(t('product.reviews.deleted'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  if (isPending) return <Skeleton active paragraph={{ rows: 3 }} />;
  if (!data?.canReview) return <p className="text-sm text-slate-500">{t('product.reviews.onlyBuyers')}</p>;

  const existing = data.review;
  return (
    <div className="rounded-2xl border border-slate-200 p-5">
      <h3 className="mb-3 font-semibold text-slate-900">
        {existing ? t('product.reviews.yourReview') : t('product.reviews.write')}
      </h3>
      <Form
        // key: nạp lại giá trị ban đầu khi đánh giá của tôi thay đổi (vừa lưu / vừa xoá)
        key={existing?.updatedAt ?? 'new'}
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={
          existing
            ? { rating: existing.rating, comment: existing.comment ?? '', images: existing.images ?? [] }
            : { images: [] }
        }
        onFinish={(values) =>
          save.mutate({
            rating: values.rating,
            comment: values.comment?.trim() || undefined,
            images: values.images ?? [],
          })
        }
      >
        <Form.Item
          name="rating"
          label={t('product.reviews.ratingLabel')}
          rules={[{ required: true, message: t('product.reviews.ratingRequired') }]}
        >
          <Rate tooltips={t('product.reviews.rateLabels', { returnObjects: true }) as string[]} />
        </Form.Item>
        <Form.Item name="comment" label={t('product.reviews.commentLabel')}>
          <Input.TextArea rows={3} maxLength={1000} showCount placeholder={t('product.reviews.commentPlaceholder')} />
        </Form.Item>
        <Form.Item name="images" label={t('product.reviews.images.label')}>
          <ReviewImagesField />
        </Form.Item>
        <div className="flex gap-2">
          <Button type="primary" htmlType="submit" loading={save.isPending} className="flex-1">
            {existing ? t('product.reviews.update') : t('product.reviews.submit')}
          </Button>
          {existing && (
            <Popconfirm
              title={t('product.reviews.deleteConfirm')}
              onConfirm={() => remove.mutateAsync().catch(() => undefined)}
              okButtonProps={{ danger: true }}
              okText={t('common.actions.delete')}
              cancelText={t('common.actions.cancel')}
            >
              <Button
                danger
                icon={<DeleteOutlined />}
                loading={remove.isPending}
                aria-label={t('common.actions.delete')}
              />
            </Popconfirm>
          )}
        </div>
      </Form>
    </div>
  );
}
