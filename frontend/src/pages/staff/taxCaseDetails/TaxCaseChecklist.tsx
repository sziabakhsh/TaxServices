import { FormEvent, useState } from 'react'

import {
  DocumentRequestStatus,
  documentRequestStatusLabels,
} from '../../../features/documentRequests/documentRequest.types'
import {
  useCancelDocumentRequest,
  useCaseDocumentRequests,
  useCreateDocumentRequest,
} from '../../../features/documentRequests/useDocumentRequests'
import {
  DocumentCategory,
  clientDocumentCategories,
  documentCategoryLabels,
  documentReviewStatusLabels,
} from '../../../features/documents/documents.types'
import { apiErrorMessage } from '../../../services/http/apiError'

type TaxCaseChecklistProps = {
  taxCaseId: string
  isClosed: boolean
}

/**
 * The documents staff needs from the client for this case. An open line
 * puts the case on "Waiting for Client"; once every line is answered it is
 * back "In Progress".
 */
export default function TaxCaseChecklist({
  taxCaseId,
  isClosed,
}: TaxCaseChecklistProps) {
  const { data: requests, isLoading, isError } =
    useCaseDocumentRequests(taxCaseId)

  const createRequest = useCreateDocumentRequest()
  const cancelRequest = useCancelDocumentRequest()

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<DocumentCategory>(
    DocumentCategory.IncomeSlip
  )
  const [note, setNote] = useState('')

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      await createRequest.mutateAsync({
        taxCaseId,
        title: title.trim(),
        category,
        note: note.trim() || null,
      })

      setTitle('')
      setNote('')
    } catch {
      // Shown below.
    }
  }

  function handleCancel(id: string, lineTitle: string) {
    if (!window.confirm(`"${lineTitle}" is no longer needed?`)) {
      return
    }

    cancelRequest.mutate({ id, taxCaseId })
  }

  return (
    <div className="staff-tax-case-details__card">
      <h2 className="staff-tax-case-details__section-title">
        Documents needed from the client
      </h2>

      <p className="staff-tax-case-details__section-description">
        Ask for each document separately. The client sees this list in
        the portal, uploads against each line, and gets an email when the
        case starts waiting for them.
      </p>

      {isLoading && (
        <p className="staff-tax-case-details__state">Loading checklist...</p>
      )}

      {isError && (
        <p className="staff-tax-case-details__error">
          The checklist could not be loaded.
        </p>
      )}

      {requests && requests.length === 0 && (
        <p className="staff-tax-case-details__state">
          Nothing requested yet.
        </p>
      )}

      {requests && requests.length > 0 && (
        <div className="staff-tax-case-details__documents-wrapper">
          <table className="staff-tax-case-details__documents-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Category</th>
                <th>Status</th>
                <th>Files</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td>
                    <strong>{request.title}</strong>
                    {request.note && <div>{request.note}</div>}
                  </td>
                  <td>{documentCategoryLabels[request.category]}</td>
                  <td>
                    <span
                      className={`staff-tax-case-details__badge staff-tax-case-details__badge--${DocumentRequestStatus[
                        request.status
                      ].toLowerCase()}`}
                    >
                      {documentRequestStatusLabels[request.status]}
                    </span>
                  </td>
                  <td>
                    {request.documents.length === 0
                      ? '—'
                      : request.documents.map((document) => (
                          <div key={document.id}>
                            {document.fileName} —{' '}
                            {documentReviewStatusLabels[document.reviewStatus]}
                          </div>
                        ))}
                  </td>
                  <td>
                    {(request.status === DocumentRequestStatus.Open ||
                      request.status === DocumentRequestStatus.Submitted) && (
                      <button
                        type="button"
                        className="staff-tax-case-details__delete-button"
                        onClick={() => handleCancel(request.id, request.title)}
                        disabled={cancelRequest.isPending}
                      >
                        Not needed
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!isClosed && (
        <form
          className="staff-tax-case-details__edit-grid staff-tax-case-details__checklist-form"
          onSubmit={handleAdd}
        >
          <div className="staff-tax-case-details__field">
            <label
              htmlFor="request-title"
              className="staff-tax-case-details__label"
            >
              Document to ask for
            </label>

            <input
              id="request-title"
              type="text"
              className="staff-tax-case-details__input"
              placeholder="e.g. T4 from your employer"
              value={title}
              maxLength={200}
              onChange={(event) => setTitle(event.target.value)}
              disabled={createRequest.isPending}
              required
            />
          </div>

          <div className="staff-tax-case-details__field">
            <label
              htmlFor="request-category"
              className="staff-tax-case-details__label"
            >
              Category
            </label>

            <select
              id="request-category"
              className="staff-tax-case-details__select"
              value={category}
              onChange={(event) =>
                setCategory(Number(event.target.value) as DocumentCategory)
              }
              disabled={createRequest.isPending}
            >
              {clientDocumentCategories.map((value) => (
                <option key={value} value={value}>
                  {documentCategoryLabels[value]}
                </option>
              ))}
            </select>
          </div>

          <div className="staff-tax-case-details__field staff-tax-case-details__field--description">
            <label
              htmlFor="request-note"
              className="staff-tax-case-details__label"
            >
              Note for the client (optional)
            </label>

            <input
              id="request-note"
              type="text"
              className="staff-tax-case-details__input"
              value={note}
              maxLength={1000}
              onChange={(event) => setNote(event.target.value)}
              disabled={createRequest.isPending}
            />
          </div>

          <div className="staff-tax-case-details__actions">
            <button
              type="submit"
              className="staff-tax-case-details__save-button"
              disabled={createRequest.isPending || !title.trim()}
            >
              {createRequest.isPending ? 'Adding...' : 'Ask for this document'}
            </button>
          </div>
        </form>
      )}

      {createRequest.isError && (
        <p className="staff-tax-case-details__error">
          {apiErrorMessage(createRequest.error, 'Unable to add the request.')}
        </p>
      )}

      {cancelRequest.isError && (
        <p className="staff-tax-case-details__error">
          {apiErrorMessage(cancelRequest.error, 'Unable to cancel the request.')}
        </p>
      )}
    </div>
  )
}
