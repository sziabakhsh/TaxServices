import { useMutation, useQueryClient } from '@tanstack/react-query'
import { uploadClientDocument } from './documents.api'
import { requestDocumentSignature } from '../signatures/signature.api'
import type { StaffUploadDocumentRequest } from './documents.types'

export function useUploadClientDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: StaffUploadDocumentRequest) => {
      const document = await uploadClientDocument(request)

      if (request.requestSignature && request.isVisibleToClient !== false) {
        try {
          await requestDocumentSignature({ documentId: document.id })
        } catch {
          // Shaped like an API problem so the pages show the text as is.
          const detail = `"${document.fileName}" was uploaded, but the signature request failed. Request it from the Signature column.`
          throw Object.assign(new Error(detail), {
            response: { data: { detail } },
          })
        }
      }

      return document
    },

    // The file is saved even when the signature request fails.
    onSettled: (_, __, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['documents'],
      })

      queryClient.invalidateQueries({
        queryKey: ['document-signatures'],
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
