import * as addressRepository from '../repositories/address.repository';
import { AppError } from '../utils/AppError';
import type { CreateAddressInput, UpdateAddressInput } from '../validators/address.validators';

export function listAddresses(userId: string) {
  return addressRepository.findByUser(userId);
}

async function assertOwnership(userId: string, addressId: string) {
  const address = await addressRepository.findById(addressId);
  if (!address || address.userId !== userId) {
    throw new AppError(404, 'ADDRESS_NOT_FOUND', 'No address with that id');
  }
  return address;
}

export function createAddress(userId: string, input: CreateAddressInput) {
  return addressRepository.create(userId, input);
}

export async function updateAddress(userId: string, addressId: string, input: UpdateAddressInput) {
  await assertOwnership(userId, addressId);
  return addressRepository.update(userId, addressId, input);
}

export async function deleteAddress(userId: string, addressId: string): Promise<void> {
  await assertOwnership(userId, addressId);
  await addressRepository.remove(addressId);
}
