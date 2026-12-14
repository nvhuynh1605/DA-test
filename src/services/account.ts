import { apiRequest, apiSend } from '../lib/api';
import type {
  Address,
  AddressPayload,
  AuthResponse,
  ChangePasswordPayload,
  PointsInfo,
  UpdateProfilePayload,
  User,
} from '../types';

export const accountService = {
  updateProfile: (payload: UpdateProfilePayload) => apiSend<User>('PUT', '/account/profile', payload),

  /** Đổi mật khẩu => mọi thiết bị khác bị đăng xuất; trả về token mới cho thiết bị này */
  changePassword: (payload: ChangePasswordPayload) => apiSend<AuthResponse>('PUT', '/account/password', payload),

  /** Đăng xuất khỏi mọi thiết bị khác; trả về token mới cho thiết bị này */
  logoutOtherDevices: () => apiSend<AuthResponse>('POST', '/account/logout-others'),

  points: (page = 1, size = 10) => apiRequest<PointsInfo>(`/account/points?page=${page}&size=${size}`),

  /** Liên kết / bỏ liên kết tài khoản Google (trả về thông tin người dùng mới) */
  linkGoogle: (credential: string) => apiSend<User>('POST', '/account/google', { credential }),
  unlinkGoogle: () => apiSend<User>('DELETE', '/account/google'),

  /** Sổ địa chỉ — địa chỉ mặc định đứng đầu */
  addresses: () => apiRequest<Address[]>('/account/addresses'),
  createAddress: (payload: AddressPayload) => apiSend<Address>('POST', '/account/addresses', payload),
  updateAddress: (id: string, payload: AddressPayload) => apiSend<Address>('PUT', `/account/addresses/${id}`, payload),
  setDefaultAddress: (id: string) => apiSend<Address>('PUT', `/account/addresses/${id}/default`),
  deleteAddress: (id: string) => apiSend<void>('DELETE', `/account/addresses/${id}`),
};
