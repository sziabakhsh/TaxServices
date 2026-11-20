import { api } from '../../services/http/api'
import {CreateContactUsRequest, ContactUsDto, ContactUsStatus, ContactUsStatusLabels} from './contact.types'

export async function createContactUs(
  request: CreateContactUsRequest
): Promise<ContactUsDto> {
  const response = await api.post<ContactUsDto>(
    '/ContactUs',
    request
  )

  return response.data
}

export async function getContactUs(): Promise<ContactUsDto[]> {
  const response = await api.get<ContactUsDto[]>('/ContactUs')

  return response.data
}
