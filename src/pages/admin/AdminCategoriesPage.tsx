import { useState } from 'react';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Table } from 'antd';
import { useTranslation } from 'react-i18next';
import { LoadError } from '../../components/ui/LoadError';
import { applyAntdFieldErrors } from '../../lib/antd-form';
import { getErrorMessage } from '../../lib/errors';
import { adminService } from '../../services/admin';
import type { AdminCategory, AdminCategoryPayload } from '../../types';

const FORM_FIELDS = ['name', 'slug', 'icon', 'sortOrder'];

export function AdminCategoriesPage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null);
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: adminService.categories,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin'] });
    void queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const remove = useMutation({
    mutationFn: adminService.deleteCategory,
    onSuccess: () => {
      invalidate();
      void message.success(t('admin.categories.deleted'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.categories')}</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>
          {t('admin.categories.add')}
        </Button>
      </div>

      <Table<AdminCategory>
        rowKey="id"
        loading={isPending}
        dataSource={data}
        pagination={false}
        scroll={{ x: 600 }}
        columns={[
          {
            title: t('admin.categories.name'),
            key: 'name',
            render: (_, c) => (
              <span className="font-medium">
                <span aria-hidden className="mr-2 text-xl">
                  {c.icon}
                </span>
                {c.name}
              </span>
            ),
          },
          {
            title: t('admin.categories.slug'),
            dataIndex: 'slug',
            render: (s: string) => <code className="text-slate-500">{s}</code>,
          },
          { title: t('admin.categories.sortOrder'), dataIndex: 'sortOrder', align: 'right', width: 100 },
          { title: t('admin.categories.productCount'), dataIndex: 'productCount', align: 'right', width: 120 },
          {
            title: t('admin.actions'),
            key: 'actions',
            width: 110,
            render: (_, c) => (
              <div className="flex gap-1">
                <Button
                  type="text"
                  icon={<EditOutlined />}
                  onClick={() => setEditing(c)}
                  aria-label={`${t('common.actions.edit')} ${c.name}`}
                />
                <Popconfirm
                  title={t('admin.categories.deleteConfirm')}
                  onConfirm={() => remove.mutateAsync(c.id).catch(() => undefined)}
                  okButtonProps={{ danger: true }}
                  okText={t('common.actions.delete')}
                  cancelText={t('common.actions.cancel')}
                >
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label={`${t('common.actions.delete')} ${c.name}`}
                  />
                </Popconfirm>
              </div>
            ),
          },
        ]}
      />

      {editing && (
        <CategoryFormModal
          category={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            invalidate();
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function CategoryFormModal({
  category,
  onClose,
  onSaved,
}: {
  category: AdminCategory | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm<AdminCategoryPayload>();

  const save = useMutation({
    mutationFn: (values: AdminCategoryPayload) =>
      category ? adminService.updateCategory(category.id, values) : adminService.createCategory(values),
  });

  const onFinish = async (values: AdminCategoryPayload) => {
    try {
      await save.mutateAsync(values);
      void message.success(t('admin.categories.saved'));
      onSaved();
    } catch (error) {
      if (!applyAntdFieldErrors(form, error, FORM_FIELDS)) void message.error(getErrorMessage(error, t));
    }
  };

  return (
    <Modal
      open
      title={category ? t('admin.categories.edit') : t('admin.categories.add')}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={t('common.actions.save')}
      cancelText={t('common.actions.cancel')}
      confirmLoading={save.isPending}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        requiredMark="optional"
        className="mt-4"
        onFinish={onFinish}
        initialValues={
          category
            ? {
                name: category.name,
                slug: category.slug,
                icon: category.icon ?? undefined,
                sortOrder: category.sortOrder,
              }
            : { sortOrder: 0 }
        }
      >
        <Form.Item
          name="name"
          label={t('admin.categories.name')}
          rules={[{ required: true, whitespace: true, max: 100 }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          name="slug"
          label={t('admin.categories.slug')}
          extra={t('admin.products.slugHint')}
          rules={[{ pattern: /^[a-z0-9]+(-[a-z0-9]+)*$/, message: t('admin.products.slugHint') }]}
        >
          <Input />
        </Form.Item>
        <div className="grid grid-cols-2 gap-4">
          <Form.Item name="icon" label={t('admin.categories.icon')} rules={[{ max: 255 }]}>
            <Input placeholder="👕" />
          </Form.Item>
          <Form.Item name="sortOrder" label={t('admin.categories.sortOrder')}>
            <InputNumber className="w-full" />
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
}
