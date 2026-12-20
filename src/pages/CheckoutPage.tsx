import { useEffect, useMemo, useRef, useState } from 'react';
import { EnvironmentOutlined, TagOutlined, WalletOutlined } from '@ant-design/icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Checkbox, Form, Input, Radio, Skeleton } from 'antd';
import type { TFunction } from 'i18next';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate } from 'react-router';
import { z } from 'zod';
import { AddressLocationFields } from '../components/account/AddressLocationFields';
import { OrderTotals } from '../components/order/OrderDetailView';
import { VoucherPicker } from '../components/voucher/VoucherPicker';
import { FormField } from '../components/ui/FormField';
import { PageContainer } from '../components/ui/PageContainer';
import { ProductImage } from '../components/ui/ProductImage';
import { useAuth } from '../contexts/auth-context';
import { cartLineKey, useCart } from '../contexts/cart-context';
import { useAddresses } from '../hooks/useAddresses';
import { applyFieldErrors, getErrorMessage } from '../lib/errors';
import { formatPrice } from '../lib/format';
import { ROUTES } from '../routes';
import { createAddressFields, isLegacyAddress, MAX_ADDRESSES, sameAddress } from '../schemas/address';
import { orderService } from '../services/orders';
import type { Address, PaymentMethod } from '../types';

