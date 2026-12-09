import { useMemo, useState } from 'react';
import { TagOutlined } from '@ant-design/icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Form, Input, Radio, Skeleton } from 'antd';
import type { TFunction } from 'i18next';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { z } from 'zod';
import { OrderTotals } from '../components/order/OrderDetailView';
import { FormField } from '../components/ui/FormField';
import { PageContainer } from '../components/ui/PageContainer';
import { ProductImage } from '../components/ui/ProductImage';
import { useAuth } from '../contexts/auth-context';
import { useCart } from '../contexts/cart-context';
import { applyFieldErrors, getErrorMessage } from '../lib/errors';
import { formatPrice } from '../lib/format';
import { ROUTES } from '../routes';
import { VN_PHONE_REGEX } from '../schemas/auth';
import { orderService } from '../services/orders';
import type { PaymentMethod } from '../types';

const createCheckoutSchema = (t: TFunction) =>
  z.object({
    recipientName: z
      .string()
      .trim()
      .min(1, t('checkout.validation.recipientName'))
      .min(2, t('checkout.validation.recipientNameMin')),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s.-]/g, ''))
      .pipe(z.string().regex(VN_PHONE_REGEX, t('checkout.validation.phone'))),
    address: z.string().trim().min(1, t('checkout.validation.address')).min(10, t('checkout.validation.addressMin')),
    note: z.string().trim().max(500, t('checkout.validation.noteMax')),
    paymentMethod: z.enum(['COD', 'BANK_TRANSFER']),
  });

type CheckoutInput = z.input<ReturnType<typeof createCheckoutSchema>>;
type CheckoutValues = z.output<ReturnType<typeof createCheckoutSchema>>;

