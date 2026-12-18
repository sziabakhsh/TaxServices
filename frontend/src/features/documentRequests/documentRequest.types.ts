import type {
  DocumentCategory,
  DocumentReviewStatus,
} from '../documents/documents.types'

export enum DocumentRequestStatus {
  Open = 1,
  Submitted = 2,
  Fulfilled = 3,
  Cancelled = 4,
}

export const documentRequestStatusLabels: Record<DocumentRequestStatus, string> = {
  [DocumentRequestStatus.Open]: 'Needed',
  [DocumentRequestStatus.Submitted]: 'Sent, waiting for review',
  [DocumentRequestStatus.Fulfilled]: 'Received',
  [DocumentRequestStatus.Cancelled]: 'No longer needed',
}

export interface DocumentRequestFile {
  id: string
  fileName: string
  uploadedAt: string
  reviewStatus: DocumentReviewStatus
  reviewNote?: string | null
}

export interface DocumentRequest {
  id: string
  taxCaseId: string
  clientId: string
  title: string
  category: DocumentCategory
  note?: string | null
  status: DocumentRequestStatus
  createdAt: string
  fulfilledAt?: string | null
  documents: DocumentRequestFile[]
}

export interface CreateDocumentRequestRequest {
  taxCaseId: string
  title: string
  category: DocumentCategory
  note?: string | null
}
