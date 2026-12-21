import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SafetyCertificateOutlined } from '@ant-design/icons';
import { Alert, App, Button, Input, Modal, Popconfirm, Radio, Select, Table, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { LoadError } from '../../components/ui/LoadError';
import { useAuth } from '../../contexts/auth-context';
import { getErrorMessage } from '../../lib/errors';
import { formatDate } from '../../lib/format';
import { adminService } from '../../services/admin';
import { staffService } from '../../services/staff';
import type { AdminUser, Role } from '../../types';

const ROLES: Role[] = ['USER', 'STAFF', 'ADMIN'];
const ROLE_COLOR: Record<Role, string> = { USER: 'default', STAFF: 'blue', ADMIN: 'purple' };

const PAGE_SIZE = 20;

export function AdminUsersPage() {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const { user: me } = useAuth();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<{ q?: string; role?: Role; page: number }>({ page: 1 });

  const params = { ...filters, size: PAGE_SIZE };
  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: () => adminService.users(params),
    placeholderData: keepPreviousData,
  });

  // Hộp thoại đổi quyền
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [role, setRole] = useState<Role>('USER');
  const [staffRoleId, setStaffRoleId] = useState<string | undefined>();
  const openEditor = (u: AdminUser) => {
    setEditing(u);
    setRole(u.role);
    setStaffRoleId(u.staffRoleId ?? undefined);
  };
  const { data: staffRoles = [], isPending: rolesLoading } = useQuery({
    queryKey: ['admin', 'staff-roles'],
    queryFn: staffService.roles,
    enabled: editing != null,
  });
  const pickedRole = staffRoles.find((r) => r.id === staffRoleId);

  const changeRole = useMutation({
    mutationFn: () => adminService.changeRole(editing!.id, role, staffRoleId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'staff-roles'] });
      void message.success(t('admin.users.roleChanged'));
      setEditing(null);
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  const resetTwoFactor = useMutation({
    mutationFn: (u: AdminUser) => adminService.resetTwoFactor(u.id),
    onSuccess: (_, u) => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      void message.success(t('admin.users.twoFactorReset', { name: u.fullName }));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.users')}</h1>

      <div className="flex flex-wrap gap-3">
        <Input.Search
          allowClear
          placeholder={t('admin.users.searchPlaceholder')}
          onSearch={(q) => setFilters((f) => ({ ...f, q: q.trim() || undefined, page: 1 }))}
          className="max-w-xs"
        />
        <Select
          value={filters.role ?? 'ALL'}
          onChange={(role) => setFilters((f) => ({ ...f, role: role === 'ALL' ? undefined : (role as Role), page: 1 }))}
          options={[
            { value: 'ALL', label: t('admin.all') },
            ...ROLES.map((r) => ({ value: r, label: t(`admin.users.role.${r}`) })),
          ]}
          className="min-w-36"
        />
      </div>

      <Table<AdminUser>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.items}
        scroll={{ x: 700 }}
        pagination={{
          current: filters.page,
          pageSize: PAGE_SIZE,
          total: data?.totalItems,
          showSizeChanger: false,
          onChange: (page) => setFilters((f) => ({ ...f, page })),
        }}
        columns={[
          {
            title: t('auth.fields.fullName'),
            key: 'name',
            render: (_, u) => (
              <>
                <p className="font-medium">
                  {u.fullName} {u.id === me?.id && <Tag className="ml-1">{t('admin.users.you')}</Tag>}
                </p>
                <p className="text-xs text-slate-500">{u.email}</p>
              </>
            ),
          },
          { title: t('auth.fields.phone'), dataIndex: 'phone', render: (v?: string) => v ?? '—' },
          {
            title: t('admin.users.roleLabel'),
            key: 'role',
            width: 200,
            render: (_, u) => (
              <>
                <Tag color={ROLE_COLOR[u.role]}>{t(`admin.users.role.${u.role}`)}</Tag>
                {u.twoFactorEnabled && (
                  <Tag color="green" icon={<SafetyCertificateOutlined />}>
                    2FA
                  </Tag>
                )}
                {u.staffRoleName && <p className="mt-1 text-xs text-slate-500">{u.staffRoleName}</p>}
              </>
            ),
          },
          {
            title: t('admin.users.joinedAt'),
            dataIndex: 'createdAt',
            width: 130,
            render: (v: string) => formatDate(v, i18n.language),
          },
          {
            title: t('admin.actions'),
            key: 'actions',
            width: 160,
            render: (_, u) =>
              u.id !== me?.id && (
                <div className="flex flex-col items-start gap-1">
                  <Button
                    size="small"
                    onClick={() => openEditor(u)}
                    aria-label={t('admin.users.changeRoleFor', { name: u.fullName })}
                  >
                    {t('admin.users.changeRole')}
                  </Button>
                  {u.twoFactorEnabled && (
                    <Popconfirm
                      title={t('admin.users.resetTwoFactorConfirm', { name: u.fullName })}
                      description={t('admin.users.resetTwoFactorHint')}
                      okText={t('common.actions.confirm')}
                      cancelText={t('common.actions.cancel')}
                      okButtonProps={{ danger: true }}
                      onConfirm={() => resetTwoFactor.mutateAsync(u).catch(() => undefined)}
                    >
                      <Button size="small" danger type="link" className="px-0">
                        {t('admin.users.resetTwoFactor')}
                      </Button>
                    </Popconfirm>
                  )}
                </div>
              ),
          },
        ]}
      />

      <Modal
        open={editing != null}
        title={t('admin.users.changeRoleTitle', { name: editing?.fullName ?? '' })}
        okText={t('common.actions.save')}
        cancelText={t('common.actions.cancel')}
        onCancel={() => setEditing(null)}
        onOk={() => changeRole.mutate()}
        okButtonProps={{
          loading: changeRole.isPending,
          disabled: !editing || (role === 'STAFF' && !staffRoleId) || (role === editing.role && role !== 'STAFF'),
        }}
        destroyOnHidden
      >
        <Radio.Group
          value={role}
          onChange={(e) => setRole(e.target.value as Role)}
          className="flex flex-col gap-3"
          aria-label={t('admin.users.roleLabel')}
        >
          {ROLES.map((r) => (
            <Radio key={r} value={r}>
              <span className="font-medium">{t(`admin.users.role.${r}`)}</span>
              <span className="block text-xs text-slate-500">{t(`admin.users.roleHint.${r}`)}</span>
            </Radio>
          ))}
        </Radio.Group>
        {role === 'STAFF' && (
          <div className="mt-4 space-y-2">
            <label htmlFor="staffRole" className="block font-medium">
              {t('admin.users.staffRole')}
            </label>
            <Select
              id="staffRole"
              className="w-full"
              loading={rolesLoading}
              value={staffRoleId}
              onChange={setStaffRoleId}
              placeholder={t('admin.users.staffRolePlaceholder')}
              options={staffRoles.map((r) => ({ value: r.id, label: r.name }))}
            />
            {pickedRole && (
              <div className="flex flex-wrap gap-1">
                {pickedRole.permissions.map((p) => (
                  <Tag key={p}>{t(`admin.staffRoles.permissions.${p}.label`)}</Tag>
                ))}
              </div>
            )}
          </div>
        )}
        {role === 'ADMIN' && editing?.role !== 'ADMIN' && (
          <Alert className="mt-4" type="warning" showIcon title={t('admin.users.adminWarning')} />
        )}
      </Modal>
    </div>
  );
}
