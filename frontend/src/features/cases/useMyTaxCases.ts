import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  createMyTaxCase,
  getMyTaxCaseById,
  getMyTaxCases,
} from './case.api'
import type { CreateMyTaxCaseRequest } from './case.types'

export function useMyTaxCases() {
  return useQuery({
    queryKey: ['tax-cases', 'me'],
    queryFn: getMyTaxCases,
  })
}

export function useMyTaxCase(id: string) {
  return useQuery({
    queryKey: ['tax-case', 'me', id],
    queryFn: () => getMyTaxCaseById(id),
    enabled: Boolean(id),
  })
}
export function useCreateMyTaxCase() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: CreateMyTaxCaseRequest) =>
      createMyTaxCase(request),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['tax-cases', 'me'],
      })
    },
  })
}
