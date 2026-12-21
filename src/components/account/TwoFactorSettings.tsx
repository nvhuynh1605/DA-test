import { useState } from 'react';
import { CopyOutlined, DownloadOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Input, Modal, QRCode, Skeleton, Tag, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth-context';
import { getErrorMessage } from '../../lib/errors';
import { formatDateTime } from '../../lib/format';
import { accountService } from '../../services/account';

type Dialog =
  | { kind: 'setup'; secret: string; otpauthUri: string }
  | { kind: 'disable' }
  | { kind: 'regenerate' }
  | { kind: 'codes'; codes: string[] }
  | null;

/** Bật / tắt xác thực 2 lớp (app xác thực), xem số mã khôi phục còn lại, tạo lại mã khôi phục */
export function TwoFactorSettings() {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const { user, updateUser } = useAuth();
  const queryClient = useQueryClient();
  const statusKey = ['account', '2fa', user?.id ?? ''];
  const [dialog, setDialog] = useState<Dialog>(null);
  const [code, setCode] = useState('');

  const status = useQuery({ queryKey: statusKey, queryFn: accountService.twoFactor, enabled: Boolean(user) });

  const close = () => {
    setDialog(null);
    setCode('');
  };
  const onError = (error: unknown) => void message.error(getErrorMessage(error, t));
  const refresh = (enabled: boolean) => {
    if (user) updateUser({ ...user, twoFactorEnabled: enabled });
    void queryClient.invalidateQueries({ queryKey: statusKey });
  };

  const setup = useMutation({
    mutationFn: accountService.setupTwoFactor,
    onSuccess: (data) => setDialog({ kind: 'setup', ...data }),
    onError,
  });
  const enable = useMutation({
    mutationFn: () => accountService.enableTwoFactor(code),
    onSuccess: (data) => {
      refresh(true);
      setCode('');
      setDialog({ kind: 'codes', codes: data.recoveryCodes });
      void message.success(t('account.twoFactor.enabled'));
    },
    onError,
  });
  const disable = useMutation({
    mutationFn: () => accountService.disableTwoFactor(code),
    onSuccess: () => {
      refresh(false);
      close();
      void message.success(t('account.twoFactor.disabled'));
    },
    onError,
  });
  const regenerate = useMutation({
    mutationFn: () => accountService.regenerateRecoveryCodes(code),
    onSuccess: (data) => {
      refresh(true);
      setCode('');
      setDialog({ kind: 'codes', codes: data.recoveryCodes });
    },
    onError,
  });

  const copyCodes = (codes: string[]) =>
    void navigator.clipboard
      .writeText(codes.join('\n'))
      .then(() => message.success(t('account.twoFactor.copied')))
      .catch(() => undefined);
  const downloadCodes = (codes: string[]) => {
    const blob = new Blob(
      [`${t('account.twoFactor.fileHeader', { email: user?.email ?? '' })}\n\n${codes.join('\n')}\n`],
      {
        type: 'text/plain',
      },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'dat-recovery-codes.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  const codeInput = (recoveryAllowed: boolean) => (
    <Input
      autoFocus
      size="large"
      value={code}
      onChange={(e) => setCode(e.target.value.toUpperCase())}
      maxLength={recoveryAllowed ? 11 : 6}
      inputMode={recoveryAllowed ? 'text' : 'numeric'}
      autoComplete="one-time-code"
      placeholder={recoveryAllowed ? '123456 / XXXXX-XXXXX' : '123456'}
      aria-label={t('account.twoFactor.codeLabel')}
      className="font-mono tracking-widest"
    />
  );

  const data = status.data;

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6" aria-labelledby="two-factor-title">
      <h2 id="two-factor-title" className="mb-2 flex items-center gap-2 text-lg font-semibold text-slate-900">
        <SafetyCertificateOutlined className="text-slate-500" aria-hidden />
        {t('account.twoFactor.title')}
        {data && (
          <Tag color={data.enabled ? 'green' : 'default'} className="ml-1">
            {data.enabled ? t('account.twoFactor.on') : t('account.twoFactor.off')}
          </Tag>
        )}
      </h2>
      {status.isPending ? (
        <Skeleton active paragraph={{ rows: 2 }} title={false} />
      ) : data?.enabled ? (
        <>
          <p className="mb-1 text-sm text-slate-500">
            {t('account.twoFactor.since', {
              date: data.enabledAt ? formatDateTime(data.enabledAt, i18n.language) : '',
            })}
          </p>
          <p className="mb-4 text-sm text-slate-500" data-testid="recovery-left">
            {t('account.twoFactor.codesLeft', { count: data.recoveryCodesLeft })}
          </p>
          {data.recoveryCodesLeft <= 2 && (
            <Alert type="warning" showIcon className="mb-4" title={t('account.twoFactor.lowCodes')} />
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setDialog({ kind: 'regenerate' })}>{t('account.twoFactor.regenerate')}</Button>
            <Button danger onClick={() => setDialog({ kind: 'disable' })}>
              {t('account.twoFactor.disable')}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500">{t('account.twoFactor.hint')}</p>
          <Button type="primary" loading={setup.isPending} onClick={() => setup.mutate()}>
            {t('account.twoFactor.enable')}
          </Button>
        </>
      )}

      {/* Bật: quét QR + nhập mã đầu tiên */}
      <Modal
        open={dialog?.kind === 'setup'}
        title={t('account.twoFactor.setupTitle')}
        onCancel={close}
        okText={t('account.twoFactor.confirm')}
        okButtonProps={{ disabled: !/^\d{6}$/.test(code), loading: enable.isPending }}
        onOk={() => enable.mutate()}
        destroyOnHidden
      >
        {dialog?.kind === 'setup' && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">{t('account.twoFactor.step1')}</p>
            <div className="flex justify-center">
              <QRCode value={dialog.otpauthUri} size={180} bordered={false} />
            </div>
            <div className="text-sm text-slate-600">
              {t('account.twoFactor.manual')}
              <Typography.Paragraph copyable className="mt-1 mb-0 font-mono text-base" data-testid="totp-secret">
                {dialog.secret}
              </Typography.Paragraph>
            </div>
            <p className="text-sm text-slate-600">{t('account.twoFactor.step2')}</p>
            {codeInput(false)}
          </div>
        )}
      </Modal>

      {/* Tắt / tạo lại mã khôi phục: cần mã hiện tại */}
      <Modal
        open={dialog?.kind === 'disable' || dialog?.kind === 'regenerate'}
        title={
          dialog?.kind === 'disable' ? t('account.twoFactor.disableTitle') : t('account.twoFactor.regenerateTitle')
        }
        onCancel={close}
        okText={dialog?.kind === 'disable' ? t('account.twoFactor.disable') : t('account.twoFactor.regenerate')}
        okButtonProps={{
          danger: dialog?.kind === 'disable',
          disabled: code.replace(/[\s-]/g, '').length < 6,
          loading: disable.isPending || regenerate.isPending,
        }}
        onOk={() => (dialog?.kind === 'disable' ? disable.mutate() : regenerate.mutate())}
        destroyOnHidden
      >
        <p className="text-sm text-slate-600">{t('account.twoFactor.enterCode')}</p>
        {codeInput(true)}
      </Modal>

      {/* Mã khôi phục: chỉ hiện 1 lần */}
      <Modal
        open={dialog?.kind === 'codes'}
        title={t('account.twoFactor.codesTitle')}
        closable={false}
        mask={{ closable: false }}
        footer={
          <Button type="primary" onClick={close}>
            {t('account.twoFactor.saved')}
          </Button>
        }
      >
        {dialog?.kind === 'codes' && (
          <>
            <Alert type="warning" showIcon className="mb-4" title={t('account.twoFactor.codesHint')} />
            <ul className="mb-4 grid grid-cols-2 gap-2 font-mono text-base" data-testid="recovery-codes">
              {dialog.codes.map((c) => (
                <li key={c} className="rounded-lg bg-slate-50 px-3 py-2 text-center">
                  {c}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button icon={<CopyOutlined />} onClick={() => copyCodes(dialog.codes)}>
                {t('account.twoFactor.copy')}
              </Button>
              <Button icon={<DownloadOutlined />} onClick={() => downloadCodes(dialog.codes)}>
                {t('account.twoFactor.download')}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </section>
  );
}
