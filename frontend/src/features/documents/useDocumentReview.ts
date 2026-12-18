import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  reviewDocument,
  updateDocumentDetails,
  updateDocumentVisibility,
} from './documents.api'
import type { ReviewDocumentRequest } from './documents.types'

function useInvalidateCaseDocuments() {
  const queryClient = useQueryClient()

  return (taxCaseId?: string | null) => {
    queryClient.invalidateQueries({ queryKey: ['documents'] })

    if (taxCaseId) {
      queryClient.invalidateQueries({ queryKey: ['tax-case-documents', taxCaseId] })
      queryClient.invalidateQueries({ queryKey: ['document-requests', taxCaseId] })
      queryClient.invalidateQueries({ queryKey: ['tax-case', taxCaseId] })
    }
  }
}

export function useReviewDocument() {
  const invalidate = useInvalidateCaseDocuments()

  return useMutation({
    mutationFn: ({
      documentId,
      request,
    }: {
      documentId: string
      taxCaseId?: string | null
      request: ReviewDocumentRequest
    }) => reviewDocument(documentId, request),

    onSuccess: (_, variables) => invalidate(variables.taxCaseId),
  })
}

export function useUpdateDocumentVisibility() {
  const invalidate = useInvalidateCaseDocuments()

  return useMutation({
    mutationFn: ({
      documentId,
      isVisibleToClient,
    }: {
      documentId: string
      taxCaseId?: string | null
      isVisibleToClient: boolean
    }) => updateDocumentVisibility(documentId, isVisibleToClient),

    onSuccess: (_, variables) => invalidate(variables.taxCaseId),
  })
}

export function useUpdateDocumentDetails() {
  const invalidate = useInvalidateCaseDocuments()

  return useMutation({
    mutationFn: ({
      documentId,
      category,
      taxYear,
    }: {
      documentId: string
      taxCaseId?: string | null
      category: number
      taxYear: number | null
    }) => updateDocumentDetails(documentId, category, taxYear),

    onSuccess: (_, variables) => invalidate(variables.taxCaseId),
  })
}
