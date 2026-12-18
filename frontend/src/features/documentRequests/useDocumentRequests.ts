import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  cancelDocumentRequest,
  createDocumentRequest,
  getCaseDocumentRequests,
  getMyCaseDocumentRequests,
} from './documentRequest.api'
import type {
  CreateDocumentRequestRequest,
  DocumentRequest,
} from './documentRequest.types'

export function useCaseDocumentRequests(taxCaseId: string | undefined) {
  return useQuery<DocumentRequest[]>({
    queryKey: ['document-requests', taxCaseId],
    queryFn: () => getCaseDocumentRequests(taxCaseId!),
    enabled: !!taxCaseId,
  })
}

export function useMyCaseDocumentRequests(
  taxCaseId: string | undefined,
  enabled = true
) {
  return useQuery<DocumentRequest[]>({
    queryKey: ['my-document-requests', taxCaseId],
    queryFn: () => getMyCaseDocumentRequests(taxCaseId!),
    enabled: !!taxCaseId && enabled,
  })
}

function useInvalidateCase() {
  const queryClient = useQueryClient()

  // A new or cancelled line can move the case to or from "Waiting for client".
  return (taxCaseId: string) => {
    queryClient.invalidateQueries({ queryKey: ['document-requests', taxCaseId] })
    queryClient.invalidateQueries({ queryKey: ['tax-case', taxCaseId] })
    queryClient.invalidateQueries({ queryKey: ['tax-cases'] })
  }
}

export function useCreateDocumentRequest() {
  const invalidate = useInvalidateCase()

  return useMutation({
    mutationFn: (request: CreateDocumentRequestRequest) =>
      createDocumentRequest(request),
    onSuccess: (_, variables) => invalidate(variables.taxCaseId),
  })
}

export function useCancelDocumentRequest() {
  const invalidate = useInvalidateCase()

  return useMutation({
    mutationFn: ({ id }: { id: string; taxCaseId: string }) =>
      cancelDocumentRequest(id),
    onSuccess: (_, variables) => invalidate(variables.taxCaseId),
  })
}
