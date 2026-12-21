import {
  EnvironmentOutlined,
  FacebookFilled,
  InstagramOutlined,
  MailOutlined,
  PhoneOutlined,
  YoutubeFilled,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ROUTES, SECTIONS } from '../../routes';
import { InstallAppButton } from '../pwa/InstallAppButton';
import { Logo } from '../ui/Logo';

const CONTACT = { email: 'hotro@dat.vn', phone: '1900 0000' };

const socials = [
  { label: 'Facebook', href: '#', icon: <FacebookFilled /> },
  { label: 'Instagram', href: '#', icon: <InstagramOutlined /> },
  { label: 'YouTube', href: '#', icon: <YoutubeFilled /> },
];

const paymentMethods = ['COD', 'VISA', 'Mastercard', 'MoMo', 'ZaloPay', 'VNPay'];

export function Footer() {
  const { t } = useTranslation();

  const columns = [
    {
      title: t('footer.shop'),
      links: [
        { label: t('common.nav.categories'), to: `/#${SECTIONS.categories}` },
        { label: t('common.nav.products'), to: ROUTES.products },
        { label: t('common.nav.deals'), to: `/#${SECTIONS.deals}` },
      ],
    },
    {
      title: t('footer.support'),
      links: [
        { label: t('common.nav.faq'), to: `/#${SECTIONS.faq}` },
        { label: t('footer.links.shippingPolicy'), to: ROUTES.shippingPolicy },
        { label: t('footer.links.returnPolicy'), to: ROUTES.returnPolicy },
      ],
    },
    {
      title: t('footer.account'),
      links: [
        { label: t('common.actions.login'), to: ROUTES.login },
        { label: t('common.actions.register'), to: ROUTES.register },
      ],
    },
  ];

  return (
    <footer className="bg-slate-900 text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Logo inverted className="mb-4" />
            <p className="mb-6 max-w-xs text-sm">{t('common.tagline')}</p>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2">
                <EnvironmentOutlined className="mt-1" /> {t('footer.address')}
              </li>
              <li>
                <a
                  href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}
                  className="flex items-center gap-2 text-inherit hover:text-white"
                >
                  <PhoneOutlined /> {CONTACT.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-2 text-inherit hover:text-white">
                  <MailOutlined /> {CONTACT.email}
                </a>
              </li>
            </ul>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="mb-4 font-semibold text-white">{column.title}</h3>
              <ul className="space-y-2 text-sm">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="text-inherit transition hover:text-brand-300">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10">
          <p className="mb-3 text-sm font-semibold text-white">{t('footer.payments')}</p>
          <ul className="flex flex-wrap gap-2">
            {paymentMethods.map((method) => (
              <li key={method} className="rounded-md bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300">
                {method}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-8 sm:flex-row">
          <p className="text-sm">
            © {new Date().getFullYear()} {t('common.brand')}. {t('footer.rights')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xl">
            <InstallAppButton className="text-sm" />
            {socials.map((social) => (
              <a
                key={social.label}
                href={social.href}
                aria-label={social.label}
                className="transition hover:text-white"
              >
                {social.icon}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
