export enum DocumentCategory {
  Other = 0,
  Identification = 1,
  IncomeSlip = 2,
  Receipt = 3,
  BankStatement = 4,
  NoticeOfAssessment = 5,
  CraCorrespondence = 6,
  BusinessRecords = 7,
  FinancialStatement = 8,
  TaxReturn = 9,
  EngagementLetter = 10,
  WorkingPaper = 11,
}

export const documentCategoryLabels: Record<DocumentCategory, string> = {
  [DocumentCategory.Other]: 'Other',
  [DocumentCategory.Identification]: 'Identification',
  [DocumentCategory.IncomeSlip]: 'Income slip (T4, T5, T3...)',
  [DocumentCategory.Receipt]: 'Receipt',
  [DocumentCategory.BankStatement]: 'Bank statement',
  [DocumentCategory.NoticeOfAssessment]: 'Notice of assessment',
  [DocumentCategory.CraCorrespondence]: 'CRA letter',
  [DocumentCategory.BusinessRecords]: 'Business records',
  [DocumentCategory.FinancialStatement]: 'Financial statement',
  [DocumentCategory.TaxReturn]: 'Tax return',
  [DocumentCategory.EngagementLetter]: 'Engagement letter',
  [DocumentCategory.WorkingPaper]: 'Working paper (internal)',
}

/** The categories a client picks from; the rest are staff's own files. */
export const clientDocumentCategories: DocumentCategory[] = [
  DocumentCategory.IncomeSlip,
  DocumentCategory.Receipt,
  DocumentCategory.BankStatement,
  DocumentCategory.NoticeOfAssessment,
  DocumentCategory.CraCorrespondence,
  DocumentCategory.Identification,
  DocumentCategory.BusinessRecords,
  DocumentCategory.FinancialStatement,
  DocumentCategory.Other,
]

export const allDocumentCategories: DocumentCategory[] = Object.values(
  DocumentCategory
).filter((value): value is DocumentCategory => typeof value === 'number')

export enum DocumentSource {
  Client = 1,
  Staff = 2,
}

export enum DocumentReviewStatus {
  Pending = 1,
  Accepted = 2,
  Rejected = 3,
}

export const documentReviewStatusLabels: Record<DocumentReviewStatus, string> = {
  [DocumentReviewStatus.Pending]: 'Waiting for review',
  [DocumentReviewStatus.Accepted]: 'Accepted',
  [DocumentReviewStatus.Rejected]: 'Rejected',
}

export interface DocumentItem {
  id: string
  clientId: string
  clientName: string
  taxCaseId?: string | null
  documentRequestId?: string | null
  documentRequestTitle?: string | null
  category: DocumentCategory
  source: DocumentSource
  isVisibleToClient: boolean
  reviewStatus: DocumentReviewStatus
  reviewNote?: string | null
  reviewedAt?: string | null
  fileName: string
  contentType: string
  fileSize: number
  uploadedAt: string
  taxYear?: number | null
  caseStatus?: number | null
  serviceName?: string | null
}

export interface UploadDocumentRequest {
  taxCaseId?: string | null
  documentRequestId?: string | null
  category?: DocumentCategory
  taxYear?: number | null
  file: File
}

export interface StaffUploadDocumentRequest {
  clientId: string
  file: File
  taxCaseId?: string | null
  documentRequestId?: string | null
  category?: DocumentCategory
  taxYear?: number | null
  isVisibleToClient?: boolean
  /** After the upload, ask the client to sign the file (it must be visible). */
  requestSignature?: boolean
}

export interface ReviewDocumentRequest {
  accepted: boolean
  note?: string | null
}

export interface DocumentQueryParameters {
  pageNumber: number
  pageSize: number
  search?: string
  clientId?: string
  taxCaseId?: string
  taxYear?: number
  category?: DocumentCategory
  source?: DocumentSource
}

export interface PagedDocuments {
  items: DocumentItem[]
  pageNumber: number
  pageSize: number
  totalCount: number
  totalPages: number
}