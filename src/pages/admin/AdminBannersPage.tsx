import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DeleteOutlined,
  EditOutlined,
  LinkOutlined,
  LoadingOutlined,
  PlusOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  App,
  Button,
  DatePicker,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Radio,
  Segmented,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
  Upload,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { BannerSlide } from '../../components/home/HomeBanners';
import { LoadError } from '../../components/ui/LoadError';
import { applyAntdFieldErrors } from '../../lib/antd-form';
import { mediaUrl } from '../../lib/api';
import { BANNER_ASPECT } from '../../lib/banners';
import { cn } from '../../lib/cn';
import { getErrorMessage } from '../../lib/errors';
import { formatDateTime } from '../../lib/format';
import { queryKeys } from '../../lib/query';
import { adminService } from '../../services/admin';
import type { AdminBanner, BannerPayload, BannerPlacement, BannerStatus, BannerTextStyle } from '../../types';

const PLACEMENTS: BannerPlacement[] = ['HERO', 'HOME_MIDDLE'];
const STATUS_COLOR: Record<BannerStatus, string> = {
  LIVE: 'green',
  SCHEDULED: 'blue',
  HIDDEN: 'default',
  EXPIRED: 'orange',
};
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
/** Độ rộng thật của banner trên trang chủ (màn hình rộng) — xem trước dựng đúng cỡ này rồi thu nhỏ */
const PREVIEW_WIDTH: Record<BannerPlacement, number> = { HERO: 1216, HOME_MIDDLE: 596 };
const LINK_PATTERN = /^(\/(?![/\\])[^\s\\]*|https?:\/\/\S+)$/;

type FormValues = {
  placement: BannerPlacement;
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  mobileImageUrl?: string | null;
  linkUrl?: string;
  buttonText?: string;
  textStyle: BannerTextStyle;
  active: boolean;
  period?: [Dayjs | null, Dayjs | null] | null;
};

const toPayload = (v: FormValues): BannerPayload => ({
  placement: v.placement,
  title: v.title.trim(),
  subtitle: v.subtitle?.trim() || null,
  imageUrl: v.imageUrl ?? '',
  mobileImageUrl: v.mobileImageUrl || null,
  linkUrl: v.linkUrl?.trim() || null,
  buttonText: v.buttonText?.trim() || null,
  textStyle: v.textStyle,
  active: v.active,
  startsAt: v.period?.[0]?.toISOString() ?? null,
  endsAt: v.period?.[1]?.toISOString() ?? null,
});

const fromBanner = (b: AdminBanner): BannerPayload => ({
  placement: b.placement,
  title: b.title,
  subtitle: b.subtitle ?? null,
  imageUrl: b.imageUrl,
  mobileImageUrl: b.mobileImageUrl ?? null,
  linkUrl: b.linkUrl ?? null,
  buttonText: b.buttonText ?? null,
  textStyle: b.textStyle,
  active: b.active,
  startsAt: b.startsAt,
  endsAt: b.endsAt,
});

