import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ArrowRightOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import useEmblaCarousel from 'embla-carousel-react';
import { useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { mediaUrl } from '../../lib/api';
import { BANNER_ASPECT } from '../../lib/banners';
import { cn } from '../../lib/cn';
import { queryKeys } from '../../lib/query';
import { bannerService } from '../../services/banners';
import type { Banner, BannerContent, BannerPlacement } from '../../types';
import { Reveal } from '../ui/Reveal';
import { Hero } from './Hero';

const AUTOPLAY_MS = 6000;

function useLiveBanners() {
  return useQuery({ queryKey: queryKeys.banners, queryFn: bannerService.live, staleTime: 5 * 60_000 });
}

/**
 * Đầu trang chủ: carousel banner do quản trị viên đăng (vị trí HERO).
 * Chưa có banner nào đang hiện (hoặc không tải được) => khối giới thiệu mặc định.
 */
export function HeroBanners() {
  const { data, isPending } = useLiveBanners();
  const banners = data?.filter((b) => b.placement === 'HERO') ?? [];

  if (isPending) {
    return (
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className={cn('animate-pulse rounded-3xl bg-slate-100', BANNER_ASPECT.HERO)} />
      </div>
    );
  }
  if (banners.length === 0) return <Hero />;

  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      {banners.length === 1 ? (
        <BannerSlide banner={banners[0]} placement="HERO" priority onOpen={() => bannerService.click(banners[0].id)} />
      ) : (
        <HeroCarousel banners={banners} />
      )}
    </section>
  );
}

