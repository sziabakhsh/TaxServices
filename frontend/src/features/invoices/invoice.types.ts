export interface InvoiceItem {
  id: string
  serviceId: string | null
  description: string
  quantity: number
  unitPrice: number
  discountAmount: number
  amount: number
}

export interface InvoiceItemRequest {
  serviceId: string | null
  description: string
  quantity: number
  unitPrice: number
  discountAmount: number
}

export enum InvoiceStatus {
  Draft = 1,
  Issued = 2,
  Paid = 3,
  Overdue = 4,
  Cancelled = 5,
}

export const invoiceStatusLabels: Record<
  InvoiceStatus,
  string
> = {
  [InvoiceStatus.Draft]: 'Draft',
  [InvoiceStatus.Issued]: 'Issued',
  [InvoiceStatus.Paid]: 'Paid',
  [InvoiceStatus.Overdue]: 'Overdue',
  [InvoiceStatus.Cancelled]: 'Cancelled',
}

export interface Invoice {
  id: string
  clientId: string
  taxCaseId?: string | null
  taxCaseLabel?: string | null
  clientName: string
  clientEmail: string
  invoiceNumber: string
  status: InvoiceStatus
  issueDate: string
  dueDate: string
  taxRate: number
  subtotal: number
  taxAmount: number
  totalAmount: number
  notes?: string | null
  items: InvoiceItem[]
}


export interface CreateInvoiceRequest {
  clientId: string
  taxCaseId?: string | null
  /** Staff confirmed another invoice for a case that already has one. */
  allowAnotherInvoiceForCase?: boolean
  issueDate: string
  dueDate: string
  taxRate: number
  notes?: string | null
  items: InvoiceItemRequest[]
}

export interface UpdateInvoiceRequest {
  /** Send the current case to keep it: null takes the invoice off its case. */
  taxCaseId?: string | null
  issueDate: string
  dueDate: string
  taxRate: number
  notes?: string | null
  items: InvoiceItemRequest[]
}

