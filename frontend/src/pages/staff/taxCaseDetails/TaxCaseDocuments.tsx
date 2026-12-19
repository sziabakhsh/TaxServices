import { useState } from 'react'

import {
  DocumentCategory,
  DocumentReviewStatus,
  DocumentSource,
  allDocumentCategories,
  documentCategoryLabels,
  documentReviewStatusLabels,
} from '../../../features/documents/documents.types'
import type { DocumentItem } from '../../../features/documents/documents.types'
import StaffDocumentSignature from '../../../features/signatures/StaffDocumentSignature'

function formatFileSize(fileSize: number) {
  if (fileSize < 1024) return `${fileSize} B`
  if (fileSize < 1024 * 1024) return `${(fileSize / 1024).toFixed(1)} KB`
  return `${(fileSize / (1024 * 1024)).toFixed(1)} MB`
}

/** Files from the client that wait for a review come first. */
function sortForReview(documents: DocumentItem[]) {
  const waits = (document: DocumentItem) =>
    document.source === DocumentSource.Client &&
    document.reviewStatus === DocumentReviewStatus.Pending

  return [...documents].sort(
    (a, b) => Number(waits(b)) - Number(waits(a))
  )
}

function formatUploadDate(uploadedAt: string) {
  return new Date(uploadedAt).toLocaleDateString()
}

interface TaxCaseDocumentsProps {
  documents?: DocumentItem[]
  areDocumentsLoading: boolean
  areDocumentsError: boolean
  canUpload: boolean
  canDelete: boolean
  selectedFile: File | null
  setSelectedFile: (file: File | null) => void
  uploadCategory: DocumentCategory
  setUploadCategory: (category: DocumentCategory) => void
  uploadVisibleToClient: boolean
  setUploadVisibleToClient: (visible: boolean) => void
  uploadRequestSignature: boolean
  setUploadRequestSignature: (request: boolean) => void
  isUploading: boolean
  uploadSuccess: boolean
  uploadSuccessText: string
  uploadErrorMessage: string | null
  isDeleting: boolean
  deletingDocumentId?: string
  deleteErrorMessage: string | null
  downloadingDocumentId: string | null
  isReviewing: boolean
  reviewErrorMessage: string | null
  onUpload: () => void
  onDownload: (documentId: string, fileName: string) => void
  onDelete: (documentId: string, fileName: string) => void
  onReview: (documentId: string, accepted: boolean, note?: string) => Promise<void>
  onToggleVisibility: (document: DocumentItem) => void
}