const createCheckoutSchema = (t: TFunction) =>
  z.object({
    ...createAddressFields(t),
    note: z.string().trim().max(500, t('checkout.validation.noteMax')),
    paymentMethod: z.enum(['COD', 'BANK_TRANSFER']),
    saveAddress: z.boolean(),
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
  const [usePoints, setUsePoints] = useState(false);

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    formState: { isSubmitting },
  } = useForm<CheckoutInput, unknown, CheckoutValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      recipientName: user?.fullName ?? '',
      phone: user?.phone ?? '',
      street: '',
      note: '',
      paymentMethod: 'COD',
      saveAddress: false,
    },
  });

  // Sổ địa chỉ: chọn địa chỉ đã lưu để điền nhanh; lần đầu tự điền địa chỉ mặc định
  const { data: addresses = [] } = useAddresses();
  const [recipientName, phone, provinceCode, wardCode, street] = useWatch({
    control,
    name: ['recipientName', 'phone', 'provinceCode', 'wardCode', 'street'],
  });
  const selectedAddress = addresses.find((a) =>
    sameAddress(a, { recipientName, phone, provinceCode, wardCode, street }),
  );
  // Chọn địa chỉ cũ (chưa có tỉnh/xã theo địa giới mới) => nhắc chọn lại cho tới khi chọn xong
  const [legacyAddress, setLegacyAddress] = useState<Address | null>(null);
  const showLegacyHint = legacyAddress != null && (provinceCode == null || wardCode == null);

  // Phí ship tính theo tỉnh/thành nhận hàng => tính lại mỗi khi đổi tỉnh
  const quoteQuery = useQuery({
    queryKey: ['cart', 'quote', items, coupon, usePoints, provinceCode],
    queryFn: () => orderService.quote(coupon, usePoints, provinceCode),
    placeholderData: (previous) => previous, // giữ số cũ trong lúc tính lại => không nhấp nháy
    enabled: items.length > 0,
    retry: false,
  });

  const [pickerOpen, setPickerOpen] = useState(false);
  /** Áp mã đang gõ, hoặc mã chọn từ ví voucher */
  const applyCoupon = async (picked?: string) => {
    const code = (picked ?? couponInput).trim().toUpperCase();
    if (!code) return;
    try {
      await queryClient.fetchQuery({
        queryKey: ['cart', 'quote', items, code, usePoints, provinceCode],
        queryFn: () => orderService.quote(code, usePoints, provinceCode),
      });
      setCoupon(code);
      setPickerOpen(false);
      void message.success(t('checkout.couponApplied', { code }));
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    }
  };
  // Chỉ hỏi "lưu vào sổ địa chỉ" khi đang nhập địa chỉ mới và sổ còn chỗ
  const canSaveAddress = !selectedAddress && addresses.length < MAX_ADDRESSES;

  const fillAddress = (saved: Address) => {
    const options = { shouldDirty: true, shouldValidate: true };
    const legacy = isLegacyAddress(saved);
    setValue('recipientName', saved.recipientName, options);
    setValue('phone', saved.phone, options);
    // Địa chỉ cũ: giữ chữ khách đã gõ làm "số nhà, tên đường" để sửa lại, tỉnh/xã chọn lại từ đầu
    setValue('provinceCode', saved.provinceCode ?? undefined, { shouldDirty: true });
    setValue('wardCode', saved.wardCode ?? undefined, { shouldDirty: true });
    setValue('street', saved.street ?? saved.address.slice(0, 200), options);
    setLegacyAddress(legacy ? saved : null);
  };

  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || addresses.length === 0) return;
    prefilled.current = true;
    // Không ghi đè khi khách đã tự gõ địa chỉ trước khi sổ địa chỉ tải xong
    if (getValues('street').trim() || getValues('provinceCode') != null) return;
    const saved = addresses.find((a) => a.isDefault) ?? addresses[0];
    setValue('recipientName', saved.recipientName);
    setValue('phone', saved.phone);
    if (saved.provinceCode != null) setValue('provinceCode', saved.provinceCode);
    if (saved.wardCode != null) setValue('wardCode', saved.wardCode);
    setValue('street', saved.street ?? saved.address.slice(0, 200));
    if (isLegacyAddress(saved)) setLegacyAddress(saved);
  }, [addresses, getValues, setValue]);

  const placeOrder = useMutation({ mutationFn: orderService.place });

  const onSubmit = handleSubmit(async ({ saveAddress, ...values }) => {
    const save = canSaveAddress && saveAddress;
    try {
      const order = await placeOrder.mutateAsync({ ...values, couponCode: coupon, usePoints, saveAddress: save });
      await refresh(); // server đã làm trống giỏ hàng
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] }); // tồn kho / đã bán thay đổi
      if (save) void queryClient.invalidateQueries({ queryKey: ['addresses'] });
      if (usePoints) void queryClient.invalidateQueries({ queryKey: ['account', 'points'] });
      navigate(ROUTES.order(order.code), { replace: true, state: { justPlaced: true } });
    } catch (error) {
      if (
        !applyFieldErrors(error, setError, ['recipientName', 'phone', 'provinceCode', 'wardCode', 'street', 'note'])
      ) {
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
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900">{t('checkout.shippingInfo')}</h2>
              <Link to={ROUTES.account} className="text-sm font-medium text-brand-600 hover:text-brand-700">
                {t('checkout.manageAddresses')}
              </Link>
            </div>

            {addresses.length > 0 && (
              <fieldset className="mb-5">
                <legend className="mb-2 text-sm font-medium text-slate-700">{t('checkout.savedAddresses')}</legend>
                <Radio.Group
                  value={selectedAddress?.id ?? (showLegacyHint ? legacyAddress.id : null)}
                  onChange={(e) => {
                    const saved = addresses.find((a) => a.id === e.target.value);
                    if (saved) fillAddress(saved);
                  }}
                  className="w-full"
                >
                  {/* Radio.Group của antd đặt font-size: 0 => cần đặt lại cỡ chữ */}
                  <div className="grid gap-3 text-base sm:grid-cols-2">
                    {addresses.map((saved) => (
                      <label
                        key={saved.id}
                        className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 transition has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50"
                      >
                        <Radio value={saved.id} />
                        <span className="min-w-0 text-sm">
                          <span className="block font-medium text-slate-800">
                            {saved.recipientName} · {saved.phone}
                            {saved.isDefault && (
                              <span className="ml-2 rounded bg-brand-100 px-1.5 py-0.5 text-xs font-normal text-brand-700">
                                {t('account.addresses.default')}
                              </span>
                            )}
                          </span>
                          <span className="mt-0.5 flex gap-1.5 text-slate-500">
                            <EnvironmentOutlined className="mt-1 text-slate-400" aria-hidden />
                            <span className="line-clamp-2">{saved.address}</span>
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </Radio.Group>
              </fieldset>
            )}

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
              {showLegacyHint && (
                <Alert
                  type="warning"
                  showIcon
                  className="mb-4"
                  title={t('checkout.legacyAddress', { address: legacyAddress.address })}
                />
              )}
              <AddressLocationFields control={control} setValue={setValue} size="large" />
              <FormField control={control} name="note" label={t('checkout.note')}>
                {(field) => (
                  <Input {...field} size="large" maxLength={500} placeholder={t('checkout.notePlaceholder')} />
                )}
              </FormField>
              {canSaveAddress && (
                <FormField control={control} name="saveAddress" className="mb-0">
                  {({ value, onChange, ...field }) => (
                    <Checkbox {...field} checked={value} onChange={(e) => onChange(e.target.checked)}>
                      {t('checkout.saveAddress')}
                    </Checkbox>
                  )}
                </FormField>
              )}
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
            {items.map(({ product, variant, quantity, lineTotal }) => (
              <li key={cartLineKey({ product, variant })} className="flex items-center gap-3">
                <div className="relative">
                  <ProductImage
                    name={product.name}
                    imageUrl={variant?.imageUrl ?? product.imageUrl}
                    placeholder={product.placeholder}
                    className="h-14 w-14"
                    emojiClassName="text-2xl"
                  />
                  <span className="absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-700 px-1 text-xs text-white">
                    {quantity}
                  </span>
                </div>
                <span className="flex-1 text-sm text-slate-700">
                  <span className="line-clamp-2">{product.name}</span>
                  {variant && <span className="block text-xs text-slate-500">{variant.name}</span>}
                </span>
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
            <Button
              type="link"
              size="small"
              icon={<WalletOutlined />}
              className="mt-1 px-0"
              onClick={() => setPickerOpen(true)}
            >
              {t('vouchers.pickFromWallet')}
            </Button>
            <VoucherPicker
              open={pickerOpen}
              subtotal={quote?.subtotal ?? 0}
              current={coupon}
              onPick={(code) => void applyCoupon(code)}
              onClose={() => setPickerOpen(false)}
            />
          </div>

          {quote && quote.pointsRedeemable > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
              <Checkbox checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)}>
                <span className="font-medium text-slate-800">
                  {t('points.useAtCheckout', {
                    count: quote.pointsRedeemable,
                    amount: formatPrice(quote.pointsRedeemable * quote.pointValue),
                  })}
                </span>
              </Checkbox>
              <p className="mt-1 pl-6 text-xs text-slate-500">{t('points.balance', { count: quote.pointsBalance })}</p>
            </div>
          )}

          {quoteQuery.isError && <Alert type="warning" showIcon title={getErrorMessage(quoteQuery.error, t)} />}
          {quote ? (
            <OrderTotals
              subtotal={quote.subtotal}
              bundleDiscount={quote.bundleDiscount}
              bundles={quote.bundles}
              shippingFee={quote.shippingPending ? null : quote.shippingFee}
              shippingPendingLabel={t('checkout.shippingPending')}
              shippingHint={quote.shippingZone ? t(`checkout.zone.${quote.shippingZone}`) : undefined}
              discount={quote.discount}
              total={quote.total}
              couponCode={quote.couponCode}
              pointsUsed={quote.pointsUsed}
              pointsDiscount={quote.pointsDiscount}
              pointsToEarn={quote.pointsToEarn}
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
