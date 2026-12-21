import { Button, Result } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Seo } from '../components/seo/Seo';
import { ROUTES } from '../routes';

export function NotFoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-16">
      <Seo title={t('notFound.title')} noindex />
      <Result
        status="404"
        title={t('notFound.title')}
        subTitle={t('notFound.description')}
        extra={
          <Button type="primary" size="large" onClick={() => navigate(ROUTES.home)}>
            {t('common.actions.backHome')}
          </Button>
        }
      />
    </div>
  );
}
