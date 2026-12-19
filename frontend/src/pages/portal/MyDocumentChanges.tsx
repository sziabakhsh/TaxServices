import { useState } from 'react'

import {
  clientDocumentCategories,
  documentCategoryLabels,
  type DocumentCategory,
  type DocumentItem,
} from '../../features/documents/documents.types'
import {
  useDeleteMyDocument,
  useUpdateMyDocumentDetails,
} from '../../features/documents/useMyDocumentChanges'
import { apiErrorMessage } from '../../services/http/apiError'

/**
 * Edit and Delete for a file the client sent that still waits for a
 * review. After the review the file can no longer be changed.
 */
export default function MyDocumentChanges({
  document,
}: {
  document: DocumentItem
}) {
  const deleteDocument = useDeleteMyDocument()
  const updateDetails = useUpdateMyDocumentDetails()

  const [isEditing, setIsEditing] = useState(false)
  const [category, setCategory] = useState<DocumentCategory>(
    document.category
  )
  const [taxYear, setTaxYear] = useState<number>(
    document.taxYear ?? new Date().getFullYear() - 1
  )

  const busy = deleteDocument.isPending || updateDetails.isPending
  const error = deleteDocument.error ?? updateDetails.error

  function remove() {
    const confirmed = window.confirm(
      `Remove "${document.fileName}"? You can upload the right file afterwards.`
    )

    if (confirmed) {
      deleteDocument.mutate(document.id)
    }
  }

  async function save() {
    try {
      await updateDetails.mutateAsync({
        id: document.id,
        category,
        taxYear: document.taxCaseId ? null : taxYear,
      })
      setIsEditing(false)
    } catch {
      // Shown below.
    }
  }

  return (
    <div className="documents-page__changes">
      {isEditing ? (
        <div className="documents-page__edit">
          <select
            className="documents-page__input"
            value={category}
            onChange={(event) =>
              setCategory(Number(event.target.value) as DocumentCategory)
            }
            disabled={busy}
            aria-label="What is it?"
          >
            {clientDocumentCategories.map((value) => (
              <option key={value} value={value}>
                {documentCategoryLabels[value]}
              </option>
            ))}
          </select>

          {!document.taxCaseId && (
            <input
              className="documents-page__input documents-page__edit-year"
              type="number"
              min={2000}
              max={2100}
              value={taxYear}
              onChange={(event) => setTaxYear(Number(event.target.value))}
              disabled={busy}
              aria-label="Tax year"
            />
          )}

          <div className="documents-page__edit-actions">
            <button
              type="button"
              className="documents-page__link-button"
              onClick={() => setIsEditing(false)}
              disabled={busy}
            >
              Cancel
            </button>

            <button
              type="button"
              className="documents-page__download"
              onClick={save}
              disabled={busy || taxYear < 2000 || taxYear > 2100}
            >
              {updateDetails.isPending ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      ) : (
        <div className="documents-page__edit-actions">
          <button
            type="button"
            className="documents-page__link-button"
            onClick={() => setIsEditing(true)}
            disabled={busy}
          >
            Edit
          </button>

          <button
            type="button"
            className="documents-page__link-button documents-page__link-button--danger"
            onClick={remove}
            disabled={busy}
          >
            {deleteDocument.isPending ? 'Removing...' : 'Delete'}
          </button>
        </div>
      )}

      {error && (
        <div className="documents-page__review-note">
          {apiErrorMessage(error, 'We could not change this file.')}
        </div>
      )}
    </div>
  )
}
