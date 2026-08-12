import { api } from '../../lib/axios';

export interface AddressDTO {
  id: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  createdAt: string;
}

export interface AddressInput {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
}

export async function listAddresses(): Promise<AddressDTO[]> {
  const res = await api.get<{ success: true; data: { addresses: AddressDTO[] } }>('/addresses');
  return res.data.data.addresses;
}

export async function createAddress(input: AddressInput): Promise<AddressDTO> {
  const res = await api.post<{ success: true; data: { address: AddressDTO } }>('/addresses', input);
  return res.data.data.address;
}

export async function deleteAddress(id: string): Promise<void> {
  await api.delete(`/addresses/${id}`);
}
