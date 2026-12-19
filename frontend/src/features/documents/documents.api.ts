import { api } from '../../services/http/api'

import type {
  DocumentCategory,
  DocumentItem,
  DocumentQueryParameters,
  PagedDocuments,
  ReviewDocumentRequest,
  StaffUploadDocumentRequest,
  UploadDocumentRequest,
} from './documents.types'

export async function uploadDocument(
  request: UploadDocumentRequest
): Promise<DocumentItem> {
  const formData = new FormData()

  formData.append('file', request.file)

  const params = new URLSearchParams()

  if (request.taxCaseId) {
    params.append('taxCaseId', request.taxCaseId)
  }

  if (request.documentRequestId) {
    params.append('documentRequestId', request.documentRequestId)
  }

  if (request.category !== undefined) {
    params.append('category', String(request.category))
  }

  if (request.taxYear) {
    params.append('taxYear', String(request.taxYear))
  }

  const response = await api.post<DocumentItem>(
    `/documents/mine/upload?${params.toString()}`,
    formData,
    {
      headers: {
        'Content-Type': undefined,
      },
    }
  )

  return response.data
}

export async function getMyDocuments(): Promise<DocumentItem[]> {
  const response = await api.get<DocumentItem[]>(
    '/documents/mine'
  )

  return response.data
}

export async function downloadMyDocument(
  id: string,
  fileName: string
): Promise<void> {
  const response = await api.get(
    `/documents/mine/${id}/download`,
    {
      responseType: 'blob',
    }
  )

  const url = window.URL.createObjectURL(response.data)

  const link = document.createElement('a')
  link.href = url
  link.download = fileName

  document.body.appendChild(link)
  link.click()
  link.remove()

  window.URL.revokeObjectURL(url)
}

export async function getClientDocuments(
  clientId: string
): Promise<DocumentItem[]> {
  const response = await api.get<DocumentItem[]>(
    `/documents/client/${clientId}`
  )

  return response.data
}

export async function getTaxCaseDocuments(
  taxCaseId: string
): Promise<DocumentItem[]> {
  const response = await api.get<DocumentItem[]>(
    `/documents/case/${taxCaseId}`
  )

  return response.data
}

export async function downloadClientDocument(
  documentId: string,
  fileName: string
) {
  const response = await api.get(
    `/documents/${documentId}/download`,
    {
      responseType: 'blob',
    }
  )

  const url = window.URL.createObjectURL(response.data)

  const link = document.createElement('a')
  link.href = url
  link.download = fileName

  document.body.appendChild(link)
  link.click()
  link.remove()

  window.URL.revokeObjectURL(url)
}

export async function deleteClientDocument(
  documentId: string
): Promise<void> {
  await api.delete(
    `/documents/${documentId}`
  )
}

export async function uploadClientDocument(
  request: StaffUploadDocumentRequest
): Promise<DocumentItem> {
  const formData = new FormData()

  formData.append('file', request.file)

  const params = new URLSearchParams()

  params.append('clientId', request.clientId)

  if (request.taxCaseId) {
    params.append('taxCaseId', request.taxCaseId)
  }

  if (request.documentRequestId) {
    params.append('documentRequestId', request.documentRequestId)
  }

  if (request.category !== undefined) {
    params.append('category', String(request.category))
  }

  if (request.taxYear) {
    params.append('taxYear', String(request.taxYear))
  }

  if (request.isVisibleToClient !== undefined) {
    params.append('isVisibleToClient', String(request.isVisibleToClient))
  }

  const response = await api.post<DocumentItem>(
    `/documents/upload?${params.toString()}`,
    formData,
    {
      headers: {
        'Content-Type': undefined,
      },
    }
  )

  return response.data
}

export async function getDocuments(
  parameters: DocumentQueryParameters
): Promise<PagedDocuments> {
  const response = await api.get<PagedDocuments>(
    '/documents',
    {
      params: {
        pageNumber: parameters.pageNumber,
        pageSize: parameters.pageSize,
        search: parameters.search || undefined,
        clientId: parameters.clientId || undefined,
        taxCaseId: parameters.taxCaseId || undefined,
        taxYear: parameters.taxYear || undefined,
        category: parameters.category ?? undefined,
        source: parameters.source ?? undefined,
      },
    }
  )

  return response.data
}

export async function assignDocumentToCase(
  documentId: string,
  taxCaseId: string | null
): Promise<void> {
  await api.put(`/documents/${documentId}/case`, {
    taxCaseId,
  })
}

export async function reviewDocument(
  documentId: string,
  request: ReviewDocumentRequest
): Promise<DocumentItem> {
  const response = await api.put<DocumentItem>(
    `/documents/${documentId}/review`,
    request
  )

  return response.data
}

export async function updateDocumentVisibility(
  documentId: string,
  isVisibleToClient: boolean
): Promise<DocumentItem> {
  const response = await api.put<DocumentItem>(
    `/documents/${documentId}/visibility`,
    { isVisibleToClient }
  )

  return response.data
}

export async function updateDocumentDetails(
  documentId: string,
  category: number,
  taxYear: number | null
): Promise<DocumentItem> {
  const response = await api.put<DocumentItem>(
    `/documents/${documentId}/details`,
    { category, taxYear }
  )

  return response.data
}

/** The client removes a file they sent, while it waits for a review. */
export async function deleteMyDocument(id: string): Promise<void> {
  await api.delete(`/documents/mine/${id}`)
}

/** The client corrects a file they sent, while it waits for a review. */
export async function updateMyDocumentDetails(
  id: string,
  request: { category: DocumentCategory; taxYear?: number | null }
): Promise<DocumentItem> {
  const response = await api.put<DocumentItem>(
    `/documents/mine/${id}/details`,
    request
  )

  return response.data
}
