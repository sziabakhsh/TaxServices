import { api } from '../../services/http/api'

import type {
  AddClientBusinessRequest,
  BusinessDetailsRequest,
  ClientBusiness,
} from './business.types'

export async function getClientBusinesses(
  clientId: string
): Promise<ClientBusiness[]> {
  const response = await api.get<ClientBusiness[]>(
    `/clients/${clientId}/businesses`
  )

  return response.data
}

export async function addClientBusiness(
  clientId: string,
  request: AddClientBusinessRequest
): Promise<ClientBusiness> {
  const response = await api.post<ClientBusiness>(
    `/clients/${clientId}/businesses`,
    request
  )

  return response.data
}

export async function updateClientBusiness(
  clientId: string,
  businessId: string,
  request: BusinessDetailsRequest
): Promise<ClientBusiness> {
  const response = await api.put<ClientBusiness>(
    `/clients/${clientId}/businesses/${businessId}`,
    request
  )

  return response.data
}

export async function endClientBusiness(
  clientId: string,
  businessId: string
): Promise<void> {
  await api.post(`/clients/${clientId}/businesses/${businessId}/end`)
}

/** The signed-in client's own businesses. */
export async function getMyBusinesses(): Promise<ClientBusiness[]> {
  const response = await api.get<ClientBusiness[]>(
    '/clients/me/businesses'
  )

  return response.data
}
