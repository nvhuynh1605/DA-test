import { ShoppingCartOutlined } from '@ant-design/icons';
import { useMutation } from '@tanstack/react-query';
import { App, Switch } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth-context';
import { getErrorMessage } from '../../lib/errors';
import { accountService } from '../../services/account';

/** Bật / tắt lời nhắc khi để quên giỏ hàng (thông báo trong ứng dụng + trình duyệt) */
export function CartReminderSetting() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { user, updateUser } = useAuth();
  const enabled = user?.cartReminders !== false;

  const toggle = useMutation({
    mutationFn: (cartReminders: boolean) => accountService.updatePreferences({ cartReminders }),
    onSuccess: (updated) => {
      updateUser(updated);
      void message.success(
        updated.cartReminders ? t('notifications.cartReminder.enabled') : t('notifications.cartReminder.disabled'),
      );
    },
    onError: (error) => void message.error(getErrorMessage(error, t)),
  });

  if (!user) return null;

  return (
    <section
      aria-labelledby="cart-reminder-title"
      className="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-slate-100 bg-white p-5"
    >
      <div className="flex min-w-0 gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-lg text-orange-500">
          <ShoppingCartOutlined />
        </span>
        <div className="min-w-0">
          <h2 id="cart-reminder-title" className="m-0 text-base font-semibold text-slate-900">
            {t('notifications.cartReminder.title')}
          </h2>
          <p className="m-0 text-sm text-slate-500">{t('notifications.cartReminder.description')}</p>
        </div>
      </div>
      <Switch
        checked={enabled}
        loading={toggle.isPending}
        onChange={(on) => toggle.mutate(on)}
        aria-label={t('notifications.cartReminder.title')}
      />
    </section>
  );
}
