import { useRef, useState } from 'react';
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  DeleteOutlined,
  LinkOutlined,
  LoadingOutlined,
  PlusOutlined,
  StarOutlined,
} from '@ant-design/icons';
import { App, Button, Input, Space, Tag, Tooltip, Upload } from 'antd';
import { useTranslation } from 'react-i18next';
import { mediaUrl } from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import { adminService } from '../../services/admin';

export const MAX_PRODUCT_IMAGES = 8;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

type ProductImagesFieldProps = {
  /** Do Form.Item truyền vào */
  value?: string[];
  onChange?: (value: string[]) => void;
};

/**
 * Quản lý ảnh sản phẩm: tải ảnh từ máy (nhiều ảnh cùng lúc) hoặc dán link, đổi thứ tự, chọn ảnh chính, xoá.
 * Ảnh đầu tiên là ảnh chính (hiện ở danh sách sản phẩm, giỏ hàng, đơn hàng).
 */
export function ProductImagesField({ value = [], onChange }: ProductImagesFieldProps) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [uploading, setUploading] = useState(0);
  const [link, setLink] = useState('');
  // Luôn nối vào danh sách MỚI NHẤT (người dùng có thể xoá / đổi thứ tự trong lúc đang tải)
  const latest = useRef(value);
  latest.current = value;
  // Chọn nhiều ảnh => tải LẦN LƯỢT theo thứ tự đã chọn (ảnh nhỏ xong trước không chen lên đầu thành ảnh chính)
  const queue = useRef<Promise<void>>(Promise.resolve());

  const update = (next: string[]) => {
    latest.current = next;
    onChange?.(next);
  };

  const remaining = MAX_PRODUCT_IMAGES - value.length - uploading;

  const move = (index: number, to: number) => {
    const next = [...value];
    const [item] = next.splice(index, 1);
    next.splice(to, 0, item);
    update(next);
  };

  const upload = (file: File) => {
    setUploading((n) => n + 1);
    queue.current = queue.current.then(() => uploadOne(file));
  };

  const uploadOne = async (file: File) => {
    try {
      const { url } = await adminService.uploadImage(file);
      if (latest.current.length < MAX_PRODUCT_IMAGES) update([...latest.current, url]);
    } catch (error) {
      void message.error(`${file.name}: ${getErrorMessage(error, t)}`);
    } finally {
      setUploading((n) => n - 1);
    }
  };

  const addLink = () => {
    const url = link.trim();
    if (!/^https?:\/\/\S+$/.test(url)) {
      void message.error(t('admin.products.images.invalidLink'));
      return;
    }
    if (url.length > 255) {
      void message.error(t('admin.products.images.linkTooLong'));
      return;
    }
    if (!value.includes(url)) update([...value, url]);
    setLink('');
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {value.map((url, index) => (
          <div
            key={url}
            className="group relative h-28 w-28 overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
          >
            <img src={mediaUrl(url)} alt="" className="h-full w-full object-cover" />
            {index === 0 && (
              <Tag color="blue" className="absolute top-1 left-1 m-0">
                {t('admin.products.images.main')}
              </Tag>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-center gap-0.5 bg-white/90 py-0.5 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
              <Tooltip title={t('admin.products.images.moveLeft')}>
                <Button
                  size="small"
                  type="text"
                  icon={<ArrowLeftOutlined />}
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                  aria-label={t('admin.products.images.moveLeft')}
                />
              </Tooltip>
              {index > 0 && (
                <Tooltip title={t('admin.products.images.makeMain')}>
                  <Button
                    size="small"
                    type="text"
                    icon={<StarOutlined />}
                    onClick={() => move(index, 0)}
                    aria-label={t('admin.products.images.makeMain')}
                  />
                </Tooltip>
              )}
              <Tooltip title={t('admin.products.images.moveRight')}>
                <Button
                  size="small"
                  type="text"
                  icon={<ArrowRightOutlined />}
                  disabled={index === value.length - 1}
                  onClick={() => move(index, index + 1)}
                  aria-label={t('admin.products.images.moveRight')}
                />
              </Tooltip>
              <Tooltip title={t('common.actions.delete')}>
                <Button
                  size="small"
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => update(value.filter((_, i) => i !== index))}
                  aria-label={t('common.actions.delete')}
                />
              </Tooltip>
            </div>
          </div>
        ))}

        {Array.from({ length: uploading }, (_, i) => (
          <div
            key={`uploading-${i}`}
            className="flex h-28 w-28 items-center justify-center rounded-xl border border-dashed border-slate-300 text-2xl text-brand-500"
          >
            <LoadingOutlined />
          </div>
        ))}

        {remaining > 0 && (
          <Upload
            accept={ACCEPTED_TYPES.join(',')}
            multiple
            showUploadList={false}
            beforeUpload={(file, files) => {
              // Chọn nhiều ảnh hơn số chỗ còn lại => chỉ nhận các ảnh đầu
              if (files.indexOf(file) >= remaining) {
                if (files.indexOf(file) === remaining) {
                  void message.warning(t('admin.products.images.tooMany', { max: MAX_PRODUCT_IMAGES }));
                }
                return Upload.LIST_IGNORE;
              }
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
            customRequest={({ file }) => upload(file as File)}
          >
            <button
              type="button"
              className="flex h-28 w-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-white text-slate-500 transition-colors hover:border-brand-500 hover:text-brand-600"
            >
              <PlusOutlined className="text-lg" />
              <span className="text-xs">{t('admin.products.images.upload')}</span>
            </button>
          </Upload>
        )}
      </div>

      <p className="mt-2 mb-3 text-xs text-slate-500">
        {t('admin.products.images.hint', { count: value.length, max: MAX_PRODUCT_IMAGES })}
      </p>

      {remaining > 0 && (
        <Space.Compact className="w-full">
          <Input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onPressEnter={(e) => {
              e.preventDefault(); // Enter trong ô này không được gửi cả form
              addLink();
            }}
            prefix={<LinkOutlined className="text-slate-400" />}
            placeholder={t('admin.products.images.linkPlaceholder')}
          />
          <Button onClick={addLink} disabled={!link.trim()}>
            {t('admin.products.images.addLink')}
          </Button>
        </Space.Compact>
      )}
    </div>
  );
}
