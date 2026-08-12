import { api } from '../../lib/axios';
import type { PublicUser } from '../auth/authApi';

export interface AdminCustomerDTO extends PublicUser {
  isActive: boolean;
}

export async function listCustomers(search?: string): Promise<AdminCustomerDTO[]> {
  const res = await api.get<{ success: true; data: { users: AdminCustomerDTO[] } }>('/users', {
    params: search ? { search } : undefined,
  });
  return res.data.data.users;
}

export async function setCustomerActive(id: string, isActive: boolean): Promise<AdminCustomerDTO> {
  const res = await api.put<{ success: true; data: { user: AdminCustomerDTO } }>(
    `/admin/customers/${id}/status`,
    { isActive },
  );
  return res.data.data.user;
}
