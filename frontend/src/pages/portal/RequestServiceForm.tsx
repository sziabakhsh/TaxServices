import { useState, type FormEvent } from 'react'

import { useCreateMyTaxCase } from '../../features/cases/useMyTaxCases'
import { useMyBusinesses } from '../../features/businesses/useClientBusinesses'
import { useServices } from '../../features/services/useServices'
import { apiErrorMessage } from '../../services/http/apiError'

const currentYear = new Date().getFullYear()

/** The last ten tax years, newest first. Last year is the usual one to file. */
const taxYears = Array.from(
  { length: 10 },
  (_, index) => currentYear - index
)

/**
 * The client asks for a service: which one, for which tax year, and,
 * for corporate work, for which of their businesses.
 */
export default function RequestServiceForm({
  onDone,
}: {
  onDone: () => void
}) {
  const { data: services, isLoading: servicesLoading } =
    useServices()
  const { data: businesses } = useMyBusinesses()
  const createCase = useCreateMyTaxCase()

  const [serviceId, setServiceId] = useState('')
  const [taxYear, setTaxYear] = useState(currentYear - 1)
  const [businessId, setBusinessId] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  const activeServices =
    services?.filter((service) => service.isActive) ?? []

  const activeBusinesses =
    businesses?.filter((business) => business.isActive) ?? []

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!serviceId || createCase.isPending) {
      return
    }

    setError('')

    try {
      await createCase.mutateAsync({
        serviceId,
        taxYear,
        businessId: businessId || null,
        description: description.trim() || undefined,
      })

      onDone()
    } catch (err) {
      setError(
        apiErrorMessage(
          err,
          'We could not send your request. Please try again.'
        )
      )
    }
  }

  return (
    <form
      className="cases-page__request"
      onSubmit={submit}
    >
      <h2 className="cases-page__request-title">
        Request a new service
      </h2>

      <p className="cases-page__request-text">
        Tell us what you need. Our team will review your request,
        assign an accountant and ask for the documents we need.
      </p>

      {error && (
        <div
          role="alert"
          className="cases-page__request-error"
        >
          {error}
        </div>
      )}

      {!servicesLoading && activeServices.length === 0 ? (
        <p className="cases-page__request-text">
          No services are available to request right now.
          Please contact us.
        </p>
      ) : (
        <div className="cases-page__request-grid">
          <label className="field">
            Service

            <select
              value={serviceId}
              onChange={(event) =>
                setServiceId(event.target.value)
              }
              disabled={servicesLoading || createCase.isPending}
              required
            >
              <option value="">
                {servicesLoading
                  ? 'Loading services…'
                  : 'Choose a service'}
              </option>

              {activeServices.map((service) => (
                <option
                  key={service.id}
                  value={service.id}
                >
                  {service.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            Tax year

            <select
              value={taxYear}
              onChange={(event) =>
                setTaxYear(Number(event.target.value))
              }
              disabled={createCase.isPending}
            >
              {taxYears.map((year) => (
                <option
                  key={year}
                  value={year}
                >
                  {year}
                </option>
              ))}
            </select>
          </label>

          {activeBusinesses.length > 0 && (
            <label className="field cases-page__request-wide">
              For

              <select
                value={businessId}
                onChange={(event) =>
                  setBusinessId(event.target.value)
                }
                disabled={createCase.isPending}
              >
                <option value="">
                  Myself (personal)
                </option>

                {activeBusinesses.map((business) => (
                  <option
                    key={business.businessId}
                    value={business.businessId}
                  >
                    {business.legalName}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="field cases-page__request-wide">
            Details (optional)

            <textarea
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder="For example: I moved to BC this year and started a side business."
              disabled={createCase.isPending}
            />
          </label>
        </div>
      )}

      <div className="cases-page__request-actions">
        <button
          type="button"
          className="outline-button"
          onClick={onDone}
          disabled={createCase.isPending}
        >
          Cancel
        </button>

        <button
          type="submit"
          className="brand-button"
          disabled={
            !serviceId ||
            createCase.isPending ||
            activeServices.length === 0
          }
        >
          {createCase.isPending
            ? 'Sending…'
            : 'Send request'}
        </button>
      </div>
    </form>
  )
}