export function CheckoutPage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { items, isLoading: cartLoading, refresh } = useCart();
  const schema = useMemo(() => createCheckoutSchema(t), [t]);

  // Mã giảm giá: ô nhập (couponInput) và mã đã áp dụng thành công (coupon)
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<string | undefined>();

  const quoteQuery = useQuery({
    queryKey: ['cart', 'quote', items, coupon],
    queryFn: () => orderService.quote(coupon),
    enabled: items.length > 0,
    retry: false,
  });

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    try {
      await queryClient.fetchQuery({
        queryKey: ['cart', 'quote', items, code],
        queryFn: () => orderService.quote(code),
      });
      setCoupon(code);
      void message.success(t('checkout.couponApplied', { code }));
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    }
  };

  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<CheckoutInput, unknown, CheckoutValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      recipientName: user?.fullName ?? '',
      phone: user?.phone ?? '',
      address: '',
      note: '',
      paymentMethod: 'COD',
    },
  });

  const placeOrder = useMutation({ mutationFn: orderService.place });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const order = await placeOrder.mutateAsync({ ...values, couponCode: coupon });
      await refresh(); // server đã làm trống giỏ hàng
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] }); // tồn kho / đã bán thay đổi
      navigate(ROUTES.order(order.code), { replace: true, state: { justPlaced: true } });
    } catch (error) {
      if (!applyFieldErrors(error, setError, ['recipientName', 'phone', 'address', 'note'])) {
        void message.error(getErrorMessage(error, t));
      }
      void refresh(); // vd: hết hàng => cập nhật lại giỏ
    }
  });

  if (cartLoading) {
    return (
      <PageContainer title={t('checkout.title')}>
        <Skeleton active paragraph={{ rows: 8 }} />
      </PageContainer>
    );
  }
  // Giỏ trống (hoặc vừa đặt xong) => về trang giỏ hàng
  if (items.length === 0 && !placeOrder.isSuccess) return <Navigate to={ROUTES.cart} replace />;

  const quote = quoteQuery.data;

  return (
    <PageContainer title={t('checkout.title')}>
      <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">{t('checkout.shippingInfo')}</h2>
            <Form component={false} layout="vertical" requiredMark={false}>
              <div className="grid gap-x-4 sm:grid-cols-2">
                <FormField control={control} name="recipientName" label={t('checkout.recipientName')}>
                  {(field) => (
                    <Input
                      {...field}
                      size="large"
                      autoComplete="name"
                      placeholder={t('auth.fields.fullNamePlaceholder')}
                    />
                  )}
                </FormField>
                <FormField control={control} name="phone" label={t('checkout.phone')}>
                  {(field) => (
                    <Input
                      {...field}
                      size="large"
                      type="tel"
                      autoComplete="tel"
                      placeholder={t('auth.fields.phonePlaceholder')}
                    />
                  )}
                </FormField>
              </div>
              <FormField control={control} name="address" label={t('checkout.address')}>
                {(field) => (
                  <Input.TextArea
                    {...field}
                    rows={2}
                    autoComplete="street-address"
                    placeholder={t('checkout.addressPlaceholder')}
                  />
                )}
              </FormField>
              <FormField control={control} name="note" label={t('checkout.note')}>
                {(field) => (
                  <Input {...field} size="large" maxLength={500} placeholder={t('checkout.notePlaceholder')} />
                )}
              </FormField>
            </Form>
          </section>

          <section className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">{t('checkout.paymentMethod')}</h2>
            <FormField control={control} name="paymentMethod" className="mb-0">
              {({ value, onChange }) => (
                <Radio.Group
                  value={value}
                  onChange={(e) => onChange(e.target.value as PaymentMethod)}
                  className="w-full"
                >
                  {/* Radio.Group của antd đặt font-size: 0 => cần đặt lại cỡ chữ */}
                  <div className="grid gap-3 text-base sm:grid-cols-2">
                    {(['COD', 'BANK_TRANSFER'] as const).map((method) => (
                      <label
                        key={method}
                        className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 transition has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50"
                      >
                        <Radio value={method} />
                        <span>
                          <span className="block font-medium text-slate-800">
                            {method === 'COD' ? t('checkout.cod') : t('checkout.bankTransfer')}
                          </span>
                          <span className="text-sm text-slate-500">
                            {method === 'COD' ? t('checkout.codHint') : t('checkout.bankTransferHint')}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </Radio.Group>
              )}
            </FormField>
          </section>
        </div>

        <aside className="h-fit space-y-4 rounded-2xl border border-slate-100 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold text-slate-900">{t('cart.summary')}</h2>
          <ul className="max-h-72 space-y-3 overflow-y-auto">
            {items.map(({ product, quantity, lineTotal }) => (
              <li key={product.id} className="flex items-center gap-3">
                <div className="relative">
                  <ProductImage
                    name={product.name}
                    imageUrl={product.imageUrl}
                    placeholder={product.placeholder}
                    className="h-14 w-14"
                    emojiClassName="text-2xl"
                  />
                  <span className="absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-700 px-1 text-xs text-white">
                    {quantity}
                  </span>
                </div>
                <span className="line-clamp-2 flex-1 text-sm text-slate-700">{product.name}</span>
                <span className="text-sm font-medium">{formatPrice(lineTotal)}</span>
              </li>
            ))}
          </ul>

          <div>
            <label htmlFor="coupon" className="mb-1 block text-sm font-medium text-slate-700">
              {t('checkout.coupon')}
            </label>
            {coupon ? (
              <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-emerald-700">
                <span>
                  <TagOutlined /> {t('checkout.couponApplied', { code: coupon })}
                </span>
                <Button type="link" size="small" onClick={() => setCoupon(undefined)}>
                  {t('common.actions.remove')}
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  id="coupon"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  onPressEnter={(e) => {
                    e.preventDefault();
                    void applyCoupon();
                  }}
                  placeholder={t('checkout.couponPlaceholder')}
                  className="uppercase"
                />
                <Button onClick={() => void applyCoupon()}>{t('common.actions.apply')}</Button>
              </div>
            )}
          </div>

          {quoteQuery.isError && <Alert type="warning" showIcon title={getErrorMessage(quoteQuery.error, t)} />}
          {quote ? (
            <OrderTotals
              subtotal={quote.subtotal}
              shippingFee={quote.shippingFee}
              discount={quote.discount}
              total={quote.total}
              couponCode={quote.couponCode}
            />
          ) : (
            <Skeleton active paragraph={{ rows: 3 }} title={false} />
          )}

          <Button type="primary" size="large" htmlType="submit" block loading={isSubmitting} disabled={!quote}>
            {t('checkout.placeOrder')}
            {quote && ` · ${formatPrice(quote.total)}`}
          </Button>
          <p className="text-center text-xs text-slate-500">{t('checkout.terms')}</p>
        </aside>
      </form>
    </PageContainer>
  );
}
