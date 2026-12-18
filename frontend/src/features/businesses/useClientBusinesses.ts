import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  addClientBusiness,
  endClientBusiness,
  getClientBusinesses,
  getMyBusinesses,
  updateClientBusiness,
} from './business.api'
import type {
  AddClientBusinessRequest,
  BusinessDetailsRequest,
  ClientBusiness,
} from './business.types'

export function useClientBusinesses(clientId: string | undefined) {
  return useQuery<ClientBusiness[]>({
    queryKey: ['client-businesses', clientId],
    queryFn: () => getClientBusinesses(clientId!),
    enabled: !!clientId,
  })
}

export function useAddClientBusiness() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      clientId,
      request,
    }: {
      clientId: string
      request: AddClientBusinessRequest
    }) => addClientBusiness(clientId, request),
    onSuccess: (_, variables) =>
      queryClient.invalidateQueries({
        queryKey: ['client-businesses', variables.clientId],
      }),
  })
}

export function useUpdateClientBusiness() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      clientId,
      businessId,
      request,
    }: {
      clientId: string
      businessId: string
      request: BusinessDetailsRequest
    }) => updateClientBusiness(clientId, businessId, request),
    onSuccess: (_, variables) =>
      queryClient.invalidateQueries({
        queryKey: ['client-businesses', variables.clientId],
      }),
  })
}

export function useEndClientBusiness() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      clientId,
      businessId,
    }: {
      clientId: string
      businessId: string
    }) => endClientBusiness(clientId, businessId),
    onSuccess: (_, variables) =>
      queryClient.invalidateQueries({
        queryKey: ['client-businesses', variables.clientId],
      }),
  })
}

export function useMyBusinesses(enabled = true) {
  return useQuery<ClientBusiness[]>({
    queryKey: ['businesses', 'me'],
    queryFn: getMyBusinesses,
    enabled,
  })
}
