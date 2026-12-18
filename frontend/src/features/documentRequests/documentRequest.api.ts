import { api } from '../../services/http/api'

import type {
  CreateDocumentRequestRequest,
  DocumentRequest,
} from './documentRequest.types'

export async function getCaseDocumentRequests(
  taxCaseId: string
): Promise<DocumentRequest[]> {
  const response = await api.get<DocumentRequest[]>(
    `/document-requests/case/${taxCaseId}`
  )

  return response.data
}

export async function getMyCaseDocumentRequests(
  taxCaseId: string
): Promise<DocumentRequest[]> {
  const response = await api.get<DocumentRequest[]>(
    `/document-requests/mine/case/${taxCaseId}`
  )

  return response.data
}

export async function createDocumentRequest(
  request: CreateDocumentRequestRequest
): Promise<DocumentRequest> {
  const response = await api.post<DocumentRequest>(
    '/document-requests',
    request
  )

  return response.data
}

export async function cancelDocumentRequest(
  id: string
): Promise<DocumentRequest> {
  const response = await api.post<DocumentRequest>(
    `/document-requests/${id}/cancel`
  )

  return response.data
}
