/**
 * Phân quyền nhân viên + nhật ký thao tác (chỉ ADMIN)
 *   /admin/staff-roles  vai trò nhân viên (tập quyền)
 *   /admin/audit-logs   nhật ký thao tác quản trị
 */
import { apiRequest, apiSend, toQueryString } from '../lib/api';
import type { AuditActor, AuditLog, Page, StaffRole, StaffRolePayload } from '../types';

export type AuditLogFilter = {
  actorId?: string;
  /** mã thao tác (order.status) hoặc cả nhóm (order) */
  action?: string;
  from?: string;
  to?: string;
  q?: string;
  page?: number;
  size?: number;
};

export const staffService = {
  roles: () => apiRequest<StaffRole[]>('/admin/staff-roles'),
  createRole: (payload: StaffRolePayload) => apiSend<StaffRole>('POST', '/admin/staff-roles', payload),
  updateRole: (id: string, payload: StaffRolePayload) => apiSend<StaffRole>('PUT', `/admin/staff-roles/${id}`, payload),
  deleteRole: (id: string) => apiSend<void>('DELETE', `/admin/staff-roles/${id}`),
  auditLogs: (filter: AuditLogFilter) => apiRequest<Page<AuditLog>>(`/admin/audit-logs${toQueryString(filter)}`),
  auditActors: () => apiRequest<AuditActor[]>('/admin/audit-logs/actors'),
};
