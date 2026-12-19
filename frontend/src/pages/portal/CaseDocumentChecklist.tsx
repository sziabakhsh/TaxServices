import { useState } from 'react'

import {
  DocumentRequestStatus,
  documentRequestStatusLabels,
} from '../../features/documentRequests/documentRequest.types'
import type { DocumentRequest } from '../../features/documentRequests/documentRequest.types'
import { useMyCaseDocumentRequests } from '../../features/documentRequests/useDocumentRequests'
import {
  documentCategoryLabels,
  DocumentReviewStatus,
  documentReviewStatusLabels,
} from '../../features/documents/documents.types'
import { useUploadDocument } from '../../features/documents/useUploadDocument'
import { useDeleteMyDocument } from '../../features/documents/useMyDocumentChanges'
import { apiErrorMessage } from '../../services/http/apiError'

type CaseDocumentChecklistProps = {
  taxCaseId: string
  acceptsDocuments: boolean
}

/**
 * The documents the accountant asked for in this case, each with its own
 * upload, so a file always reaches the request it answers.
 */
export default function CaseDocumentChecklist({
  taxCaseId,
  acceptsDocuments,
}: CaseDocumentChecklistProps) {
  const {
    data: requests,
    isLoading,
    isError,
  } = useMyCaseDocumentRequests(taxCaseId)

  if (isLoading) {
    return (
      <div className="case-details__card case-details__checklist">
        <div className="case-details__state">Loading the documents we need...</div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="case-details__card case-details__checklist">
        <div className="case-details__state case-details__state--error">
          We couldn't load the documents we need.
        </div>
      </div>
    )
  }

  if (!requests || requests.length === 0) {
    return null
  }

  const outstanding = requests.filter(
    (request) => request.status === DocumentRequestStatus.Open
  ).length

  return (
    <div className="case-details__card case-details__checklist">
      <div className="case-details__checklist-header">
        <h2 className="case-details__checklist-title">Documents we need</h2>

        <p className="case-details__checklist-summary">
          {outstanding === 0
            ? 'You have sent everything we asked for. Thank you!'
            : `${outstanding} of ${requests.length} still needed.`}
        </p>
      </div>

      <ul className="case-details__checklist-list">
        {requests.map((request) => (
          <ChecklistLine
            key={request.id}
            request={request}
            acceptsDocuments={acceptsDocuments}
          />
        ))}
      </ul>
    </div>
  )
}

function ChecklistLine({
  request,
  acceptsDocuments,
}: {
  request: DocumentRequest
  acceptsDocuments: boolean
}) {
  const upload = useUploadDocument()
  const removeDocument = useDeleteMyDocument()
  const [file, setFile] = useState<File | null>(null)
  const [inputKey, setInputKey] = useState(0)

  const canUpload =
    acceptsDocuments &&
    (request.status === DocumentRequestStatus.Open ||
      request.status === DocumentRequestStatus.Submitted)

  const lastRejected = [...request.documents]
    .reverse()
    .find((document) => document.reviewStatus === DocumentReviewStatus.Rejected)

  async function handleUpload() {
    if (!file) {
      return
    }

    try {
      await upload.mutateAsync({
        documentRequestId: request.id,
        file,
      })

      setFile(null)
      setInputKey((key) => key + 1)
    } catch {
      // Shown below.
    }
  }

  return (
    <li
      className={`case-details__checklist-item case-details__checklist-item--${DocumentRequestStatus[
        request.status
      ].toLowerCase()}`}
    >
      <div className="case-details__checklist-line">
        <div>
          <strong className="case-details__checklist-name">
            {request.title}
          </strong>

          <span className="case-details__checklist-category">
            {documentCategoryLabels[request.category] ?? 'Other'}
          </span>

          {request.note && (
            <p className="case-details__checklist-note">{request.note}</p>
          )}
        </div>

        <span className="case-details__checklist-status">
          {documentRequestStatusLabels[request.status]}
        </span>
      </div>

      {request.status === DocumentRequestStatus.Open && lastRejected?.reviewNote && (
        <p className="case-details__checklist-rejected">
          We could not use "{lastRejected.fileName}": {lastRejected.reviewNote}
        </p>
      )}

      {request.documents.length > 0 && (
        <ul className="case-details__checklist-files">
          {request.documents.map((document) => (
            <li key={document.id}>
              {document.fileName} —{' '}
              {documentReviewStatusLabels[document.reviewStatus]}
              {document.reviewStatus === DocumentReviewStatus.Pending && (
                <button
                  type="button"
                  className="case-details__checklist-remove"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Remove "${document.fileName}"? You can send the right file afterwards.`
                      )
                    ) {
                      removeDocument.mutate(document.id)
                    }
                  }}
                  disabled={removeDocument.isPending}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {canUpload && (
        <div className="case-details__checklist-upload">
          <input
            key={inputKey}
            type="file"
            aria-label={`File for ${request.title}`}
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null)
              upload.reset()
            }}
            disabled={upload.isPending}
          />

          <button
            type="button"
            className="case-details__checklist-button"
            onClick={handleUpload}
            disabled={!file || upload.isPending}
          >
            {upload.isPending ? 'Uploading...' : 'Send'}
          </button>
        </div>
      )}

      {upload.isError && (
        <p className="case-details__checklist-rejected">
          {apiErrorMessage(upload.error, 'We could not upload your file.')}
        </p>
      )}

      {removeDocument.isError && (
        <p className="case-details__checklist-rejected">
          {apiErrorMessage(removeDocument.error, 'We could not remove this file.')}
        </p>
      )}
    </li>
  )
}
