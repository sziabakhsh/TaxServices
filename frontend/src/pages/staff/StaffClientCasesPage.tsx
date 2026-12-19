import { FormEvent, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { useClient } from '../../features/clients/useClient'
import { useClientTaxCases } from '../../features/cases/useClientTaxCases'
import { CaseStatus } from '../../features/cases/case.types'
import { useCreateTaxCase } from '../../features/cases/useCreateTaxCase'
import { useEmployeeOptions } from '../../features/employees/useEmployeeOptions'
import { useServices } from '../../features/services/useServices'
import { useClientBusinesses } from '../../features/businesses/useClientBusinesses'
import { apiErrorMessage } from '../../services/http/apiError'

import ClientBusinessesPanel from './components/ClientBusinessesPanel'

import '@theme/pages/staff/StaffClientCasesPage.css'

function getCaseStatusLabel(status: number) {
  switch (status) {
    case 1:
      return 'Draft'

    case 2:
      return 'Open'

    case 3:
      return 'In Progress'

    case 4:
      return 'Waiting for Client'

    case 5:
      return 'Completed'

    case 6:
      return 'Cancelled'

    default:
      return 'Unknown'
  }
}

export default function StaffClientCasesPage() {
  const { clientId } = useParams()

  const [taxYear, setTaxYear] = useState(
    new Date().getFullYear()
  )

  const [serviceId, setServiceId] = useState('')
  const [description, setDescription] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [businessId, setBusinessId] = useState('')
  const [tab, setTab] = useState<'cases' | 'businesses' | 'new'>('cases')

  const { data: businesses } = useClientBusinesses(clientId)

  const activeBusinesses =
    businesses?.filter((business) => business.isActive) ?? []

  const {
    data: client,
    isLoading: isClientLoading,
    isError: isClientError,
  } = useClient(clientId)

  const {
    data: taxCases,
    isLoading: areCasesLoading,
    isError: areCasesError,
  } = useClientTaxCases(clientId)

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

  const createTaxCase = useCreateTaxCase()

  const activeServices =
    services?.filter((service) => service.isActive) ?? []

  async function handleCreateCase(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (!clientId || !serviceId) {
      return
    }

    try {
      await createTaxCase.mutateAsync({
        clientId,
        serviceId,
        employeeId: employeeId || null,
        businessId: businessId || null,
        taxYear,
        description: description.trim(),
      })

      setServiceId('')
      setDescription('')
      setEmployeeId('')
      setBusinessId('')
      setTab('cases')
    } catch {
      // Error state is displayed below.
    }
  }

  if (
    isClientLoading ||
    areCasesLoading ||
    areEmployeesLoading ||
    areServicesLoading
  ) {
    return (
      <section className="staff-client-cases">
        <div className="staff-client-cases__state">
          Loading tax cases...
        </div>
      </section>
    )
  }

  if (
    isClientError ||
    areCasesError ||
    areEmployeesError ||
    areServicesError ||
    !client
  ) {
    return (
      <section className="staff-client-cases">
        <div className="staff-client-cases__state staff-client-cases__state--error">
          We couldn't load this client's tax cases.
        </div>
      </section>
    )
  }

  return (
    <section className="staff-client-cases">
      <div className="staff-client-cases__header">
        <div>
          <span className="staff-client-cases__eyebrow">
            CLIENT TAX CASES
          </span>

          <h1>
            Tax Cases — {client.firstName} {client.lastName}
          </h1>

          <p>{client.email}</p>
        </div>

        <Link
          to="/staff/clients"
          className="staff-client-cases__back"
        >
          Back to Clients
        </Link>
      </div>

      <div
        className="staff-client-cases__tabs"
        role="tablist"
      >
        {[
          {
            key: 'cases' as const,
            label: 'Tax cases',
            count: taxCases?.filter(
              (taxCase) =>
                taxCase.status !== CaseStatus.Completed &&
                taxCase.status !== CaseStatus.Cancelled
            ).length,
            title: 'Cases not closed yet',
          },
          {
            key: 'businesses' as const,
            label: 'Businesses',
            count: businesses?.filter((business) => business.isActive)
              .length,
            title: 'Businesses linked now',
          },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={
              tab === item.key
                ? 'staff-client-cases__tab staff-client-cases__tab--active'
                : 'staff-client-cases__tab'
            }
            onClick={() => setTab(item.key)}
          >
            {item.label}
            {item.count ? (
              <span
                className="staff-client-cases__tab-count"
                title={item.title}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        ))}

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'new'}
          className={
            tab === 'new'
              ? 'staff-client-cases__tab staff-client-cases__tab--new staff-client-cases__tab--active'
              : 'staff-client-cases__tab staff-client-cases__tab--new'
          }
          onClick={() => {
            createTaxCase.reset()
            setTab('new')
          }}
        >
          + New tax case
        </button>
      </div>

      {tab === 'new' && (
      <div className="staff-client-cases__create">
        <div className="staff-client-cases__create-header">
          <h2>Create Tax Case</h2>

          <p>
            Create a new tax case for this client.
          </p>
        </div>

        <form
          className="staff-client-cases__create-form"
          onSubmit={handleCreateCase}
        >
          <div className="staff-client-cases__field">
            <label htmlFor="tax-case-service">
              Service
            </label>

            <select
              id="tax-case-service"
              value={serviceId}
              onChange={(event) =>
                setServiceId(event.target.value)
              }
              disabled={
                createTaxCase.isPending ||
                areServicesLoading ||
                areServicesError
              }
              required
            >
              <option value="">
                Select service
              </option>

              {activeServices.map((service) => (
                <option
                  key={service.id}
                  value={service.id}
                >
                  {service.name}
                  {service.basePrice != null
                    ? ` — $${service.basePrice.toFixed(2)}`
                    : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="staff-client-cases__field">
            <label htmlFor="tax-case-year">
              Tax Year
            </label>

            <input
              id="tax-case-year"
              type="number"
              min="2000"
              max="2100"
              value={taxYear}
              onChange={(event) =>
                setTaxYear(Number(event.target.value))
              }
              required
            />
          </div>

          <div className="staff-client-cases__field">
            <label htmlFor="tax-case-employee">
              Assigned Employee
            </label>

            <select
              id="tax-case-employee"
              value={employeeId}
              onChange={(event) =>
                setEmployeeId(event.target.value)
              }
              disabled={
                createTaxCase.isPending ||
                areEmployeesLoading ||
                areEmployeesError
              }
            >
              <option value="">
                Not assigned
              </option>

              {employees?.map((employee) => (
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

          <div className="staff-client-cases__field">
            <label htmlFor="tax-case-business">
              For
            </label>

            <select
              id="tax-case-business"
              value={businessId}
              onChange={(event) =>
                setBusinessId(event.target.value)
              }
              disabled={createTaxCase.isPending}
            >
              <option value="">
                The client personally
              </option>

              {activeBusinesses.map((business) => (
                <option
                  key={business.businessId}
                  value={business.businessId}
                >
                  {business.legalName} ({business.businessNumber})
                </option>
              ))}
            </select>
          </div>

          <div className="staff-client-cases__field staff-client-cases__field--description">
            <label htmlFor="tax-case-description">
              Description
            </label>

            <input
              id="tax-case-description"
              type="text"
              value={description}
              placeholder="Additional details about this case"
              onChange={(event) =>
                setDescription(event.target.value)
              }
              required
            />
          </div>

          <button
            type="submit"
            className="staff-client-cases__create-button"
            disabled={
              createTaxCase.isPending ||
              !serviceId
            }
          >
            {createTaxCase.isPending
              ? 'Creating...'
              : 'Create Tax Case'}
          </button>
        </form>

        {!activeServices.length && (
          <div className="staff-client-cases__message staff-client-cases__message--error">
            No active services are available. Add or activate
            a service before creating a tax case.
          </div>
        )}

        {createTaxCase.isError && (
          <div className="staff-client-cases__message staff-client-cases__message--error">
            {apiErrorMessage(
              createTaxCase.error,
              'Unable to create the tax case.'
            )}
          </div>
        )}
      </div>
      )}

      {tab === 'businesses' && clientId && (
        <ClientBusinessesPanel clientId={clientId} />
      )}

      {tab === 'cases' && createTaxCase.isSuccess && (
        <div className="staff-client-cases__message staff-client-cases__message--success">
          Tax case created successfully.
        </div>
      )}

      {tab !== 'cases' ? null : !taxCases?.length ? (
        <div className="staff-client-cases__state">
          No tax cases found for this client.
        </div>
      ) : (
        <div className="staff-client-cases__table-wrapper">
          <table className="staff-client-cases__table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Tax Year</th>
                <th>Status</th>
                <th>Assigned Employee</th>
                <th>Description</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {taxCases.map((taxCase) => {
                const assignedEmployee = employees?.find(
                  (employee) =>
                    employee.id === taxCase.employeeId
                )

                return (
                  <tr key={taxCase.id}>
                    <td>
                      <strong>
                        {taxCase.serviceName}
                      </strong>

                      {taxCase.businessName && (
                        <div>{taxCase.businessName}</div>
                      )}
                    </td>

                    <td>{taxCase.taxYear}</td>

                    <td>
                      {getCaseStatusLabel(
                        taxCase.status
                      )}
                    </td>

                    <td>
                      {assignedEmployee
                        ? `${assignedEmployee.firstName} ${assignedEmployee.lastName}`
                        : 'Not assigned'}
                    </td>

                    <td>
                      {taxCase.description || '—'}
                    </td>

                    <td>
                      <Link
                        to={`/staff/cases/${taxCase.id}`}
                        className="staff-client-cases__view-link"
                      >
                        View Case
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}