import { apiRequest, apiSend } from '../lib/api';
import type { Address, AddressPayload, ChangePasswordPayload, UpdateProfilePayload, User } from '../types';

export const accountService = {
  updateProfile: (payload: UpdateProfilePayload) => apiSend<User>('PUT', '/account/profile', payload),

  changePassword: (payload: ChangePasswordPayload) => apiSend<void>('PUT', '/account/password', payload),

  /** Sổ địa chỉ — địa chỉ mặc định đứng đầu */
  addresses: () => apiRequest<Address[]>('/account/addresses'),
  createAddress: (payload: AddressPayload) => apiSend<Address>('POST', '/account/addresses', payload),
  updateAddress: (id: string, payload: AddressPayload) => apiSend<Address>('PUT', `/account/addresses/${id}`, payload),
  setDefaultAddress: (id: string) => apiSend<Address>('PUT', `/account/addresses/${id}/default`),
  deleteAddress: (id: string) => apiSend<void>('DELETE', `/account/addresses/${id}`),
};
