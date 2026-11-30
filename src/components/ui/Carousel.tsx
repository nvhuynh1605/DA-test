import { Children, useCallback, useEffect, useState, type ReactNode } from 'react';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import useEmblaCarousel from 'embla-carousel-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';

type CarouselOptions = Parameters<typeof useEmblaCarousel>[0];

type CarouselProps = {
  children: ReactNode;
  /** Độ rộng mỗi slide theo breakpoint, vd: "basis-full sm:basis-1/2 lg:basis-1/4" */
  slideClassName?: string;
  options?: CarouselOptions;
  ariaLabel: string;
  className?: string;
};

/** Carousel dùng Embla: vuốt được trên mobile, có nút trước/sau. */
export function Carousel({ children, slideClassName = 'basis-full', options, ariaLabel, className }: CarouselProps) {
  const { t } = useTranslation();
  const [emblaRef, emblaApi] = useEmblaCarousel({ align: 'start', ...options });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateButtons = useCallback(() => {
    if (!emblaApi) return;
    setCanPrev(emblaApi.canScrollPrev());
    setCanNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    updateButtons();
    emblaApi.on('select', updateButtons).on('reInit', updateButtons);
    return () => {
      emblaApi.off('select', updateButtons).off('reInit', updateButtons);
    };
  }, [emblaApi, updateButtons]);

  return (
    <div className={cn('relative', className)} role="region" aria-roledescription="carousel" aria-label={ariaLabel}>
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="-ml-4 flex touch-pan-y">
          {Children.map(children, (child) => (
            <div
              className={cn('min-w-0 shrink-0 grow-0 pl-4', slideClassName)}
              role="group"
              aria-roledescription="slide"
            >
              {child}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex justify-center gap-3">
        <Button
          shape="circle"
          size="large"
          icon={<LeftOutlined />}
          onClick={() => emblaApi?.scrollPrev()}
          disabled={!canPrev}
          aria-label={t('common.actions.prev')}
        />
        <Button
          shape="circle"
          size="large"
          icon={<RightOutlined />}
          onClick={() => emblaApi?.scrollNext()}
          disabled={!canNext}
          aria-label={t('common.actions.next')}
        />
      </div>
    </div>
  );
}
