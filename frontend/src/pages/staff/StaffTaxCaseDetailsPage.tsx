import { useEffect, useState } from 'react'
import {
  Link,
  useLocation,
  useParams,
} from 'react-router-dom'

import { useClient } from '../../features/clients/useClient'
import { useTaxCase } from '../../features/cases/useTaxCase'
import { useUpdateTaxCase } from '../../features/cases/useUpdateTaxCase'
import { useEmployeeOptions } from '../../features/employees/useEmployeeOptions'
import { useServices } from '../../features/services/useServices'
import { useTaxCaseDocuments } from '../../features/documents/useTaxCaseDocuments'
import { useUploadClientDocument } from '../../features/documents/useUploadClientDocument'
import { useDeleteClientDocument } from '../../features/documents/useDeleteClientDocument'
import { downloadClientDocument } from '../../features/documents/documents.api'
import {
  useReviewDocument,
  useUpdateDocumentVisibility,
} from '../../features/documents/useDocumentReview'
import {
  DocumentCategory,
  DocumentReviewStatus,
  DocumentSource,
  type DocumentItem,
} from '../../features/documents/documents.types'
import { useCaseDocumentRequests } from '../../features/documentRequests/useDocumentRequests'
import { DocumentRequestStatus } from '../../features/documentRequests/documentRequest.types'
import { useClientBusinesses } from '../../features/businesses/useClientBusinesses'
import { apiErrorMessage } from '../../services/http/apiError'

import {
  CaseStatus,
  caseStatusLabels,
  nextCaseStatuses,
} from '../../features/cases/case.types'

import TaxCaseInformation from './taxCaseDetails/TaxCaseInformation'
import TaxCaseEditForm from './taxCaseDetails/TaxCaseEditForm'
import TaxCaseDocuments from './taxCaseDetails/TaxCaseDocuments'
import TaxCaseChecklist from './taxCaseDetails/TaxCaseChecklist'

import '@theme/pages/staff/StaffTaxCaseDetailsPage.css'

type Tab = 'overview' | 'checklist' | 'documents'

const seenKey = (caseId: string, tab: Tab) =>
  `taxservices_case_seen:${caseId}:${tab}`

function readSeen(caseId: string, tab: Tab): string | null {
  try {
    return localStorage.getItem(seenKey(caseId, tab))
  } catch {
    return null
  }
}

function markSeen(caseId: string, tab: Tab) {
  try {
    localStorage.setItem(seenKey(caseId, tab), new Date().toISOString())
  } catch {
    // Private mode: the "new" marks just do not persist.
  }
}

function latest(dates: (string | null | undefined)[]): string | null {
  return dates.reduce<string | null>(
    (max, date) => (date && (!max || date > max) ? date : max),
    null
  )
}

