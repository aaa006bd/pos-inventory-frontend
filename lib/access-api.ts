import { api } from './api';
import type { AccessAudit, AccessPage, AccessRole, AccessUser } from './access';

export type PermissionCatalog = { permissions: string[]; superAdminOnly: string[] };
export type DiscountLimits = { maximumPercentage: number; maximumAmount: number };

export const accessApi = {
  permissions: () => api.get<PermissionCatalog>('/access/permissions'),
  roles: (page = 1) => api.get<AccessPage<AccessRole>>('/access/roles', { page, limit: 100 }),
  createRole: (data: { name: string; permissions: string[] }) => api.post<AccessRole>('/access/roles', data),
  updateRole: (id: number, data: { name?: string; permissions?: string[]; active?: boolean }) => api.patch<AccessRole>(`/access/roles/${id}`, data),
  users: (page = 1) => api.get<AccessPage<AccessUser>>('/access/users', { page, limit: 20 }),
  createUser: (data: { email: string; mobile?: string; roleId: number }) => api.post<AccessUser>('/access/users', data),
  updateUser: (id: number, data: { roleId?: number; active?: boolean }) => api.patch<AccessUser>(`/access/users/${id}`, data),
  discountLimits: () => api.get<DiscountLimits>('/access/discount-limits'),
  updateDiscountLimits: (data: DiscountLimits) => api.patch<DiscountLimits>('/access/discount-limits', data),
  auditLogs: (page = 1) => api.get<AccessPage<AccessAudit>>('/access/audit-logs', { page, limit: 20 }),
};
