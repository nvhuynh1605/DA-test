import { ThunderboltFilled } from '@ant-design/icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDateTime, formatPrice } from '../../lib/format';
import { queryKeys } from '../../lib/query';
import { SECTIONS } from '../../routes';
import { flashSaleService } from '../../services/flashSales';
import type { FlashSale as FlashSaleData } from '../../types';
import { FlashCountdown } from '../product/FlashCountdown';
import { FlashSaleProgress } from '../product/FlashSaleProgress';
import { Carousel } from '../ui/Carousel';
import { ProductCard } from '../ui/ProductCard';

/** Flash sale trên trang chủ: các chương trình đang diễn ra, hoặc chương trình sắp diễn ra gần nhất */
export function FlashSale() {
  const { data } = useQuery({
    queryKey: queryKeys.flashSales,
    queryFn: flashSaleService.current,
    refetchInterval: 60_000, // số suất đã bán
  });
  const sales = data?.active.length ? data.active : data?.upcoming ? [data.upcoming] : [];
  if (sales.length === 0) return null;

  return (
    <section id={SECTIONS.flashSale} className="py-10 sm:py-14">
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        {sales.map((sale) => (
          <FlashSaleBlock key={sale.id} sale={sale} />
        ))}
      </div>
    </section>
  );
}

function FlashSaleBlock({ sale }: { sale: FlashSaleData }) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const upcoming = sale.status === 'UPCOMING';
  // Bắt đầu / kết thúc => giá của mọi sản phẩm (và giỏ hàng) đổi
  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['products'] });
    void queryClient.invalidateQueries({ queryKey: ['cart'] });
  }, [queryClient]);

  return (
    <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-orange-500 via-red-500 to-rose-600 p-4 shadow-lg shadow-red-200 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-white">
        <div>
          <h2 className="m-0 flex items-center gap-2 text-2xl font-extrabold tracking-wide uppercase italic sm:text-3xl">
            <ThunderboltFilled aria-hidden className="text-yellow-300" />
            {t('flashSale.title')}
          </h2>
          <p className="m-0 text-sm text-white/90">
            {sale.name}
            {upcoming && ` · ${t('flashSale.startsAt', { time: formatDateTime(sale.startsAt, i18n.language) })}`}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm font-medium">
          <span>{upcoming ? t('flashSale.startsIn') : t('flashSale.endsIn')}</span>
          <FlashCountdown target={upcoming ? sale.startsAt : sale.endsAt} onEnd={refresh} />
        </div>
      </div>

      <Carousel ariaLabel={sale.name} slideClassName="basis-[70%] sm:basis-1/3 lg:basis-1/5">
        {sale.items.map((item) => (
          <ProductCard
            key={item.product.id}
            product={item.product}
            footer={
              upcoming ? (
                <p className="m-0 rounded-full bg-orange-50 py-0.5 text-center text-xs font-semibold text-red-600">
                  {t('flashSale.upcomingPrice', {
                    percent: item.discountPercent,
                    price: formatPrice(item.salePrice),
                  })}
                </p>
              ) : (
                <FlashSaleProgress sold={item.sold} quantityLimit={item.quantityLimit} />
              )
            }
          />
        ))}
      </Carousel>
    </div>
  );
}
