import { apiSend } from '../lib/api';
import type { ChangePasswordPayload, UpdateProfilePayload, User } from '../types';

export const accountService = {
  updateProfile: (payload: UpdateProfilePayload) => apiSend<User>('PUT', '/account/profile', payload),

  changePassword: (payload: ChangePasswordPayload) => apiSend<void>('PUT', '/account/password', payload),
};
