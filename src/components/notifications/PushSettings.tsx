import { useEffect, useState } from 'react';
import { BellOutlined, SendOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Switch } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth-context';
import { getErrorMessage } from '../../lib/errors';
import {
  PushPermissionError,
  currentPushSubscription,
  disableWebPush,
  enableWebPush,
  webPushSupported,
} from '../../lib/web-push';
import { pushService } from '../../services/push';

type BrowserState = 'checking' | 'unsupported' | 'denied' | 'on' | 'off';

/**
 * Bật / tắt thông báo đẩy trên trình duyệt này (đơn hàng, đổi trả, hàng về, trả lời câu hỏi) + gửi thử.
 * Ẩn khi máy chủ tắt Web Push.
 */
export function PushSettings() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [state, setState] = useState<BrowserState>('checking');
  const configKey = ['push', user?.id ?? ''];

  const config = useQuery({ queryKey: configKey, queryFn: pushService.config, enabled: Boolean(user) });
  const publicKey = config.data?.publicKey;

  // Trạng thái của chính trình duyệt này; đã bật từ trước => đồng bộ lại với tài khoản đang đăng nhập
  // (máy chủ đổi khoá VAPID => đăng ký lại với khoá mới, đã có quyền nên không hỏi lại)
  useEffect(() => {
    if (!webPushSupported()) {
      setState('unsupported');
      return;
    }
    if (Notification.permission === 'denied') {
      setState('denied');
      return;
    }
    if (!publicKey) return;
    let cancelled = false;
    void currentPushSubscription().then((subscription) => {
      if (cancelled) return;
      const on = Boolean(subscription) && Notification.permission === 'granted';
      setState(on ? 'on' : 'off');
      if (on) {
        void enableWebPush(publicKey)
          .then(pushService.subscribe)
          .catch(() => undefined);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id, publicKey]);

  const toggle = useMutation({
    mutationFn: async (turnOn: boolean) => {
      if (turnOn) {
        const subscription = await enableWebPush(config.data!.publicKey!);
        return pushService.subscribe(subscription);
      }
      const endpoint = await disableWebPush();
      return endpoint ? pushService.unsubscribe(endpoint) : pushService.config();
    },
    onSuccess: (data, turnOn) => {
      queryClient.setQueryData(configKey, data);
      setState(turnOn ? 'on' : 'off');
      void message.success(turnOn ? t('notifications.push.enabled') : t('notifications.push.disabled'));
    },
    onError: (error) => {
      if (error instanceof PushPermissionError) {
        setState(Notification.permission === 'denied' ? 'denied' : 'off');
        void message.warning(t('notifications.push.permissionNeeded'));
        return;
      }
      void message.error(getErrorMessage(error, t));
    },
  });

  const test = useMutation({
    mutationFn: pushService.test,
    onSuccess: () => void message.success(t('notifications.push.testSent')),
    onError: (error) => void message.error(getErrorMessage(error, t)),
  });

  if (!config.data?.enabled) return null;

  return (
    <section aria-labelledby="push-settings-title" className="mb-6 rounded-2xl border border-slate-100 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-lg text-brand-600">
            <BellOutlined />
          </span>
          <div className="min-w-0">
            <h2 id="push-settings-title" className="m-0 text-base font-semibold text-slate-900">
              {t('notifications.push.title')}
            </h2>
            <p className="m-0 text-sm text-slate-500">{t('notifications.push.description')}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {state === 'on' && (
            <Button icon={<SendOutlined />} loading={test.isPending} onClick={() => test.mutate()}>
              {t('notifications.push.test')}
            </Button>
          )}
          <Switch
            checked={state === 'on'}
            loading={state === 'checking' || toggle.isPending}
            disabled={state === 'unsupported' || state === 'denied'}
            onChange={(on) => toggle.mutate(on)}
            aria-label={t('notifications.push.title')}
          />
        </div>
      </div>
      {state === 'unsupported' && (
        <Alert className="mt-4" type="info" showIcon title={t('notifications.push.unsupported')} />
      )}
      {state === 'denied' && <Alert className="mt-4" type="warning" showIcon title={t('notifications.push.denied')} />}
    </section>
  );
}
