import { CustomerServiceOutlined, SafetyCertificateOutlined, SwapOutlined, TruckOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { Reveal } from '../ui/Reveal';

/** Icon theo thứ tự các mục trong home.benefits (file dịch) */
const icons = [TruckOutlined, SwapOutlined, SafetyCertificateOutlined, CustomerServiceOutlined];

export function Benefits() {
  const { t } = useTranslation();
  const benefits = t('home.benefits', { returnObjects: true }) as { title: string; description: string }[];

  return (
    <section className="bg-white py-14">
      <ul className="mx-auto grid max-w-7xl gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        {benefits.map((benefit, index) => {
          const Icon = icons[index % icons.length];
          return (
            <Reveal
              as="li"
              key={benefit.title}
              delay={index * 0.08}
              className="flex items-start gap-4 rounded-2xl bg-brand-50/60 p-5"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-2xl text-white">
                <Icon />
              </span>
              <div>
                <h3 className="font-semibold text-slate-900">{benefit.title}</h3>
                <p className="text-sm text-slate-600">{benefit.description}</p>
              </div>
            </Reveal>
          );
        })}
      </ul>
    </section>
  );
}
