import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../contexts/auth-context';
import { queryKeys } from '../lib/query';
import { accountService } from '../services/account';

/** Sổ địa chỉ của người đang đăng nhập — dùng ở trang thanh toán và trang tài khoản */
export function useAddresses() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.addresses(user?.id ?? ''),
    queryFn: accountService.addresses,
    enabled: Boolean(user),
  });
}