export default function TaxCaseDocuments({
  documents, areDocumentsLoading, areDocumentsError, canUpload, canDelete,
  selectedFile, setSelectedFile, uploadCategory, setUploadCategory,
  uploadVisibleToClient, setUploadVisibleToClient,
  uploadRequestSignature, setUploadRequestSignature,
  isUploading, uploadSuccess, uploadSuccessText, uploadErrorMessage,
  isDeleting, deletingDocumentId, deleteErrorMessage, downloadingDocumentId,
  isReviewing, reviewErrorMessage,
  onUpload, onDownload, onDelete, onReview, onToggleVisibility,
}: TaxCaseDocumentsProps) {
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [rejectNote, setRejectNote] = useState('')

  async function confirmReject(documentId: string) {
    await onReview(documentId, false, rejectNote.trim())
    setRejectingId(null)
    setRejectNote('')
  }

  return (
    <div className="staff-tax-case-details__card">
          <h2 className="staff-tax-case-details__section-title">
            Documents
          </h2>

          <p className="staff-tax-case-details__section-description">
            Review what the client sent, and share files with the client
            or keep them internal.
          </p>

          {canUpload ? (
          <div className="staff-tax-case-details__document-upload">
            <div className="staff-tax-case-details__document-file">
              <label
                htmlFor="caseDocument"
                className="staff-tax-case-details__label"
              >
                Select File
              </label>

              <input
                id="caseDocument"
                type="file"
                className="staff-tax-case-details__file-input"
                onChange={(event) =>
                  setSelectedFile(
                    event.target.files?.[0] ?? null
                  )
                }
                disabled={isUploading}
              />
            </div>

            <div className="staff-tax-case-details__document-file">
              <label
                htmlFor="caseDocumentCategory"
                className="staff-tax-case-details__label"
              >
                Category
              </label>

              <select
                id="caseDocumentCategory"
                className="staff-tax-case-details__select"
                value={uploadCategory}
                onChange={(event) => {
                  const category = Number(event.target.value) as DocumentCategory
                  setUploadCategory(category)
                  // Working papers are internal by default.
                  setUploadVisibleToClient(category !== DocumentCategory.WorkingPaper)
                }}
                disabled={isUploading}
              >
                {allDocumentCategories.map((value) => (
                  <option key={value} value={value}>
                    {documentCategoryLabels[value]}
                  </option>
                ))}
              </select>
            </div>

            <label className="staff-tax-case-details__checkbox">
              <input
                type="checkbox"
                checked={uploadVisibleToClient}
                onChange={(event) =>
                  setUploadVisibleToClient(event.target.checked)
                }
                disabled={isUploading}
              />
              Client can see it
            </label>

            <label
              className="staff-tax-case-details__checkbox"
              title={uploadVisibleToClient ? undefined : 'The client must see the file to sign it.'}
            >
              <input
                type="checkbox"
                checked={uploadVisibleToClient && uploadRequestSignature}
                onChange={(event) =>
                  setUploadRequestSignature(event.target.checked)
                }
                disabled={isUploading || !uploadVisibleToClient}
              />
              Ask the client to sign
            </label>

            <button
              type="button"
              className="staff-tax-case-details__upload-button"
              onClick={onUpload}
              disabled={
                !selectedFile ||
                isUploading
              }
            >
              {isUploading
                ? 'Uploading...'
                : 'Upload Document'}
            </button>
          </div>
          ) : (
            <p className="staff-tax-case-details__state">
              A cancelled case takes no new documents.
            </p>
          )}

          {uploadSuccess && (
            <p className="staff-tax-case-details__success">
              {uploadSuccessText}
            </p>
          )}

          {uploadErrorMessage && (
            <p className="staff-tax-case-details__error">
              {uploadErrorMessage}
            </p>
          )}

          {deleteErrorMessage && (
            <p className="staff-tax-case-details__error">
              {deleteErrorMessage}
            </p>
          )}

          {reviewErrorMessage && (
            <p className="staff-tax-case-details__error">
              {reviewErrorMessage}
            </p>
          )}

          {areDocumentsLoading && (
            <p className="staff-tax-case-details__state">
              Loading documents...
            </p>
          )}

          {areDocumentsError && (
            <p className="staff-tax-case-details__error">
              Documents could not be loaded.
            </p>
          )}

          {!areDocumentsLoading &&
            !areDocumentsError &&
            documents?.length === 0 && (
              <p className="staff-tax-case-details__state">
                No documents are attached to this tax case.
              </p>
            )}

          {!areDocumentsLoading &&
            !areDocumentsError &&
            documents &&
            documents.length > 0 && (
              <div className="staff-tax-case-details__documents-wrapper">
                {!canDelete && (
                  <p className="staff-tax-case-details__locked-note">
                    This case is closed, so its files are kept. Reopen the case to delete one.
                  </p>
                )}
                <table className="staff-tax-case-details__documents-table">
                  <thead>
                    <tr>
                      <th>File</th>
                      <th>Category</th>
                      <th>From</th>
                      <th>Review</th>
                      <th>Signature</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {sortForReview(documents).map((document) => {
                      const fromClient = document.source === DocumentSource.Client

                      return (
                      <tr key={document.id}>
                        <td>
                          <strong className="staff-tax-case-details__file-name">
                            {document.fileName}
                          </strong>
                          {document.documentRequestTitle && (
                            <div className="staff-tax-case-details__file-meta">
                              For: {document.documentRequestTitle}
                            </div>
                          )}
                          <div className="staff-tax-case-details__file-meta">
                            {formatFileSize(document.fileSize)} ·{' '}
                            {formatUploadDate(document.uploadedAt)}
                          </div>
                        </td>

                        <td>
                          {documentCategoryLabels[document.category] ?? 'Other'}
                        </td>

                        <td>
                          {fromClient ? 'Client' : 'Staff'}
                          {!fromClient && (
                            <div>
                              {document.isVisibleToClient
                                ? 'Shared with client'
                                : 'Internal'}
                            </div>
                          )}
                        </td>

                        <td>
                          {fromClient ? (
                            <>
                              <span
                                className={`staff-tax-case-details__badge staff-tax-case-details__badge--${DocumentReviewStatus[
                                  document.reviewStatus
                                ].toLowerCase()}`}
                              >
                                {documentReviewStatusLabels[document.reviewStatus]}
                              </span>
                              {document.reviewNote && (
                                <div>{document.reviewNote}</div>
                              )}
                            </>
                          ) : (
                            '—'
                          )}
                        </td>

                        <td className="staff-tax-case-details__signature-cell">
                          {!fromClient && document.isVisibleToClient ? (
                            <StaffDocumentSignature documentId={document.id} />
                          ) : (
                            '—'
                          )}
                        </td>

                        <td>
                          <div className="staff-tax-case-details__document-actions">
                            <button
                              type="button"
                              className="staff-tax-case-details__download-button"
                              onClick={() =>
                                onDownload(
                                  document.id,
                                  document.fileName
                                )
                              }
                              disabled={
                                downloadingDocumentId ===
                                  document.id ||
                                isDeleting
                              }
                            >
                              {downloadingDocumentId ===
                              document.id
                                ? 'Downloading...'
                                : 'Download'}
                            </button>

                            {fromClient &&
                              document.reviewStatus !== DocumentReviewStatus.Accepted && (
                                <button
                                  type="button"
                                  className="staff-tax-case-details__download-button"
                                  onClick={() => onReview(document.id, true)}
                                  disabled={isReviewing}
                                >
                                  Accept
                                </button>
                              )}

                            {fromClient &&
                              document.reviewStatus !== DocumentReviewStatus.Rejected && (
                                <button
                                  type="button"
                                  className="staff-tax-case-details__delete-button"
                                  onClick={() => {
                                    setRejectingId(document.id)
                                    setRejectNote('')
                                  }}
                                  disabled={isReviewing}
                                >
                                  Reject
                                </button>
                              )}

                            {!fromClient && (
                              <button
                                type="button"
                                className="staff-tax-case-details__download-button"
                                onClick={() => onToggleVisibility(document)}
                              >
                                {document.isVisibleToClient
                                  ? 'Make internal'
                                  : 'Share with client'}
                              </button>
                            )}

                            {canDelete && (
                            <button
                              type="button"
                              className="staff-tax-case-details__delete-button"
                              onClick={() =>
                                onDelete(
                                  document.id,
                                  document.fileName
                                )
                              }
                              disabled={
                                isDeleting ||
                                downloadingDocumentId ===
                                  document.id
                              }
                            >
                              {isDeleting &&
                              deletingDocumentId === document.id
                                ? 'Deleting...'
                                : 'Delete'}
                            </button>
                            )}
                          </div>

                          {rejectingId === document.id && (
                            <div className="staff-tax-case-details__reject">
                              <input
                                type="text"
                                className="staff-tax-case-details__input"
                                placeholder="Why? The client reads this."
                                value={rejectNote}
                                maxLength={1000}
                                onChange={(event) => setRejectNote(event.target.value)}
                                autoFocus
                              />

                              <button
                                type="button"
                                className="staff-tax-case-details__delete-button"
                                onClick={() => confirmReject(document.id)}
                                disabled={!rejectNote.trim() || isReviewing}
                              >
                                Send rejection
                              </button>

                              <button
                                type="button"
                                className="staff-tax-case-details__download-button"
                                onClick={() => setRejectingId(null)}
                              >
                                Back
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
        </div>
  )
}
