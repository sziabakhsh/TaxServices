import type { Dispatch, SetStateAction } from 'react'
import {
  CaseStatus,
  caseStatusLabels,
} from '../../../features/cases/case.types'
import type { ClientBusiness } from '../../../features/businesses/business.types'
import type { Employee } from '../../../features/employees/employee.types'
import type { Service } from '../../../features/services/service.types'

/** Why "Completed" can't be chosen yet, and what to do about it. */
function completionHint(
  current: CaseStatus | undefined,
  outstandingRequests: string[]
): string | null {
  if (
    current === CaseStatus.InProgress &&
    outstandingRequests.length > 0
  ) {
    return `Completed is available once every line in "Documents needed" is done. Still open: ${outstandingRequests.join(', ')}. Accept their files or remove the lines.`
  }

  switch (current) {
    case CaseStatus.WaitingForClient:
      return 'To complete this case, move it to In Progress first. Lines still open in "Documents needed" keep it waiting for the client: accept their files or remove them.'
    case CaseStatus.Draft:
    case CaseStatus.Open:
      return 'A case is completed from In Progress.'
    default:
      return null
  }
}

type TaxCaseEditFormProps = {
  serviceId: string
  setServiceId: Dispatch<SetStateAction<string>>
  taxYear: number
  setTaxYear: Dispatch<SetStateAction<number>>
  status: CaseStatus
  setStatus: Dispatch<SetStateAction<CaseStatus>>
  statusOptions: CaseStatus[]
  /** Titles of checklist lines still open or waiting for review. */
  outstandingRequests: string[]
  businessId: string
  setBusinessId: Dispatch<SetStateAction<string>>
  businesses: ClientBusiness[] | undefined
  employeeId: string
  setEmployeeId: Dispatch<SetStateAction<string>>
  description: string
  setDescription: Dispatch<SetStateAction<string>>
  availableServices: Service[] | undefined
  activeEmployees: Employee[] | undefined
  areServicesLoading: boolean
  areServicesError: boolean
  areEmployeesLoading: boolean
  areEmployeesError: boolean
  isSaving: boolean
  hasChanges: boolean
  isSuccess: boolean
  isError: boolean
  errorMessage: string
  onSave: () => void
  onCancel?: () => void
}

