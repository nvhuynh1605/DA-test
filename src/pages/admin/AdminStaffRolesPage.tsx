import { useState } from 'react';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Checkbox, Form, Input, Modal, Popconfirm, Table, Tag, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { LoadError } from '../../components/ui/LoadError';
import { applyAntdFieldErrors } from '../../lib/antd-form';
import { getErrorMessage } from '../../lib/errors';
import { formatDate } from '../../lib/format';
import { ROUTES } from '../../routes';
import { staffService } from '../../services/staff';
import { PERMISSIONS, type StaffRole, type StaffRolePayload } from '../../types';

const FORM_FIELDS = ['name', 'description', 'permissions'];
const QUERY_KEY = ['admin', 'staff-roles'];

/** Vai trò nhân viên: mỗi vai trò = 1 tập quyền; gán cho tài khoản ở trang Người dùng */
export function AdminStaffRolesPage() {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<StaffRole | 'new' | null>(null);
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: QUERY_KEY, queryFn: staffService.roles });

  const remove = useMutation({
    mutationFn: staffService.deleteRole,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      void message.success(t('admin.staffRoles.deleted'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.staffRoles')}</h1>
          <p className="mt-1 text-slate-500">
            {t('admin.staffRoles.intro')} <Link to={ROUTES.adminUsers}>{t('admin.staffRoles.assignLink')}</Link>
          </p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>
          {t('admin.staffRoles.add')}
        </Button>
      </div>

      <Table<StaffRole>
        rowKey="id"
        loading={isPending}
        dataSource={data}
        pagination={false}
        scroll={{ x: 760 }}
        columns={[
          {
            title: t('admin.staffRoles.name'),
            key: 'name',
            width: 240,
            render: (_, r) => (
              <>
                <p className="font-medium">{r.name}</p>
                {r.description && <p className="text-xs text-slate-500">{r.description}</p>}
              </>
            ),
          },
          {
            title: t('admin.staffRoles.permissionsLabel'),
            key: 'permissions',
            render: (_, r) => (
              <div className="flex flex-wrap gap-1">
                {r.permissions.map((p) => (
                  <Tag key={p}>{t(`admin.staffRoles.permissions.${p}.label`)}</Tag>
                ))}
              </div>
            ),
          },
          {
            title: t('admin.staffRoles.members'),
            dataIndex: 'members',
            align: 'right',
            width: 110,
          },
          {
            title: t('admin.staffRoles.updatedAt'),
            dataIndex: 'updatedAt',
            width: 130,
            render: (v: string) => formatDate(v, i18n.language),
          },
          {
            title: t('admin.actions'),
            key: 'actions',
            width: 110,
            render: (_, r) => (
              <div className="flex gap-1">
                <Button
                  type="text"
                  icon={<EditOutlined />}
                  onClick={() => setEditing(r)}
                  aria-label={`${t('common.actions.edit')} ${r.name}`}
                />
                {r.members > 0 ? (
                  // Còn người dùng => backend từ chối xoá; báo trước thay vì để bấm rồi lỗi
                  <Tooltip title={t('admin.staffRoles.inUse', { count: r.members })}>
                    <Button
                      type="text"
                      danger
                      disabled
                      icon={<DeleteOutlined />}
                      aria-label={`${t('common.actions.delete')} ${r.name}`}
                    />
                  </Tooltip>
                ) : (
                  <Popconfirm
                    title={t('admin.staffRoles.deleteConfirm', { name: r.name })}
                    onConfirm={() => remove.mutateAsync(r.id).catch(() => undefined)}
                    okButtonProps={{ danger: true }}
                    okText={t('common.actions.delete')}
                    cancelText={t('common.actions.cancel')}
                  >
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      aria-label={`${t('common.actions.delete')} ${r.name}`}
                    />
                  </Popconfirm>
                )}
              </div>
            ),
          },
        ]}
      />

      {editing && (
        <StaffRoleFormModal
          role={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
            void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function StaffRoleFormModal({
  role,
  onClose,
  onSaved,
}: {
  role: StaffRole | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm<StaffRolePayload>();

  const save = useMutation({
    mutationFn: (values: StaffRolePayload) =>
      role ? staffService.updateRole(role.id, values) : staffService.createRole(values),
  });

  const onFinish = async (values: StaffRolePayload) => {
    try {
      await save.mutateAsync(values);
      void message.success(t('admin.staffRoles.saved'));
      onSaved();
    } catch (error) {
      if (!applyAntdFieldErrors(form, error, FORM_FIELDS)) void message.error(getErrorMessage(error, t));
    }
  };

  return (
    <Modal
      open
      width={640}
      title={role ? t('admin.staffRoles.edit') : t('admin.staffRoles.add')}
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
          role
            ? { name: role.name, description: role.description ?? undefined, permissions: role.permissions }
            : { permissions: [] }
        }
      >
        <Form.Item
          name="name"
          label={t('admin.staffRoles.name')}
          rules={[{ required: true, whitespace: true, max: 60 }]}
        >
          <Input placeholder={t('admin.staffRoles.namePlaceholder')} />
        </Form.Item>
        <Form.Item name="description" label={t('admin.staffRoles.description')} rules={[{ max: 255 }]}>
          <Input />
        </Form.Item>
        <Form.Item
          name="permissions"
          label={t('admin.staffRoles.permissionsLabel')}
          rules={[{ required: true, type: 'array', min: 1, message: t('admin.staffRoles.permissionsRequired') }]}
        >
          <Checkbox.Group className="grid gap-3 sm:grid-cols-2">
            {PERMISSIONS.map((p) => (
              <Checkbox key={p} value={p} className="items-start">
                <span className="font-medium">{t(`admin.staffRoles.permissions.${p}.label`)}</span>
                <span className="block text-xs text-slate-500">
                  {t(`admin.staffRoles.permissions.${p}.description`)}
                </span>
              </Checkbox>
            ))}
          </Checkbox.Group>
        </Form.Item>
        {role && role.members > 0 && (
          <Alert type="info" showIcon title={t('admin.staffRoles.appliesNow', { count: role.members })} />
        )}
        <p className="mt-3 text-xs text-slate-500">{t('admin.staffRoles.adminOnlyNote')}</p>
      </Form>
    </Modal>
  );
}
