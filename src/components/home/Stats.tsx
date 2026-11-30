import { useTranslation } from 'react-i18next';
import { Reveal } from '../ui/Reveal';

export function Stats() {
  const { t } = useTranslation();
  const stats = t('home.stats', { returnObjects: true }) as { value: string; label: string }[];

  return (
    <section className="border-y border-slate-100 bg-white py-10">
      <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-8 px-4 text-center sm:px-6 md:grid-cols-4 lg:px-8">
        {stats.map((stat, index) => (
          // dt (nhãn) đứng trước dd trong HTML cho đúng ngữ nghĩa, nhưng hiển thị số ở trên
          <Reveal key={stat.label} delay={index * 0.08} className="flex flex-col-reverse">
            <dt className="text-sm text-slate-500">{stat.label}</dt>
            <dd className="text-3xl font-extrabold text-brand-600 sm:text-4xl">{stat.value}</dd>
          </Reveal>
        ))}
      </dl>
    </section>
  );
}