export default function TaxCaseEditForm({
  serviceId, setServiceId, taxYear, setTaxYear,
  status, setStatus, statusOptions, outstandingRequests, businessId, setBusinessId, businesses,
  employeeId, setEmployeeId,
  description, setDescription, availableServices,
  activeEmployees, areServicesLoading, areServicesError,
  areEmployeesLoading, areEmployeesError,
  isSaving, hasChanges, isSuccess, isError, errorMessage, onSave, onCancel,
}: TaxCaseEditFormProps) {
  return (
        <div className="staff-tax-case-details__card">
          <h2 className="staff-tax-case-details__section-title">
            Edit Tax Case
          </h2>

          <p className="staff-tax-case-details__section-description">
            Update the service, tax year, status, business,
            employee, or description. The status offers only the
            next steps of the workflow.
          </p>

          <div className="staff-tax-case-details__edit-grid">
            <div className="staff-tax-case-details__field">
              <label
                htmlFor="service"
                className="staff-tax-case-details__label"
              >
                Service
              </label>

              <select
                id="service"
                className="staff-tax-case-details__select"
                value={serviceId}
                onChange={(event) =>
                  setServiceId(event.target.value)
                }
                disabled={
                  isSaving ||
                  areServicesLoading ||
                  areServicesError
                }
              >
                {availableServices?.map((service) => (
                  <option
                    key={service.id}
                    value={service.id}
                  >
                    {service.name}
                    {!service.isActive
                      ? ' — Inactive'
                      : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="staff-tax-case-details__field">
              <label
                htmlFor="taxYear"
                className="staff-tax-case-details__label"
              >
                Tax Year
              </label>

              <input
                id="taxYear"
                type="number"
                min="2000"
                max="2100"
                className="staff-tax-case-details__input"
                value={taxYear}
                onChange={(event) =>
                  setTaxYear(Number(event.target.value))
                }
                disabled={isSaving}
              />
            </div>

            <div className="staff-tax-case-details__field">
              <label
                htmlFor="status"
                className="staff-tax-case-details__label"
              >
                Case Status
              </label>

              <select
                id="status"
                className="staff-tax-case-details__select"
                value={status}
                onChange={(event) =>
                  setStatus(
                    Number(event.target.value) as CaseStatus
                  )
                }
                disabled={isSaving}
              >
                {statusOptions.map((option) => {
                  const blocked =
                    option === CaseStatus.Completed &&
                    option !== statusOptions[0] &&
                    outstandingRequests.length > 0

                  return (
                    <option key={option} value={option} disabled={blocked}>
                      {caseStatusLabels[option]}
                      {blocked
                        ? ` (${outstandingRequests.length} document${outstandingRequests.length === 1 ? '' : 's'} still open)`
                        : ''}
                    </option>
                  )
                })}
              </select>

              {completionHint(statusOptions[0], outstandingRequests) && (
                <p className="staff-tax-case-details__field-hint">
                  {completionHint(statusOptions[0], outstandingRequests)}
                </p>
              )}
            </div>

            <div className="staff-tax-case-details__field">
              <label
                htmlFor="business"
                className="staff-tax-case-details__label"
              >
                For
              </label>

              <select
                id="business"
                className="staff-tax-case-details__select"
                value={businessId}
                onChange={(event) =>
                  setBusinessId(event.target.value)
                }
                disabled={isSaving}
              >
                <option value="">
                  The client personally
                </option>

                {businesses?.map((business) => (
                  <option
                    key={business.businessId}
                    value={business.businessId}
                  >
                    {business.legalName} ({business.businessNumber})
                    {!business.isActive ? ' — link ended' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="staff-tax-case-details__field">
              <label
                htmlFor="employee"
                className="staff-tax-case-details__label"
              >
                Assigned Employee
              </label>

              <select
                id="employee"
                className="staff-tax-case-details__select"
                value={employeeId}
                onChange={(event) =>
                  setEmployeeId(event.target.value)
                }
                disabled={
                  isSaving ||
                  areEmployeesLoading ||
                  areEmployeesError
                }
              >
                <option value="">
                  Not assigned
                </option>

                {activeEmployees?.map((employee) => (
                  <option
                    key={employee.id}
                    value={employee.id}
                  >
                    {employee.firstName}{' '}
                    {employee.lastName}
                    {employee.jobTitle
                      ? ` — ${employee.jobTitle}`
                      : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="staff-tax-case-details__field staff-tax-case-details__field--description">
              <label
                htmlFor="description"
                className="staff-tax-case-details__label"
              >
                Description
              </label>

              <textarea
                id="description"
                className="staff-tax-case-details__textarea"
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                maxLength={2000}
                rows={5}
                disabled={isSaving}
              />
            </div>
          </div>

          <div className="staff-tax-case-details__actions">
            {onCancel && (
              <button
                type="button"
                className="staff-tax-case-details__cancel-button"
                onClick={onCancel}
                disabled={isSaving}
              >
                Cancel
              </button>
            )}

            <button
              type="button"
              className="staff-tax-case-details__save-button"
              onClick={onSave}
              disabled={
                isSaving ||
                !hasChanges ||
                !serviceId ||
                taxYear < 2000 ||
                taxYear > 2100
              }
            >
              {isSaving
                ? 'Saving...'
                : 'Save Changes'}
            </button>
          </div>

          {isSuccess && (
            <p className="staff-tax-case-details__success">
              Tax case updated successfully.
            </p>
          )}

          {isError && (
            <p className="staff-tax-case-details__error">
              {errorMessage}
            </p>
          )}
        </div>

  )
}
