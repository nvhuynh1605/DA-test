import { useState } from 'react';
import { DownloadOutlined, FileExcelOutlined, InboxOutlined } from '@ant-design/icons';
import { useMutation } from '@tanstack/react-query';
import { Alert, App, Button, Drawer, Segmented, Table, Tag, Upload } from 'antd';
import { useTranslation } from 'react-i18next';
import { getErrorMessage } from '../../lib/errors';
import { adminService } from '../../services/admin';
import type { ProductImportAction, ProductImportResult, ProductImportRow } from '../../types';

const ACTION_COLOR: Record<ProductImportAction, string> = {
  CREATE: 'green',
  UPDATE: 'blue',
  UNCHANGED: 'default',
  ERROR: 'red',
};

type RowFilter = 'all' | 'errors' | 'changes';

/**
 * Nhập sản phẩm từ Excel: tải file mẫu / xuất danh sách hiện có → chọn file → xem trước từng dòng → nhập.
 * Nhập là "tất cả hoặc không": còn dòng lỗi thì nút Nhập bị khoá (backend cũng tự kiểm tra lại).
 */
export function ProductImportDrawer({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ProductImportResult | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [filter, setFilter] = useState<RowFilter>('all');
  const [downloading, setDownloading] = useState<'template' | 'export' | null>(null);

  const reset = () => {
    setFile(null);
    setResult(null);
    setFileError(null);
    setFilter('all');
  };

  const preview = useMutation({
    mutationFn: (picked: File) => adminService.importProducts(picked, true),
    onSuccess: (data) => {
      setResult(data);
      setFilter(data.errors > 0 ? 'errors' : 'all');
    },
    onError: (error) => setFileError(getErrorMessage(error, t)),
  });

  const apply = useMutation({
    mutationFn: () => adminService.importProducts(file!, false),
    onSuccess: (data) => {
      if (!data.applied) {
        // Dữ liệu đã đổi kể từ lúc xem trước (vd: ai đó vừa sửa) => hiện lỗi mới
        setResult(data);
        setFilter('errors');
        return;
      }
      void message.success(t('admin.products.import.done', { created: data.created, updated: data.updated }));
      onImported();
      reset();
      onClose();
    },
    onError: (error) => void message.error(getErrorMessage(error, t)),
  });

  const download = async (kind: 'template' | 'export') => {
    setDownloading(kind);
    try {
      await (kind === 'template' ? adminService.productImportTemplate() : adminService.exportProducts({}));
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    } finally {
      setDownloading(null);
    }
  };

  const rows = (result?.rows ?? []).filter((r) =>
    filter === 'errors' ? r.action === 'ERROR' : filter === 'changes' ? r.action !== 'UNCHANGED' : true,
  );
  const toApply = result ? result.created + result.updated : 0;

  return (
    <Drawer
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title={t('admin.products.import.title')}
      size={result ? 960 : 560}
      destroyOnHidden
      footer={
        result && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button onClick={reset}>{t('admin.products.import.chooseAnother')}</Button>
            <Button
              type="primary"
              loading={apply.isPending}
              disabled={result.errors > 0 || toApply === 0}
              onClick={() => apply.mutate()}
            >
              {t('admin.products.import.apply', { count: toApply })}
            </Button>
          </div>
        )
      }
    >
      {!result ? (
        <div className="space-y-4">
          <ol className="list-decimal space-y-1 pl-5 text-slate-600">
            <li>{t('admin.products.import.step1')}</li>
            <li>{t('admin.products.import.step2')}</li>
            <li>{t('admin.products.import.step3')}</li>
          </ol>
          <div className="flex flex-wrap gap-2">
            <Button
              icon={<DownloadOutlined />}
              loading={downloading === 'template'}
              onClick={() => void download('template')}
            >
              {t('admin.products.import.template')}
            </Button>
            <Button
              icon={<FileExcelOutlined />}
              loading={downloading === 'export'}
              onClick={() => void download('export')}
            >
              {t('admin.products.import.exportCurrent')}
            </Button>
          </div>
          <Upload.Dragger
            accept=".xlsx"
            maxCount={1}
            showUploadList={false}
            disabled={preview.isPending}
            beforeUpload={(picked) => {
              setFile(picked);
              setFileError(null);
              preview.mutate(picked);
              return false; // tự gửi qua API, không để antd upload
            }}
          >
            <p className="ant-upload-drag-icon">
              <InboxOutlined />
            </p>
            <p className="ant-upload-text">
              {preview.isPending ? t('admin.products.import.reading') : t('admin.products.import.drop')}
            </p>
            <p className="ant-upload-hint">{t('admin.products.import.hint')}</p>
          </Upload.Dragger>
          {fileError && <Alert type="error" showIcon title={fileError} />}
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-slate-600">
            <FileExcelOutlined className="mr-1 text-green-600" />
            {file?.name}
          </p>
          <div className="flex flex-wrap gap-2" aria-live="polite">
            <Tag color="green">{t('admin.products.import.summary.CREATE', { count: result.created })}</Tag>
            <Tag color="blue">{t('admin.products.import.summary.UPDATE', { count: result.updated })}</Tag>
            <Tag>{t('admin.products.import.summary.UNCHANGED', { count: result.unchanged })}</Tag>
            {result.errors > 0 && (
              <Tag color="red">{t('admin.products.import.summary.ERROR', { count: result.errors })}</Tag>
            )}
          </div>
          {result.errors > 0 ? (
            <Alert type="error" showIcon title={t('admin.products.import.hasErrors', { count: result.errors })} />
          ) : toApply === 0 ? (
            <Alert type="info" showIcon title={t('admin.products.import.nothing')} />
          ) : (
            <Alert type="success" showIcon title={t('admin.products.import.ready', { count: toApply })} />
          )}
          <Segmented<RowFilter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: t('admin.products.import.filter.all', { count: result.total }) },
              { value: 'changes', label: t('admin.products.import.filter.changes', { count: toApply }) },
              { value: 'errors', label: t('admin.products.import.filter.errors', { count: result.errors }) },
            ]}
          />
          <Table<ProductImportRow>
            rowKey="row"
            size="small"
            dataSource={rows}
            pagination={{ pageSize: 50, hideOnSinglePage: true, showSizeChanger: false }}
            scroll={{ x: 760 }}
            rowClassName={(r) => (r.action === 'ERROR' ? 'bg-red-50' : '')}
            columns={[
              { title: t('admin.products.import.row'), dataIndex: 'row', width: 70 },
              {
                title: t('admin.products.import.action'),
                dataIndex: 'action',
                width: 120,
                render: (action: ProductImportAction) => (
                  <Tag color={ACTION_COLOR[action]}>{t(`admin.products.import.actions.${action}`)}</Tag>
                ),
              },
              {
                title: t('admin.products.import.product'),
                key: 'product',
                width: 260,
                render: (_, r) => (
                  <>
                    <p className="font-medium">{r.name ?? '—'}</p>
                    {r.slug && <code className="text-xs text-slate-500">{r.slug}</code>}
                  </>
                ),
              },
              {
                title: t('admin.products.import.details'),
                key: 'details',
                render: (_, r) => (
                  <ul className="space-y-0.5 text-sm">
                    {r.errors.map((e) => (
                      <li key={`e-${e}`} className="text-red-600">
                        {e}
                      </li>
                    ))}
                    {r.warnings.map((w) => (
                      <li key={`w-${w}`} className="text-amber-700">
                        {w}
                      </li>
                    ))}
                    {r.changes.map((c) => (
                      <li key={`c-${c}`} className="text-slate-600">
                        {c}
                      </li>
                    ))}
                  </ul>
                ),
              },
            ]}
          />
        </div>
      )}
    </Drawer>
  );
}