/** Dải banner giữa trang chủ (vị trí HOME_MIDDLE); không có banner => không hiện gì */
export function MiddleBanners() {
  const { data } = useLiveBanners();
  const banners = data?.filter((b) => b.placement === 'HOME_MIDDLE') ?? [];
  if (banners.length === 0) return null;

  return (
    <section className="py-10 sm:py-14">
      <div
        className={cn(
          'mx-auto grid max-w-7xl gap-4 px-4 sm:gap-6 sm:px-6 lg:px-8',
          banners.length > 1 && 'sm:grid-cols-2',
        )}
      >
        {banners.map((banner) => (
          <Reveal key={banner.id}>
            <BannerSlide
              banner={banner}
              placement="HOME_MIDDLE"
              wide={banners.length === 1}
              onOpen={() => bannerService.click(banner.id)}
            />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function HeroCarousel({ banners }: { banners: Banner[] }) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);

  const onSelect = useCallback(() => {
    if (emblaApi) setSelected(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('select', onSelect).on('reInit', onSelect);
    return () => {
      emblaApi.off('select', onSelect).off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  // Tự chuyển slide; dừng khi rê chuột / đang thao tác bàn phím trong carousel / người dùng bật "giảm chuyển động"
  useEffect(() => {
    if (!emblaApi || paused || reduceMotion) return;
    const timer = window.setInterval(() => emblaApi.scrollNext(), AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [emblaApi, paused, reduceMotion, selected]);

  return (
    <div
      className="group relative"
      role="region"
      aria-roledescription="carousel"
      aria-label={t('home.banners.label')}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="overflow-hidden rounded-3xl" ref={emblaRef}>
        <div className="flex touch-pan-y">
          {banners.map((banner, index) => (
            <div
              key={banner.id}
              className="min-w-0 shrink-0 grow-0 basis-full"
              role="group"
              aria-roledescription="slide"
              aria-label={t('home.banners.slide', { index: index + 1, total: banners.length })}
            >
              <BannerSlide
                banner={banner}
                placement="HERO"
                priority={index === 0}
                rounded={false}
                onOpen={() => bannerService.click(banner.id)}
              />
            </div>
          ))}
        </div>
      </div>

      <CarouselArrow side="left" label={t('common.actions.prev')} onClick={() => emblaApi?.scrollPrev()}>
        <LeftOutlined />
      </CarouselArrow>
      <CarouselArrow side="right" label={t('common.actions.next')} onClick={() => emblaApi?.scrollNext()}>
        <RightOutlined />
      </CarouselArrow>

      <div className="mt-3 flex justify-center gap-2">
        {banners.map((banner, index) => (
          <button
            key={banner.id}
            type="button"
            onClick={() => emblaApi?.scrollTo(index)}
            aria-label={t('home.banners.goTo', { index: index + 1 })}
            aria-current={index === selected}
            className={cn(
              'h-2 cursor-pointer rounded-full transition-all',
              index === selected ? 'w-6 bg-brand-500' : 'w-2 bg-slate-300 hover:bg-slate-400',
            )}
          />
        ))}
      </div>
    </div>
  );
}

function CarouselArrow({
  side,
  label,
  onClick,
  children,
}: {
  side: 'left' | 'right';
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        'absolute top-[calc(50%-14px)] hidden h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/80 text-slate-700 shadow-md backdrop-blur transition hover:bg-white focus-visible:flex sm:flex sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100',
        side === 'left' ? 'left-4' : 'right-4',
      )}
    >
      {children}
    </button>
  );
}

type BannerSlideProps = {
  banner: BannerContent;
  placement: BannerPlacement;
  /** Banner đầu tiên trên trang => tải ảnh ngay (không lazy) */
  priority?: boolean;
  /** Banner giữa trang đứng một mình => khung dẹt hơn trên màn hình lớn */
  wide?: boolean;
  rounded?: boolean;
  /** Xem trước trong trang quản trị: không bấm được */
  preview?: boolean;
  onOpen?: () => void;
};

/** 1 banner: ảnh (ảnh riêng cho mobile nếu có) + chữ đè lên ảnh, cả khung là 1 liên kết */
export function BannerSlide({ banner, placement, priority, wide, rounded = true, preview, onOpen }: BannerSlideProps) {
  const hero = placement === 'HERO';
  const showText = banner.textStyle !== 'NONE';
  const light = banner.textStyle === 'LIGHT';
  const image = mediaUrl(banner.imageUrl);
  const mobileImage = mediaUrl(banner.mobileImageUrl);

  const body = (
    <>
      <picture>
        {mobileImage && <source media="(max-width: 639px)" srcSet={mobileImage} />}
        <img
          src={image}
          alt={showText ? '' : banner.title}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover/banner:scale-[1.02]"
        />
      </picture>
      {showText && (
        <div
          className={cn(
            'absolute inset-0 flex items-end bg-gradient-to-t p-5 sm:items-center sm:bg-gradient-to-r',
            hero ? 'sm:p-12 lg:p-16' : 'sm:p-8',
            light ? 'from-black/65 via-black/30 to-transparent' : 'from-white/90 via-white/50 to-transparent',
          )}
        >
          <div className={cn('max-w-xl', light ? 'text-white' : 'text-slate-900')}>
            <h2
              className={cn(
                'm-0 leading-tight font-extrabold text-balance',
                hero ? 'text-2xl sm:text-4xl lg:text-5xl' : 'text-xl sm:text-2xl lg:text-3xl',
                light ? 'text-white' : 'text-slate-900',
              )}
            >
              {banner.title}
            </h2>
            {banner.subtitle && (
              <p
                className={cn(
                  'mt-2 mb-0 line-clamp-2 sm:mt-3',
                  hero ? 'text-sm sm:text-lg' : 'text-sm sm:text-base',
                  light ? 'text-white/90' : 'text-slate-700',
                )}
              >
                {banner.subtitle}
              </p>
            )}
            {banner.linkUrl && banner.buttonText && (
              <span
                className={cn(
                  'mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold shadow-sm transition-colors sm:mt-6 sm:px-6 sm:py-2.5 sm:text-base',
                  light
                    ? 'bg-white text-slate-900 group-hover/banner:bg-brand-50'
                    : 'bg-brand-600 text-white group-hover/banner:bg-brand-700',
                )}
              >
                {banner.buttonText} <ArrowRightOutlined />
              </span>
            )}
          </div>
        </div>
      )}
    </>
  );

  const className = cn(
    'group/banner relative block overflow-hidden bg-slate-100',
    rounded && 'rounded-3xl',
    BANNER_ASPECT[placement],
    wide && 'sm:aspect-[4/1]',
  );
  const link = banner.linkUrl;

  if (!link || preview) return <div className={className}>{body}</div>;
  if (link.startsWith('/')) {
    return (
      <Link to={link} className={className} onClick={onOpen}>
        {body}
      </Link>
    );
  }
  return (
    <a href={link} target="_blank" rel="noopener noreferrer" className={className} onClick={onOpen}>
      {body}
    </a>
  );
}