export function AdminBannersPage() {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [placement, setPlacement] = useState<BannerPlacement>('HERO');
  const [editing, setEditing] = useState<AdminBanner | 'new' | null>(null);

  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'banners'],
    queryFn: adminService.banners,
  });
  const rows = (data ?? []).filter((b) => b.placement === placement);

  const afterChange = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.banners }); // trang chủ
  };
  const onError = (err: unknown) => {
    void message.error(getErrorMessage(err, t));
    afterChange();
  };

  const reorder = useMutation({
    mutationFn: (ids: string[]) => adminService.reorderBanners(placement, ids),
    onSuccess: afterChange,
    onError,
  });
  const toggle = useMutation({
    mutationFn: (b: AdminBanner) => adminService.updateBanner(b.id, { ...fromBanner(b), active: !b.active }),
    onSuccess: afterChange,
    onError,
  });
  const remove = useMutation({
    mutationFn: adminService.deleteBanner,
    onSuccess: () => {
      afterChange();
      void message.success(t('admin.banners.deleted'));
    },
    onError,
  });

  const move = (index: number, to: number) => {
    const ids = rows.map((b) => b.id);
    const [id] = ids.splice(index, 1);
    ids.splice(to, 0, id);
    reorder.mutate(ids);
  };

  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.banners')}</h1>
          <p className="m-0 text-sm text-slate-500">{t('admin.banners.description')}</p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>
          {t('admin.banners.add')}
        </Button>
      </div>

      <Segmented<BannerPlacement>
        value={placement}
        onChange={setPlacement}
        options={PLACEMENTS.map((p) => ({
          value: p,
          label: `${t(`admin.banners.placement.${p}`)} (${(data ?? []).filter((b) => b.placement === p).length})`,
        }))}
      />
      <p className="m-0 text-sm text-slate-500">{t(`admin.banners.placementHint.${placement}`)}</p>

      <Table<AdminBanner>
        rowKey="id"
        loading={isFetching || reorder.isPending}
        dataSource={rows}
        pagination={false}
        scroll={{ x: 960 }}
        locale={{ emptyText: <Empty description={t(`admin.banners.empty.${placement}`)} /> }}
        columns={[
          {
            title: t('admin.banners.order'),
            key: 'order',
            width: 90,
            render: (_, b, index) => (
              <Space.Compact>
                <Tooltip title={t('admin.banners.moveUp')}>
                  <Button
                    size="small"
                    icon={<ArrowUpOutlined />}
                    disabled={index === 0 || reorder.isPending}
                    onClick={() => move(index, index - 1)}
                    aria-label={`${t('admin.banners.moveUp')}: ${b.title}`}
                  />
                </Tooltip>
                <Tooltip title={t('admin.banners.moveDown')}>
                  <Button
                    size="small"
                    icon={<ArrowDownOutlined />}
                    disabled={index === rows.length - 1 || reorder.isPending}
                    onClick={() => move(index, index + 1)}
                    aria-label={`${t('admin.banners.moveDown')}: ${b.title}`}
                  />
                </Tooltip>
              </Space.Compact>
            ),
          },
          {
            title: t('admin.banners.image'),
            key: 'image',
            width: 150,
            render: (_, b) => (
              <img
                src={mediaUrl(b.imageUrl)}
                alt=""
                className="h-14 w-32 rounded-lg border border-slate-200 bg-slate-50 object-cover"
              />
            ),
          },
          {
            title: t('admin.banners.content'),
            key: 'content',
            render: (_, b) => (
              <div className="min-w-0">
                <div className="font-semibold text-slate-900">{b.title}</div>
                {b.subtitle && <div className="line-clamp-1 text-sm text-slate-500">{b.subtitle}</div>}
                {b.linkUrl && (
                  <div className="mt-0.5 truncate text-xs text-slate-500">
                    <LinkOutlined /> {b.linkUrl}
                  </div>
                )}
              </div>
            ),
          },
          {
            title: t('admin.banners.schedule'),
            key: 'schedule',
            width: 170,
            render: (_, b) =>
              b.startsAt || b.endsAt ? (
                <div className="text-sm whitespace-nowrap text-slate-600">
                  <div>{b.startsAt ? formatDateTime(b.startsAt, i18n.language) : t('admin.banners.now')}</div>
                  <div>→ {b.endsAt ? formatDateTime(b.endsAt, i18n.language) : t('admin.banners.noEnd')}</div>
                </div>
              ) : (
                <span className="text-sm text-slate-500">{t('admin.banners.always')}</span>
              ),
          },
          {
            title: t('admin.banners.statusLabel'),
            key: 'status',
            width: 120,
            render: (_, b) => <Tag color={STATUS_COLOR[b.status]}>{t(`admin.banners.status.${b.status}`)}</Tag>,
          },
          {
            title: t('admin.banners.clicks'),
            dataIndex: 'clicks',
            width: 90,
            align: 'right',
            render: (n: number) => n.toLocaleString(i18n.language),
          },
          {
            title: t('admin.banners.active'),
            key: 'active',
            width: 80,
            render: (_, b) => (
              <Switch
                size="small"
                checked={b.active}
                loading={toggle.isPending && toggle.variables?.id === b.id}
                onChange={() => toggle.mutate(b)}
                aria-label={`${t('admin.banners.active')}: ${b.title}`}
              />
            ),
          },
          {
            title: t('admin.actions'),
            key: 'actions',
            width: 100,
            fixed: 'right',
            render: (_, b) => (
              <Space>
                <Tooltip title={t('common.actions.edit')}>
                  <Button
                    type="text"
                    icon={<EditOutlined />}
                    onClick={() => setEditing(b)}
                    aria-label={`${t('common.actions.edit')}: ${b.title}`}
                  />
                </Tooltip>
                <Popconfirm
                  title={t('admin.banners.confirmDelete')}
                  okText={t('common.actions.delete')}
                  cancelText={t('common.actions.cancel')}
                  okButtonProps={{ danger: true }}
                  onConfirm={() => remove.mutate(b.id)}
                >
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label={`${t('common.actions.delete')}: ${b.title}`}
                  />
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />

      {editing && (
        <BannerFormModal
          banner={editing === 'new' ? null : editing}
          defaultPlacement={placement}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null);
            setPlacement(saved.placement);
            afterChange();
          }}
        />
      )}
    </div>
  );
}

