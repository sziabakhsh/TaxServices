import { useMutation, useQueryClient } from '@tanstack/react-query'

import { deleteMyDocument, updateMyDocumentDetails } from './documents.api'
import type { DocumentCategory } from './documents.types'

function useRefreshMine() {
  const queryClient = useQueryClient()

  // A removed file can reopen a checklist line and move the case.
  return () => {
    queryClient.invalidateQueries({ queryKey: ['documents', 'mine'] })
    queryClient.invalidateQueries({ queryKey: ['my-document-requests'] })
    queryClient.invalidateQueries({ queryKey: ['tax-cases', 'me'] })
    queryClient.invalidateQueries({ queryKey: ['tax-case', 'me'] })
  }
}

export function useDeleteMyDocument() {
  const refresh = useRefreshMine()

  return useMutation({
    mutationFn: (id: string) => deleteMyDocument(id),
    onSuccess: refresh,
  })
}

export function useUpdateMyDocumentDetails() {
  const refresh = useRefreshMine()

  return useMutation({
    mutationFn: ({
      id,
      category,
      taxYear,
    }: {
      id: string
      category: DocumentCategory
      taxYear?: number | null
    }) => updateMyDocumentDetails(id, { category, taxYear }),
    onSuccess: refresh,
  })
}