export default function StaffTaxCaseDetailsPage() {
  const { id } = useParams<{ id: string }>()

  const location = useLocation()

  const navigationState = location.state as
    | {
        from?: string
      }
    | null

  const {
    data: taxCase,
    isLoading,
    isError,
  } = useTaxCase(id)

  const {
    data: client,
    isLoading: isClientLoading,
    isError: isClientError,
  } = useClient(taxCase?.clientId)

  const {
    data: employees,
    isLoading: areEmployeesLoading,
    isError: areEmployeesError,
  } = useEmployeeOptions()

  const {
    data: services,
    isLoading: areServicesLoading,
    isError: areServicesError,
  } = useServices()

  const {
    data: documents,
    isLoading: areDocumentsLoading,
    isError: areDocumentsError,
  } = useTaxCaseDocuments(id)

  const { data: businesses } = useClientBusinesses(
    taxCase?.clientId
  )

  const { data: documentRequests } =
    useCaseDocumentRequests(id)

  // One section at a time, so the work is never far down the page.
  const [chosenTab, setChosenTab] = useState<Tab | null>(null)
  const [isEditing, setIsEditing] = useState(false)

  const updateTaxCase = useUpdateTaxCase()
  const uploadDocument = useUploadClientDocument()
  const deleteDocument = useDeleteClientDocument()
  const reviewDocument = useReviewDocument()
  const updateVisibility = useUpdateDocumentVisibility()

  const [businessId, setBusinessId] = useState('')
  const [uploadCategory, setUploadCategory] =
    useState<DocumentCategory>(DocumentCategory.TaxReturn)
  const [uploadVisibleToClient, setUploadVisibleToClient] =
    useState(true)
  const [uploadRequestSignature, setUploadRequestSignature] =
    useState(false)

  const [taxYear, setTaxYear] = useState(
    new Date().getFullYear()
  )

  const [status, setStatus] = useState<CaseStatus>(
    CaseStatus.Open
  )

  const [description, setDescription] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [serviceId, setServiceId] = useState('')

  const [selectedFile, setSelectedFile] =
    useState<File | null>(null)

  const [downloadingDocumentId, setDownloadingDocumentId] =
    useState<string | null>(null)

  useEffect(() => {
    if (taxCase) {
      setTaxYear(taxCase.taxYear)
      setStatus(taxCase.status)
      setDescription(taxCase.description)
      setEmployeeId(taxCase.employeeId ?? '')
      setBusinessId(taxCase.businessId ?? '')
      setServiceId(taxCase.serviceId)
    }
  }, [taxCase])

  function handleSaveChanges() {
    if (!taxCase || !id || !serviceId) {
      return
    }

    updateTaxCase.mutate(
      {
        id,
        request: {
          serviceId,
          employeeId: employeeId || null,
          businessId: businessId || null,
          taxYear,
          status,
          description: description.trim(),
        },
      },
      {
        onSuccess: () => setIsEditing(false),
      }
    )
  }

  async function handleUploadDocument() {
    if (!taxCase || !id || !selectedFile) {
      return
    }

    try {
      await uploadDocument.mutateAsync({
        clientId: taxCase.clientId,
        taxCaseId: id,
        file: selectedFile,
        category: uploadCategory,
        isVisibleToClient: uploadVisibleToClient,
        requestSignature: uploadRequestSignature,
      })

      setSelectedFile(null)
      setUploadRequestSignature(false)
    } catch {
      // Error state is displayed below.
    }
  }

  async function handleDownload(
    documentId: string,
    fileName: string
  ) {
    try {
      setDownloadingDocumentId(documentId)

      await downloadClientDocument(
        documentId,
        fileName
      )
    } finally {
      setDownloadingDocumentId(null)
    }
  }

  async function handleDeleteDocument(
    documentId: string,
    fileName: string
  ) {
    if (!taxCase || !id) {
      return
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${fileName}"?`
    )

    if (!confirmed) {
      return
    }

    try {
      await deleteDocument.mutateAsync({
        documentId,
        clientId: taxCase.clientId,
        taxCaseId: id,
      })
    } catch {
      // Error state is displayed below.
    }
  }

  async function handleReview(
    documentId: string,
    accepted: boolean,
    note?: string
  ) {
    try {
      await reviewDocument.mutateAsync({
        documentId,
        taxCaseId: id,
        request: { accepted, note: note || null },
      })
    } catch {
      // Error state is displayed below.
    }
  }

  function handleToggleVisibility(document: DocumentItem) {
    updateVisibility.mutate({
      documentId: document.id,
      taxCaseId: id,
      isVisibleToClient: !document.isVisibleToClient,
    })
  }

  const hasFilesToReview =
    documents?.some(
      (document) =>
        document.source === DocumentSource.Client &&
        document.reviewStatus === DocumentReviewStatus.Pending
    ) ?? false

  // Files waiting for a review open first; otherwise the checklist.
  const activeTab: Tab =
    chosenTab ?? (hasFilesToReview ? 'documents' : 'checklist')

  // What is on screen now counts as seen.
  useEffect(() => {
    if (id) {
      markSeen(id, activeTab)
    }
  }, [id, activeTab, documents, documentRequests, taxCase])

  if (isLoading) {
    return (
      <section className="staff-tax-case-details">
        <div className="staff-tax-case-details__container">
          <p className="staff-tax-case-details__state">
            Loading tax case...
          </p>
        </div>
      </section>
    )
  }

  if (isError || !taxCase) {
    return (
      <section className="staff-tax-case-details">
        <div className="staff-tax-case-details__container">
          <p className="staff-tax-case-details__state staff-tax-case-details__state--error">
            Tax case could not be loaded.
          </p>
        </div>
      </section>
    )
  }

  const backTo =
    navigationState?.from ??
    `/staff/clients/${taxCase.clientId}/cases`

  const backLabel =
    navigationState?.from === '/staff/documents'
      ? 'Back to Documents'
      : 'Back to Client Cases'

  const assignedEmployee = employees?.find(
    (employee) => employee.id === taxCase.employeeId
  )

  const activeEmployees = employees?.filter(
    (employee) =>
      employee.isActive ||
      employee.id === taxCase.employeeId
  )

  const availableServices = services?.filter(
    (service) =>
      service.isActive ||
      service.id === taxCase.serviceId
  )

  const hasChanges =
    serviceId !== taxCase.serviceId ||
    taxYear !== taxCase.taxYear ||
    status !== taxCase.status ||
    description.trim() !== taxCase.description ||
    employeeId !== (taxCase.employeeId ?? '') ||
    businessId !== (taxCase.businessId ?? '')

  // Active businesses, and the one already on the case even if its link ended.
  const caseBusinesses = businesses?.filter(
    (business) =>
      business.isActive ||
      business.businessId === taxCase.businessId
  )

  const isClosed =
    taxCase.status === CaseStatus.Completed ||
    taxCase.status === CaseStatus.Cancelled

  const toReviewCount =
    documents?.filter(
      (document) =>
        document.source === DocumentSource.Client &&
        document.reviewStatus === DocumentReviewStatus.Pending
    ).length ?? 0

  const stillNeeded =
    documentRequests?.filter(
      (request) =>
        request.status === DocumentRequestStatus.Open ||
        request.status === DocumentRequestStatus.Submitted
    ) ?? []

  const stillNeededCount = stillNeeded.length

  const tab = activeTab

  // When something changed in a tab since this user last opened it,
  // the tab shows a "new" mark.
  const lastChange: Record<Tab, string | null> = {
    checklist: latest(
      documentRequests?.flatMap((request) => [
        request.createdAt,
        request.fulfilledAt,
        ...request.documents.map((file) => file.uploadedAt),
      ]) ?? []
    ),
    documents: latest(
      documents?.flatMap((document) => [
        document.uploadedAt,
        document.reviewedAt,
      ]) ?? []
    ),
    overview: null,
  }

  const hasNews = (key: Tab) => {
    if (key === tab) return false
    const seen = readSeen(taxCase.id, key)
    const changed = lastChange[key]
    return Boolean(seen && changed && changed > seen)
  }

  const tabs: {
    key: Tab
    label: string
    count?: number
    countTitle?: string
  }[] = [
    {
      key: 'checklist',
      label: 'Documents needed',
      count: stillNeededCount,
      countTitle: 'Requests still open',
    },
    {
      key: 'documents',
      label: 'Files & review',
      count: toReviewCount,
      countTitle: 'Files waiting for your review',
    },
    { key: 'overview', label: 'Case details' },
  ]

  return (
    <section className="staff-tax-case-details">
      <div className="staff-tax-case-details__container">
        <div className="staff-tax-case-details__header">
          <div>
            <span className="staff-tax-case-details__eyebrow">
              TAX CASE
            </span>

            <h1 className="staff-tax-case-details__title">
              Tax Case Details
            </h1>

            <p className="staff-tax-case-details__subtitle">
              {taxCase.serviceName} · {taxCase.taxYear} ·{' '}
              {taxCase.clientName}
              {taxCase.businessName
                ? ` (${taxCase.businessName})`
                : ''}{' '}
              <span className="staff-tax-case-details__status-pill">
                {caseStatusLabels[taxCase.status]}
              </span>
            </p>
          </div>

          <Link
            to={backTo}
            className="staff-tax-case-details__back-link"
          >
            {backLabel}
          </Link>
        </div>

        <div
          className="staff-tax-case-details__tabs"
          role="tablist"
        >
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              className={
                tab === item.key
                  ? 'staff-tax-case-details__tab staff-tax-case-details__tab--active'
                  : 'staff-tax-case-details__tab'
              }
              onClick={() => setChosenTab(item.key)}
            >
              {item.label}
              {item.count ? (
                <span
                  className="staff-tax-case-details__tab-count"
                  title={item.countTitle}
                >
                  {item.count}
                </span>
              ) : null}
              {hasNews(item.key) && (
                <span
                  className="staff-tax-case-details__tab-new"
                  title="Changed since you last looked"
                >
                  New
                </span>
              )}
            </button>
          ))}
        </div>

        {tab === 'overview' && !isEditing && (
          <div className="staff-tax-case-details__overview-actions">
            <button
              type="button"
              className="staff-tax-case-details__save-button"
              onClick={() => {
                updateTaxCase.reset()
                setIsEditing(true)
              }}
            >
              Edit case
            </button>
          </div>
        )}

        {/* Case Information */}
        {tab === 'overview' && !isEditing && (
        <TaxCaseInformation
          taxCase={taxCase}
          client={client}
          assignedEmployee={assignedEmployee}
          isClientLoading={isClientLoading}
          isClientError={isClientError}
          areEmployeesLoading={areEmployeesLoading}
          areEmployeesError={areEmployeesError}
          areServicesError={areServicesError}
        />
        )}

        {/* Edit Tax Case */}
        {tab === 'overview' && isEditing && (
        <TaxCaseEditForm
          serviceId={serviceId}
          setServiceId={setServiceId}
          taxYear={taxYear}
          setTaxYear={setTaxYear}
          status={status}
          setStatus={setStatus}
          statusOptions={nextCaseStatuses(taxCase.status)}
          outstandingRequests={stillNeeded.map((request) => request.title)}
          businessId={businessId}
          setBusinessId={setBusinessId}
          businesses={caseBusinesses}
          employeeId={employeeId}
          setEmployeeId={setEmployeeId}
          description={description}
          setDescription={setDescription}
          availableServices={availableServices}
          activeEmployees={activeEmployees}
          areServicesLoading={areServicesLoading}
          areServicesError={areServicesError}
          areEmployeesLoading={areEmployeesLoading}
          areEmployeesError={areEmployeesError}
          isSaving={updateTaxCase.isPending}
          hasChanges={hasChanges}
          isSuccess={updateTaxCase.isSuccess}
          isError={updateTaxCase.isError}
          errorMessage={apiErrorMessage(
            updateTaxCase.error,
            'Failed to update tax case.'
          )}
          onSave={handleSaveChanges}
          onCancel={() => setIsEditing(false)}
        />
        )}

        {/* Documents needed from the client */}
        {tab === 'checklist' && (
        <TaxCaseChecklist
          taxCaseId={taxCase.id}
          isClosed={isClosed}
        />
        )}

        {/* Documents */}
        {tab === 'documents' && (
        <TaxCaseDocuments
          documents={documents}
          areDocumentsLoading={areDocumentsLoading}
          areDocumentsError={areDocumentsError}
          canUpload={taxCase.status !== CaseStatus.Cancelled}
          canDelete={
            taxCase.status !== CaseStatus.Completed &&
            taxCase.status !== CaseStatus.Cancelled
          }
          selectedFile={selectedFile}
          setSelectedFile={setSelectedFile}
          uploadCategory={uploadCategory}
          setUploadCategory={setUploadCategory}
          uploadVisibleToClient={uploadVisibleToClient}
          setUploadVisibleToClient={setUploadVisibleToClient}
          uploadRequestSignature={uploadRequestSignature}
          setUploadRequestSignature={setUploadRequestSignature}
          isUploading={uploadDocument.isPending}
          uploadSuccess={uploadDocument.isSuccess}
          uploadSuccessText={
            uploadDocument.variables?.requestSignature &&
            uploadDocument.variables.isVisibleToClient !== false
              ? 'Document uploaded and the client was asked to sign it.'
              : 'Document uploaded successfully.'
          }
          uploadErrorMessage={
            uploadDocument.isError
              ? apiErrorMessage(uploadDocument.error, 'Failed to upload document.')
              : null
          }
          isDeleting={deleteDocument.isPending}
          deletingDocumentId={deleteDocument.variables?.documentId}
          deleteErrorMessage={
            deleteDocument.isError
              ? apiErrorMessage(deleteDocument.error, 'Failed to delete document.')
              : null
          }
          downloadingDocumentId={downloadingDocumentId}
          isReviewing={reviewDocument.isPending}
          reviewErrorMessage={
            reviewDocument.isError
              ? apiErrorMessage(reviewDocument.error, 'Failed to review document.')
              : updateVisibility.isError
                ? apiErrorMessage(updateVisibility.error, 'Failed to change who can see the document.')
                : null
          }
          onUpload={handleUploadDocument}
          onDownload={handleDownload}
          onDelete={handleDeleteDocument}
          onReview={handleReview}
          onToggleVisibility={handleToggleVisibility}
        />
        )}
      </div>
    </section>
  )
}