function BannerFormModal({
  banner,
  defaultPlacement,
  onClose,
  onSaved,
}: {
  banner: AdminBanner | null;
  defaultPlacement: BannerPlacement;
  onClose: () => void;
  onSaved: (banner: AdminBanner) => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm<FormValues>();
  const values = Form.useWatch([], form) as Partial<FormValues> | undefined;

  const save = useMutation({
    mutationFn: (payload: BannerPayload) =>
      banner ? adminService.updateBanner(banner.id, payload) : adminService.createBanner(payload),
  });

  const onFinish = async (v: FormValues) => {
    try {
      const saved = await save.mutateAsync(toPayload(v));
      void message.success(t('admin.banners.saved'));
      onSaved(saved);
    } catch (error) {
      if (
        !applyAntdFieldErrors(form, error, ['title', 'subtitle', 'imageUrl', 'mobileImageUrl', 'linkUrl', 'buttonText'])
      ) {
        void message.error(getErrorMessage(error, t));
      }
    }
  };

  const placement = values?.placement ?? banner?.placement ?? defaultPlacement;
  const textStyle = values?.textStyle ?? 'LIGHT';
  const linkUrl = values?.linkUrl?.trim();

  return (
    <Modal
      open
      width={980}
      title={banner ? t('admin.banners.edit') : t('admin.banners.add')}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={t('common.actions.save')}
      cancelText={t('common.actions.cancel')}
      confirmLoading={save.isPending}
      destroyOnHidden
    >
      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          initialValues={
            banner
              ? {
                  ...banner,
                  subtitle: banner.subtitle ?? undefined,
                  linkUrl: banner.linkUrl ?? undefined,
                  buttonText: banner.buttonText ?? undefined,
                  period:
                    banner.startsAt || banner.endsAt
                      ? [banner.startsAt ? dayjs(banner.startsAt) : null, banner.endsAt ? dayjs(banner.endsAt) : null]
                      : null,
                }
              : { placement: defaultPlacement, textStyle: 'LIGHT', active: true }
          }
        >
          <Form.Item name="placement" label={t('admin.banners.placementLabel')}>
            <Radio.Group
              optionType="button"
              options={PLACEMENTS.map((p) => ({ value: p, label: t(`admin.banners.placement.${p}`) }))}
            />
          </Form.Item>

          <Form.Item
            name="imageUrl"
            label={t('admin.banners.image')}
            extra={t(`admin.banners.imageHint.${placement}`)}
            rules={[{ required: true, message: t('admin.banners.imageRequired') }]}
          >
            <BannerImageField label={t('admin.banners.image')} />
          </Form.Item>
          {placement === 'HERO' && (
            <Form.Item
              name="mobileImageUrl"
              label={t('admin.banners.mobileImage')}
              extra={t('admin.banners.mobileImageHint')}
            >
              <BannerImageField label={t('admin.banners.mobileImage')} />
            </Form.Item>
          )}

          <Form.Item
            name="title"
            label={t('admin.banners.title')}
            extra={textStyle === 'NONE' ? t('admin.banners.titleAltHint') : undefined}
            rules={[{ required: true, whitespace: true, message: t('admin.banners.titleRequired') }, { max: 120 }]}
          >
            <Input maxLength={120} showCount />
          </Form.Item>
          <Form.Item name="subtitle" label={t('admin.banners.subtitle')} rules={[{ max: 255 }]}>
            <Input.TextArea rows={2} maxLength={255} showCount disabled={textStyle === 'NONE'} />
          </Form.Item>
          <Form.Item name="textStyle" label={t('admin.banners.textStyle')}>
            <Radio.Group
              options={(['LIGHT', 'DARK', 'NONE'] as const).map((s) => ({
                value: s,
                label: t(`admin.banners.textStyles.${s}`),
              }))}
            />
          </Form.Item>

          <div className="grid gap-x-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Form.Item
              name="linkUrl"
              label={t('admin.banners.link')}
              extra={t('admin.banners.linkHint')}
              rules={[{ pattern: LINK_PATTERN, message: t('admin.banners.linkInvalid') }, { max: 500 }]}
            >
              <Input prefix={<LinkOutlined className="text-slate-400" />} placeholder="/products?category=..." />
            </Form.Item>
            <Form.Item name="buttonText" label={t('admin.banners.buttonText')} rules={[{ max: 40 }]}>
              <Input
                maxLength={40}
                placeholder={t('admin.banners.buttonPlaceholder')}
                disabled={!linkUrl || textStyle === 'NONE'}
              />
            </Form.Item>
          </div>

          <div className="grid gap-x-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <Form.Item name="period" label={t('admin.banners.schedule')} extra={t('admin.banners.scheduleHint')}>
              <DatePicker.RangePicker
                showTime={{ format: 'HH:mm' }}
                format="DD/MM/YYYY HH:mm"
                className="w-full"
                allowEmpty={[true, true]}
                placeholder={[t('admin.banners.now'), t('admin.banners.noEnd')]}
              />
            </Form.Item>
            <Form.Item name="active" label={t('admin.banners.active')} valuePropName="checked">
              <Switch />
            </Form.Item>
          </div>
        </Form>

        <div className="lg:sticky lg:top-0 lg:self-start">
          <p className="mb-2 text-sm font-medium text-slate-700">{t('admin.banners.preview')}</p>
          {values?.imageUrl ? (
            <ScaledPreview width={PREVIEW_WIDTH[placement]}>
              <BannerSlide
                preview
                placement={placement}
                banner={{
                  title: values.title?.trim() || t('admin.banners.title'),
                  subtitle: values.subtitle?.trim(),
                  imageUrl: values.imageUrl,
                  mobileImageUrl: values.mobileImageUrl,
                  linkUrl,
                  buttonText: values.buttonText?.trim(),
                  textStyle,
                }}
              />
            </ScaledPreview>
          ) : (
            <div
              className={cn(
                'flex items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-sm text-slate-500',
                BANNER_ASPECT[placement],
              )}
            >
              {t('admin.banners.previewEmpty')}
            </div>
          )}
          <p className="mt-2 text-xs text-slate-500">{t('admin.banners.previewHint')}</p>
        </div>
      </div>
    </Modal>
  );
}

/** 1 ảnh banner: tải từ máy hoặc dán link https://; Form.Item truyền value / onChange */
function BannerImageField({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string | null;
  onChange?: (value: string | null) => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [uploading, setUploading] = useState(false);
  const [link, setLink] = useState('');

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const { url } = await adminService.uploadBannerImage(file);
      onChange?.(url);
    } catch (error) {
      void message.error(`${file.name}: ${getErrorMessage(error, t)}`);
    } finally {
      setUploading(false);
    }
  };

  const addLink = () => {
    const url = link.trim();
    if (!/^https:\/\/\S+$/.test(url) || url.length > 500) {
      void message.error(t('admin.banners.imageLinkInvalid'));
      return;
    }
    onChange?.(url);
    setLink('');
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        {value && (
          <img
            src={mediaUrl(value)}
            alt=""
            className="h-16 w-36 rounded-lg border border-slate-200 bg-slate-50 object-cover"
          />
        )}
        <Upload
          accept={ACCEPTED_TYPES.join(',')}
          showUploadList={false}
          beforeUpload={(file) => {
            if (!ACCEPTED_TYPES.includes(file.type)) {
              void message.error(`${file.name}: ${t('admin.products.images.wrongType')}`);
              return Upload.LIST_IGNORE;
            }
            if (file.size > MAX_FILE_SIZE) {
              void message.error(`${file.name}: ${t('admin.products.images.tooLarge')}`);
              return Upload.LIST_IGNORE;
            }
            return true;
          }}
          customRequest={({ file }) => void upload(file as File)}
        >
          <Button icon={uploading ? <LoadingOutlined /> : <UploadOutlined />} disabled={uploading}>
            {value ? t('admin.banners.replaceImage') : t('admin.banners.uploadImage')}
          </Button>
        </Upload>
        {value && (
          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => onChange?.(null)}>
            {t('admin.banners.removeImage')}
          </Button>
        )}
      </div>
      <Space.Compact className="w-full">
        <Input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onPressEnter={(e) => {
            e.preventDefault();
            addLink();
          }}
          aria-label={`${label}: ${t('admin.banners.imageLink')}`}
          prefix={<LinkOutlined className="text-slate-400" />}
          placeholder={t('admin.banners.imageLink')}
        />
        <Button onClick={addLink} disabled={!link.trim()}>
          {t('admin.products.images.addLink')}
        </Button>
      </Space.Compact>
    </div>
  );
}

/** Dựng nội dung ở độ rộng cố định rồi thu nhỏ cho vừa khung (giữ đúng bố cục, cỡ chữ như trên trang chủ) */
function ScaledPreview({ width, children }: { width: number; children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ scale: 0, height: 0 });

  useLayoutEffect(() => {
    const measure = () => {
      if (!outer.current || !inner.current) return;
      const scale = outer.current.clientWidth / width;
      setSize({ scale, height: inner.current.offsetHeight * scale });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (outer.current) observer.observe(outer.current);
    if (inner.current) observer.observe(inner.current);
    return () => observer.disconnect();
  }, [width]);

  return (
    <div ref={outer} className="overflow-hidden" style={{ height: size.height || undefined }}>
      <div
        ref={inner}
        style={{
          width,
          transform: `scale(${size.scale})`,
          transformOrigin: 'top left',
          visibility: size.scale ? 'visible' : 'hidden',
        }}
      >
        {children}
      </div>
    </div>
  );
}
