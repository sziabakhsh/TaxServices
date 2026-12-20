import InvoiceNumberInput from './create-invoice/InvoiceNumberInput'
import {
  useEffect,
  useState,
  type FormEvent,
} from 'react'

import {
  Link,
  useNavigate,
} from 'react-router-dom'

import {
  useClientInvoices,
  useCreateInvoice,
} from '../../features/invoices/useInvoices'
import {
  InvoiceStatus,
  invoiceStatusLabels,
} from '../../features/invoices/invoice.types'
import { useClients } from '../../features/clients/useClients'
import { useServices } from '../../features/services/useServices'
import { useClientTaxCases } from '../../features/cases/useClientTaxCases'
import {
  CaseStatus,
  caseStatusLabels,
} from '../../features/cases/case.types'

import InvoiceItems from './create-invoice/InvoiceItems'
import InvoiceSummary from './create-invoice/InvoiceSummary'
import type { InvoiceItemForm } from './create-invoice/invoiceFormTypes'

import '@theme/pages/staff/CreateInvoicePage.css'

function today() {
  return new Date().toISOString().slice(0, 10)
}


export default function CreateInvoicePage() {
  const navigate = useNavigate()

  const createInvoice = useCreateInvoice()

  const {
    data: servicesData,
    isLoading: servicesLoading,
  } = useServices()

  const services =
    servicesData?.filter(
      service => service.isActive
    ) ?? []

  const [clientSearch, setClientSearch] =
    useState('')

  const [
    debouncedClientSearch,
    setDebouncedClientSearch,
  ] = useState('')

  const [
    clientPickerOpen,
    setClientPickerOpen,
  ] = useState(false)

  const [
    selectedClientLabel,
    setSelectedClientLabel,
  ] = useState('')

  const {
    data: clientsData,
    isLoading: clientsLoading,
    isFetching: clientsFetching,
  } = useClients({
    pageNumber: 1,
    pageSize: 10,
    search:
      debouncedClientSearch || undefined,
  })

  const [clientId, setClientId] =
    useState('')

  const [issueDate, setIssueDate] =
    useState(today())

  const [dueDate, setDueDate] =
    useState(today())

  const [taxRate, setTaxRate] =
    useState(0)

  const [notes, setNotes] =
    useState('')

  const [items, setItems] = useState<
    InvoiceItemForm[]
  >([
    {
      serviceId: null,
      description: '',
      quantity: 1,
      unitPrice: 0,
      discountAmount: 0,
    },
  ])

  const [error, setError] =
    useState('')

  const clients =
    clientsData?.items ?? []

  useEffect(() => {
    const timeout = window.setTimeout(
      () => {
        setDebouncedClientSearch(
          clientSearch.trim()
        )
      },
      400
    )

    return () => {
      window.clearTimeout(timeout)
    }
  }, [clientSearch])

  const [taxCaseId, setTaxCaseId] = useState('')

  const { data: clientTaxCases } = useClientTaxCases(
    clientId || undefined
  )

  const billableTaxCases =
    clientTaxCases?.filter(
      taxCase => taxCase.status !== CaseStatus.Cancelled
    ) ?? []

  // Invoices that already bill the chosen case: a second one needs a yes.
  const { data: clientInvoices } = useClientInvoices(
    clientId || undefined
  )

  const caseInvoices = taxCaseId
    ? (clientInvoices ?? []).filter(
        invoice =>
          invoice.taxCaseId === taxCaseId &&
          invoice.status !== InvoiceStatus.Cancelled
      )
    : []

  const [allowAnotherInvoice, setAllowAnotherInvoice] =
    useState(false)

  const needsConfirmation =
    caseInvoices.length > 0 && !allowAnotherInvoice

  function selectClient(
    id: string,
    label: string
  ) {
    setClientId(id)
    setTaxCaseId('')
    setSelectedClientLabel(label)
    setClientSearch('')
    setClientPickerOpen(false)
  }

  function updateItem(
    index: number,
    field: keyof InvoiceItemForm,
    value: string | number | null
  ) {
    setItems(current =>
      current.map(
        (item, itemIndex) =>
          itemIndex === index
            ? {
                ...item,
                [field]: value,
              }
            : item
      )
    )
  }

  function selectService(
    index: number,
    serviceId: string
  ) {
    if (!serviceId) {
      setItems(current =>
        current.map(
          (item, itemIndex) =>
            itemIndex === index
              ? {
                  ...item,
                  serviceId: null,
                  description: '',
                  unitPrice: 0,
                  discountAmount: 0,
                }
              : item
        )
      )

      return
    }

    const service =
      services.find(
        item => item.id === serviceId
      )

    if (!service) {
      return
    }

    setItems(current =>
      current.map(
        (item, itemIndex) =>
          itemIndex === index
            ? {
                ...item,
                serviceId: service.id,
                description:
                  service.name,
                unitPrice:
                  service.basePrice ?? 0,
                discountAmount: 0,
              }
            : item
      )
    )
  }

  function addItem() {
    setItems(current => [
      ...current,
      {
        serviceId: null,
        description: '',
        quantity: 1,
        unitPrice: 0,
        discountAmount: 0,
      },
    ])
  }

  function removeItem(index: number) {
    setItems(current => {
      if (current.length === 1) {
        return current
      }

      return current.filter(
        (_, itemIndex) =>
          itemIndex !== index
      )
    })
  }

  const subtotal = items.reduce(
    (total, item) => {
      const grossAmount =
        Number(item.quantity || 0) *
        Number(item.unitPrice || 0)

      const discountAmount =
        Number(
          item.discountAmount || 0
        )

      return (
        total +
        Math.max(
          grossAmount -
            discountAmount,
          0
        )
      )
    },
    0
  )

  const taxAmount =
    subtotal *
    (Number(taxRate || 0) / 100)

  const total =
    subtotal + taxAmount

  async function submit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    setError('')

    if (!clientId) {
      setError(
        'Please select a client.'
      )
      return
    }

    if (!items.length) {
      setError(
        'The invoice must contain at least one item.'
      )
      return
    }

    const hasInvalidItem =
      items.some(
        item =>
          !item.description.trim() ||
          Number(item.quantity) <= 0 ||
          Number(item.unitPrice) < 0
      )

    if (hasInvalidItem) {
      setError(
        'Please complete all invoice items.'
      )
      return
    }

    const hasInvalidDiscount =
      items.some(item => {
        const grossAmount =
          Number(
            item.quantity || 0
          ) *
          Number(
            item.unitPrice || 0
          )

        const discountAmount =
          Number(
            item.discountAmount || 0
          )

        return (
          discountAmount < 0 ||
          discountAmount >
            grossAmount
        )
      })

    if (hasInvalidDiscount) {
      setError(
        'Discount cannot exceed the item amount.'
      )
      return
    }

    if (
      new Date(dueDate) <
      new Date(issueDate)
    ) {
      setError(
        'Due date cannot be before the issue date.'
      )
      return
    }

    try {
      await createInvoice.mutateAsync({
        clientId,
        taxCaseId: taxCaseId || null,
        allowAnotherInvoiceForCase:
          caseInvoices.length > 0 && allowAnotherInvoice,
        issueDate,
        dueDate,
        taxRate: Number(taxRate),
        notes:
          notes.trim() || null,

        items: items.map(item => ({
          serviceId:
            item.serviceId,
          description:
            item.description.trim(),
          quantity:
            Number(item.quantity),
          unitPrice:
            Number(item.unitPrice),
          discountAmount:
            Number(
              item.discountAmount
            ),
        })),
      })

      navigate(
        '/staff/invoices',
        {
          replace: true,
        }
      )
    } catch (err: any) {
      setError(
        err?.response?.data
          ?.detail ??
          err?.response?.data
            ?.message ??
          'We could not create the invoice. Please check the information and try again.'
      )
    }
  }

  return (
    <section className="create-invoice-page">
      <div className="create-invoice-page__header">
        <div>
          <span className="create-invoice-page__eyebrow">
            BILLING
          </span>

          <h1>New Invoice</h1>

          <p>
            Create a new invoice
            for a client.
          </p>
        </div>

        <Link
          to="/staff/invoices"
          className="create-invoice-page__back"
        >
          Back to Invoices
        </Link>
      </div>

      <form
        className="create-invoice-page__form"
        onSubmit={submit}
      >
        {error && (
          <div
            className="create-invoice-page__error"
            role="alert"
          >
            {error}
          </div>
        )}

        <div className="create-invoice-page__section">
          <h2>
            Invoice Information
          </h2>

          <div className="create-invoice-page__grid">
            <div className="create-invoice-page__field create-invoice-page__field--full">
              <span>Client</span>

              {clientId ? (
                <div className="create-invoice-page__selected-client">
                  <div>
                    <strong>
                      {
                        selectedClientLabel
                      }
                    </strong>

                    <span>
                      Selected client
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setClientId('')
                      setSelectedClientLabel(
                        ''
                      )
                      setClientSearch(
                        ''
                      )
                      setClientPickerOpen(
                        true
                      )
                    }}
                    disabled={
                      createInvoice.isPending
                    }
                  >
                    Change
                  </button>
                </div>
              ) : (
                <div className="create-invoice-page__client-picker">
                  <input
                    type="search"
                    value={
                      clientSearch
                    }
                    placeholder="Search by name or email..."
                    autoComplete="off"
                    onFocus={() =>
                      setClientPickerOpen(
                        true
                      )
                    }
                    onChange={
                      event => {
                        setClientSearch(
                          event.target
                            .value
                        )
                        setClientPickerOpen(
                          true
                        )
                      }
                    }
                    disabled={
                      createInvoice.isPending
                    }
                  />

                  {clientPickerOpen && (
                    <div className="create-invoice-page__client-results">
                      {clientsLoading ||
                      clientsFetching ? (
                        <div className="create-invoice-page__client-message">
                          Searching...
                        </div>
                      ) : clients.length ===
                        0 ? (
                        <div className="create-invoice-page__client-message">
                          No clients
                          found.
                        </div>
                      ) : (
                        clients.map(
                          client => {
                            const fullName =
                              `${client.firstName} ${client.lastName}`.trim()

                            const label =
                              `${fullName} — ${client.email}`

                            return (
                              <button
                                key={
                                  client.id
                                }
                                type="button"
                                className="create-invoice-page__client-option"
                                onClick={() =>
                                  selectClient(
                                    client.id,
                                    label
                                  )
                                }
                              >
                                <strong>
                                  {
                                    fullName
                                  }
                                </strong>

                                <span>
                                  {
                                    client.email
                                  }
                                </span>
                              </button>
                            )
                          }
                        )
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {clientId && (
              <>
              <label className="create-invoice-page__field create-invoice-page__field--full">
                Tax Case (optional)

                <select
                  value={taxCaseId}
                  onChange={event => {
                    setTaxCaseId(
                      event.target.value
                    )
                    setAllowAnotherInvoice(false)
                  }}
                  disabled={
                    createInvoice.isPending
                  }
                >
                  <option value="">
                    Not linked to a case
                  </option>

                  {billableTaxCases.map(
                    taxCase => (
                      <option
                        key={taxCase.id}
                        value={taxCase.id}
                      >
                        {taxCase.serviceName}
                        {taxCase.businessName
                          ? ` (${taxCase.businessName})`
                          : ''}{' '}
                        — {taxCase.taxYear} —{' '}
                        {caseStatusLabels[taxCase.status]}
                      </option>
                    )
                  )}
                </select>
              </label>

                {caseInvoices.length > 0 && (
                  <div className="create-invoice-page__case-warning">
                    <strong>
                      This case already has{' '}
                      {caseInvoices.length === 1
                        ? 'an invoice'
                        : `${caseInvoices.length} invoices`}
                      :
                    </strong>

                    <ul>
                      {caseInvoices.map(invoice => (
                        <li key={invoice.id}>
                          <Link
                            to={`/staff/invoices/${invoice.id}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {invoice.invoiceNumber}
                          </Link>{' '}
                          — {invoiceStatusLabels[invoice.status]} —{' '}
                          {new Intl.NumberFormat('en-CA', {
                            style: 'currency',
                            currency: 'CAD',
                          }).format(invoice.totalAmount)}
                        </li>
                      ))}
                    </ul>

                    <label className="create-invoice-page__case-confirm">
                      <input
                        type="checkbox"
                        checked={allowAnotherInvoice}
                        onChange={event =>
                          setAllowAnotherInvoice(
                            event.target.checked
                          )
                        }
                      />{' '}
                      Yes, create another invoice for this case
                    </label>
                  </div>
                )}
              </>
            )}

            <label className="create-invoice-page__field">
              Issue Date

              <input
                type="date"
                value={issueDate}
                onChange={event =>
                  setIssueDate(
                    event.target.value
                  )
                }
                disabled={
                  createInvoice.isPending
                }
                required
              />
            </label>

            <label className="create-invoice-page__field">
              Due Date

              <input
                type="date"
                value={dueDate}
                onChange={event =>
                  setDueDate(
                    event.target.value
                  )
                }
                disabled={
                  createInvoice.isPending
                }
                required
              />
            </label>

            <label className="create-invoice-page__field">
              Tax Rate (%)

              <InvoiceNumberInput min={0} max={100} step={0.01} value={taxRate} onChange={setTaxRate} disabled={createInvoice.isPending} required />
            </label>

            <label className="create-invoice-page__field create-invoice-page__field--full">
              Notes

              <textarea
                value={notes}
                onChange={event =>
                  setNotes(
                    event.target.value
                  )
                }
                maxLength={2000}
                rows={4}
                disabled={
                  createInvoice.isPending
                }
              />
            </label>
          </div>
        </div>

        <div className="create-invoice-page__section">
          <div className="create-invoice-page__section-header">
            <h2>
              Invoice Items
            </h2>

            <button
              type="button"
              className="create-invoice-page__add"
              onClick={addItem}
              disabled={
                createInvoice.isPending
              }
            >
              + Add Item
            </button>
          </div>

          <InvoiceItems
            items={items}
            services={services}
            servicesLoading={servicesLoading}
            isPending={createInvoice.isPending}
            selectService={selectService}
            updateItem={updateItem}
            removeItem={removeItem}
          />
        </div>

        <InvoiceSummary subtotal={subtotal} taxRate={taxRate} taxAmount={taxAmount} total={total} />

        <div className="create-invoice-page__footer">
          <Link
            to="/staff/invoices"
            className="create-invoice-page__cancel"
          >
            Cancel
          </Link>

          <button
            type="submit"
            className="create-invoice-page__submit"
            disabled={
              createInvoice.isPending ||
              needsConfirmation
            }
            title={
              needsConfirmation
                ? 'Confirm the other invoice for this case first.'
                : undefined
            }
          >
            {createInvoice.isPending
              ? 'Creating Invoice...'
              : 'Create Invoice'}
          </button>
        </div>
      </form>
    </section>
  )
}