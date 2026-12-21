import { apiRequest, apiSend } from '../lib/api';
import type {
  Address,
  AddressPayload,
  AuthResponse,
  ChangePasswordPayload,
  PointsInfo,
  ReferralSummary,
  TwoFactorStatus,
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

  /** Giới thiệu bạn bè: mã của tôi, điểm thưởng, bạn đã mời */
  referral: () => apiRequest<ReferralSummary>('/account/referral'),

  /** Xác thực 2 lớp (TOTP) */
  twoFactor: () => apiRequest<TwoFactorStatus>('/account/2fa'),
  setupTwoFactor: () => apiSend<{ secret: string; otpauthUri: string }>('POST', '/account/2fa/setup'),
  enableTwoFactor: (code: string) => apiSend<{ recoveryCodes: string[] }>('POST', '/account/2fa/enable', { code }),
  disableTwoFactor: (code: string) => apiSend<TwoFactorStatus>('POST', '/account/2fa/disable', { code }),
  regenerateRecoveryCodes: (code: string) =>
    apiSend<{ recoveryCodes: string[] }>('POST', '/account/2fa/recovery-codes', { code }),

  /** Tuỳ chọn thông báo: nhắc khi để quên giỏ hàng */
  updatePreferences: (payload: { cartReminders: boolean }) => apiSend<User>('PUT', '/account/preferences', payload),

  /** Sổ địa chỉ — địa chỉ mặc định đứng đầu */
  addresses: () => apiRequest<Address[]>('/account/addresses'),
  createAddress: (payload: AddressPayload) => apiSend<Address>('POST', '/account/addresses', payload),
  updateAddress: (id: string, payload: AddressPayload) => apiSend<Address>('PUT', `/account/addresses/${id}`, payload),
  setDefaultAddress: (id: string) => apiSend<Address>('PUT', `/account/addresses/${id}/default`),
  deleteAddress: (id: string) => apiSend<void>('DELETE', `/account/addresses/${id}`),
};
