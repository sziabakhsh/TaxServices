export enum CaseStatus {
  Draft = 1,
  Open = 2,
  InProgress = 3,
  WaitingForClient = 4,
  Completed = 5,
  Cancelled = 6,
}

export const caseStatusLabels: Record<CaseStatus, string> = {
  [CaseStatus.Draft]: 'Draft',
  [CaseStatus.Open]: 'Open',
  [CaseStatus.InProgress]: 'In Progress',
  [CaseStatus.WaitingForClient]: 'Waiting for Client',
  [CaseStatus.Completed]: 'Completed',
  [CaseStatus.Cancelled]: 'Cancelled',
}

/**
 * The moves the server accepts (TaxCaseRules on the backend): keep the
 * two in step.
 */
const allowedMoves: Record<CaseStatus, CaseStatus[]> = {
  [CaseStatus.Draft]: [CaseStatus.Open, CaseStatus.Cancelled],
  [CaseStatus.Open]: [CaseStatus.InProgress, CaseStatus.WaitingForClient, CaseStatus.Cancelled],
  [CaseStatus.InProgress]: [CaseStatus.WaitingForClient, CaseStatus.Completed, CaseStatus.Cancelled],
  [CaseStatus.WaitingForClient]: [CaseStatus.InProgress, CaseStatus.Cancelled],
  [CaseStatus.Completed]: [CaseStatus.InProgress],
  [CaseStatus.Cancelled]: [CaseStatus.Open],
}

/** The statuses a case can move to from the current one, itself first. */
export function nextCaseStatuses(current: CaseStatus): CaseStatus[] {
  return [current, ...(allowedMoves[current] ?? [])]
}

/** A client sends files only to a case that is being worked on. */
export function caseAcceptsClientDocuments(status: CaseStatus): boolean {
  return (
    status === CaseStatus.Open ||
    status === CaseStatus.InProgress ||
    status === CaseStatus.WaitingForClient
  )
}

export interface TaxCase {
  id: string
  clientId: string
  clientName: string
  serviceId: string
  serviceName: string

  employeeId?: string | null
  businessId?: string | null
  businessName?: string | null
  taxYear: number
  status: CaseStatus
  description: string
  openedAt: string
  closedAt?: string | null
}

export interface CreateTaxCaseRequest {
  clientId: string
  serviceId: string
  employeeId?: string | null
  businessId?: string | null
  taxYear: number
  description: string
}

/** A client asks for a service from the portal. */
export interface CreateMyTaxCaseRequest {
  serviceId: string
  businessId?: string | null
  taxYear: number
  description?: string
}

export interface UpdateTaxCaseRequest {
  serviceId: string
  employeeId?: string | null
  businessId?: string | null
  taxYear: number
  status: CaseStatus
  description: string
}

export interface TaxCaseQueryParameters {
  pageNumber: number
  pageSize: number
  search?: string
  status?: string
}

export interface PagedTaxCases {
  items: TaxCase[]
  pageNumber: number
  pageSize: number
  totalCount: number
  totalPages: number
}