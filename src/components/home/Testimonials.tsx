import { Avatar, Rate } from 'antd';
import { useTranslation } from 'react-i18next';
import { Carousel } from '../ui/Carousel';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';

type Testimonial = { name: string; role: string; content: string };

export function Testimonials() {
  const { t } = useTranslation();
  const items = t('home.testimonials.items', { returnObjects: true }) as Testimonial[];

  return (
    <section className="bg-brand-50/50 py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow={t('home.testimonials.eyebrow')} title={t('home.testimonials.title')} />

        <Reveal>
          <Carousel
            ariaLabel={t('home.testimonials.title')}
            slideClassName="basis-[85%] md:basis-1/2 lg:basis-1/3"
            options={{ loop: true }}
          >
            {items.map((item) => (
              <figure key={item.name} className="flex h-full flex-col rounded-2xl bg-white p-6 shadow-sm">
                <Rate disabled defaultValue={5} className="mb-4 text-base" />
                <blockquote className="mb-6 flex-1 text-slate-700">“{item.content}”</blockquote>
                <figcaption className="flex items-center gap-3">
                  <Avatar size={44} className="bg-brand-500 font-semibold">
                    {item.name.split(' ').at(-1)?.charAt(0)}
                  </Avatar>
                  <div>
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    <p className="text-sm text-slate-500">{item.role}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </Carousel>
        </Reveal>
      </div>
    </section>
  );
}
