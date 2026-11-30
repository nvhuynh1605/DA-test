import { Collapse } from 'antd';
import { useTranslation } from 'react-i18next';
import { SECTIONS } from '../../routes';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';

export function FAQ() {
  const { t } = useTranslation();
  const faqs = t('home.faq.items', { returnObjects: true }) as { question: string; answer: string }[];

  return (
    <section id={SECTIONS.faq} className="bg-slate-50 py-16 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow={t('home.faq.eyebrow')} title={t('home.faq.title')} />

        <Reveal>
          <Collapse
            size="large"
            expandIconPlacement="end"
            defaultActiveKey={['0']}
            className="bg-white"
            items={faqs.map((faq, index) => ({
              key: String(index),
              label: <span className="font-semibold">{faq.question}</span>,
              children: <p className="text-slate-600">{faq.answer}</p>,
            }))}
          />
        </Reveal>
      </div>
    </section>
  );
}
