import { useMutation, useQueryClient } from '@tanstack/react-query'
import { uploadClientDocument } from './documents.api'
import type { StaffUploadDocumentRequest } from './documents.types'

export function useUploadClientDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: StaffUploadDocumentRequest) =>
      uploadClientDocument(request),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['documents'],
      })

      if (variables.taxCaseId) {
        queryClient.invalidateQueries({
          queryKey: ['tax-case-documents', variables.taxCaseId],
        })

        queryClient.invalidateQueries({
          queryKey: ['document-requests', variables.taxCaseId],
        })
      }
    },
  })
}
