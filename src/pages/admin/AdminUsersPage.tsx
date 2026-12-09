import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Input, Popconfirm, Select, Table, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { LoadError } from '../../components/ui/LoadError';
import { useAuth } from '../../contexts/auth-context';
import { getErrorMessage } from '../../lib/errors';
import { formatDate } from '../../lib/format';
import { adminService } from '../../services/admin';
import type { AdminUser, Role } from '../../types';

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

  const changeRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) => adminService.changeRole(id, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      void message.success(t('admin.users.roleChanged'));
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
            { value: 'USER', label: t('admin.users.role.USER') },
            { value: 'ADMIN', label: t('admin.users.role.ADMIN') },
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
            dataIndex: 'role',
            width: 130,
            render: (role: Role) => (
              <Tag color={role === 'ADMIN' ? 'purple' : 'default'}>{t(`admin.users.role.${role}`)}</Tag>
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
            width: 200,
            render: (_, u) =>
              u.id !== me?.id && (
                <Popconfirm
                  title={t('admin.users.roleConfirm')}
                  onConfirm={() =>
                    changeRole
                      .mutateAsync({ id: u.id, role: u.role === 'ADMIN' ? 'USER' : 'ADMIN' })
                      .catch(() => undefined)
                  }
                  okText={t('common.actions.confirm')}
                  cancelText={t('common.actions.cancel')}
                >
                  <Button
                    size="small"
                    danger={u.role === 'ADMIN'}
                    loading={changeRole.isPending && changeRole.variables?.id === u.id}
                  >
                    {u.role === 'ADMIN' ? t('admin.users.revokeAdmin') : t('admin.users.makeAdmin')}
                  </Button>
                </Popconfirm>
              ),
          },
        ]}
      />
    </div>
  );
}
