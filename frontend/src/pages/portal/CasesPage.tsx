import { useState } from 'react'
import { Link } from 'react-router-dom'

import { CaseStatus } from '../../features/cases/case.types'
import { useMyTaxCases } from '../../features/cases/useMyTaxCases'
import RequestServiceForm from './RequestServiceForm'

import '@theme/pages/portal/CasesPage.css'

function getStatusLabel(status: CaseStatus) {
  switch (status) {
    case CaseStatus.Draft:
      return 'Draft'

    case CaseStatus.Open:
      return 'Open'

    case CaseStatus.InProgress:
      return 'In Progress'

    case CaseStatus.WaitingForClient:
      return 'Waiting for You'

    case CaseStatus.Completed:
      return 'Completed'

    case CaseStatus.Cancelled:
      return 'Cancelled'

    default:
      return 'Unknown'
  }
}

function getStatusClassName(status: CaseStatus) {
  switch (status) {
    case CaseStatus.Draft:
      return 'cases-page__status cases-page__status--draft'

    case CaseStatus.Open:
      return 'cases-page__status cases-page__status--open'

    case CaseStatus.InProgress:
      return 'cases-page__status cases-page__status--progress'

    case CaseStatus.WaitingForClient:
      return 'cases-page__status cases-page__status--waiting'

    case CaseStatus.Completed:
      return 'cases-page__status cases-page__status--completed'

    case CaseStatus.Cancelled:
      return 'cases-page__status cases-page__status--cancelled'

    default:
      return 'cases-page__status'
  }
}

type CasesTab = 'waiting' | 'active' | 'closed' | 'request'

function tabOf(status: CaseStatus): Exclude<CasesTab, 'request'> {
  switch (status) {
    case CaseStatus.WaitingForClient:
      return 'waiting'

    case CaseStatus.Completed:
    case CaseStatus.Cancelled:
      return 'closed'

    default:
      return 'active'
  }
}

export default function CasesPage() {
  const {
    data: cases,
    isLoading,
    isError,
  } = useMyTaxCases()

  const [chosenTab, setChosenTab] = useState<CasesTab | null>(null)

  if (isLoading) {
    return (
      <section className="cases-page">
        <div className="cases-page__container">
          <div className="cases-page__state">
            Loading your tax cases...
          </div>
        </div>
      </section>
    )
  }

  if (isError) {
    return (
      <section className="cases-page">
        <div className="cases-page__container">
          <div className="cases-page__state cases-page__state--error">
            We couldn't load your tax cases.
          </div>
        </div>
      </section>
    )
  }

  const sortedCases = [...(cases ?? [])].sort((a, b) => {
    if (b.taxYear !== a.taxYear) {
      return b.taxYear - a.taxYear
    }

    return (
      new Date(b.openedAt).getTime() -
      new Date(a.openedAt).getTime()
    )
  })

  const counts = { waiting: 0, active: 0, closed: 0 }
  sortedCases.forEach((taxCase) => {
    counts[tabOf(taxCase.status)] += 1
  })

  // Open on what needs the client first.
  const tab: CasesTab =
    chosenTab ??
    (counts.waiting > 0
      ? 'waiting'
      : counts.active > 0
        ? 'active'
        : counts.closed > 0
          ? 'closed'
          : 'request')

  const tabs: {
    key: CasesTab
    label: string
    count?: number
    urgent?: boolean
  }[] = [
    { key: 'waiting', label: 'Waiting for you', count: counts.waiting, urgent: true },
    { key: 'active', label: 'In progress', count: counts.active },
    { key: 'closed', label: 'Completed', count: counts.closed },
    { key: 'request', label: '+ Request a new service' },
  ]

  const visibleCases = sortedCases.filter(
    (taxCase) => tabOf(taxCase.status) === tab
  )

  const emptyText: Record<Exclude<CasesTab, 'request'>, string> = {
    waiting: 'Nothing is waiting for you right now.',
    active: 'You have no case in progress.',
    closed: 'You have no completed cases yet.',
  }

  return (
    <section className="cases-page">
      <div className="cases-page__container">
        <span className="cases-page__eyebrow">
          TAX SERVICES
        </span>

        <h1 className="cases-page__title">
          Tax Cases
        </h1>

        <p className="cases-page__description">
          Review your current and previous tax service cases.
        </p>

        <div
          className="cases-page__tabs"
          role="tablist"
        >
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              className={[
                'cases-page__tab',
                tab === item.key ? 'cases-page__tab--active' : '',
                item.key === 'request' ? 'cases-page__tab--request' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setChosenTab(item.key)}
            >
              {item.label}
              {item.count ? (
                <span
                  className={
                    item.urgent
                      ? 'cases-page__tab-count cases-page__tab-count--urgent'
                      : 'cases-page__tab-count'
                  }
                >
                  {item.count}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {tab === 'request' ? (
          <RequestServiceForm
            onDone={() => setChosenTab(null)}
          />
        ) : visibleCases.length === 0 ? (
          <div className="cases-page__empty">
            <h2 className="cases-page__empty-title">
              {sortedCases.length === 0
                ? 'No tax cases yet'
                : emptyText[tab]}
            </h2>

            {sortedCases.length === 0 && (
              <p className="cases-page__empty-text">
                Use "Request a new service" to tell us what you
                need.
              </p>
            )}
          </div>
        ) : (
          <div className="cases-page__list">
            {visibleCases.map((taxCase) => (
              <article
                key={taxCase.id}
                className="cases-page__card"
              >
                <div className="cases-page__card-header">
                  <div>
                    <span className="cases-page__service-label">
                      Service
                    </span>

                    <h2 className="cases-page__service-name">
                      {taxCase.serviceName}
                    </h2>
                  </div>

                  <span
                    className={getStatusClassName(
                      taxCase.status
                    )}
                  >
                    {getStatusLabel(taxCase.status)}
                  </span>
                </div>

                <div className="cases-page__details">
                  <div className="cases-page__detail">
                    <span className="cases-page__detail-label">
                      Tax Year
                    </span>

                    <strong className="cases-page__detail-value">
                      {taxCase.taxYear}
                    </strong>
                  </div>

                  <div className="cases-page__detail">
                    <span className="cases-page__detail-label">
                      Opened
                    </span>

                    <strong className="cases-page__detail-value">
                      {new Date(
                        taxCase.openedAt
                      ).toLocaleDateString()}
                    </strong>
                  </div>

                  <div className="cases-page__detail">
                    <span className="cases-page__detail-label">
                      Closed
                    </span>

                    <strong className="cases-page__detail-value">
                      {taxCase.closedAt
                        ? new Date(
                            taxCase.closedAt
                          ).toLocaleDateString()
                        : '—'}
                    </strong>
                  </div>
                </div>

                <div className="cases-page__description-block">
                  <span className="cases-page__detail-label">
                    Description
                  </span>

                  <p className="cases-page__case-description">
                    {taxCase.description ||
                      'No description provided.'}
                  </p>
                </div>

                <Link
                  to={`/portal/cases/${taxCase.id}`}
                  className="cases-page__details-link"
                >
                  View details
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}