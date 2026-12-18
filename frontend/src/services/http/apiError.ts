/**
 * The message the API gave for a failed request (ProblemDetails.detail),
 * else the fallback.
 */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const detail = (error as { response?: { data?: { detail?: unknown } } })
    ?.response?.data?.detail

  return typeof detail === 'string' && detail.trim() ? detail : fallback
}
