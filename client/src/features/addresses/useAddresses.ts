import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as addressesApi from './addressesApi';

const ADDRESSES_QUERY_KEY = ['addresses'];

export function useAddresses() {
  return useQuery({ queryKey: ADDRESSES_QUERY_KEY, queryFn: addressesApi.listAddresses });
}

export function useCreateAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addressesApi.createAddress,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ADDRESSES_QUERY_KEY }),
  });
}

export function useDeleteAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addressesApi.deleteAddress,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ADDRESSES_QUERY_KEY }),
  });
}
