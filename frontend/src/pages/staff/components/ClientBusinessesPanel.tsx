import { FormEvent, useState } from 'react'

import {
  RelationshipType,
  relationshipTypeLabels,
} from '../../../features/businesses/business.types'
import {
  useAddClientBusiness,
  useClientBusinesses,
  useEndClientBusiness,
} from '../../../features/businesses/useClientBusinesses'
import { apiErrorMessage } from '../../../services/http/apiError'

const relationshipTypes = Object.values(RelationshipType).filter(
  (value): value is RelationshipType => typeof value === 'number'
)

/**
 * The businesses of a client (for corporate cases): list, add, end a link.
 */
export default function ClientBusinessesPanel({
  clientId,
}: {
  clientId: string
}) {
  const { data: businesses, isLoading, isError } =
    useClientBusinesses(clientId)

  const addBusiness = useAddClientBusiness()
  const endBusiness = useEndClientBusiness()

  const [legalName, setLegalName] = useState('')
  const [businessNumber, setBusinessNumber] = useState('')
  const [relationshipType, setRelationshipType] =
    useState<RelationshipType>(RelationshipType.Owner)
  const [email, setEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [address, setAddress] = useState('')

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      await addBusiness.mutateAsync({
        clientId,
        request: {
          legalName: legalName.trim(),
          businessNumber: businessNumber.trim(),
          relationshipType,
          email: email.trim() || null,
          phoneNumber: phoneNumber.trim() || null,
          address: address.trim() || null,
        },
      })

      setLegalName('')
      setBusinessNumber('')
      setEmail('')
      setPhoneNumber('')
      setAddress('')
      setRelationshipType(RelationshipType.Owner)
    } catch {
      // Shown below.
    }
  }

  function handleEnd(businessId: string, name: string) {
    if (
      !window.confirm(
        `End the link between this client and "${name}"? Its past cases stay as they are.`
      )
    ) {
      return
    }

    endBusiness.mutate({ clientId, businessId })
  }

  return (
    <div className="staff-client-cases__create">
      <div className="staff-client-cases__create-header">
        <h2>Businesses</h2>
        <p>
          Businesses of this client, for corporate work such as a T2.
          A case can be opened for one of them.
        </p>
      </div>

      {isLoading && (
        <div className="staff-client-cases__state">Loading businesses...</div>
      )}

      {isError && (
        <div className="staff-client-cases__message staff-client-cases__message--error">
          Businesses could not be loaded.
        </div>
      )}

      {businesses && businesses.length > 0 && (
        <div className="staff-client-cases__table-wrapper">
          <table className="staff-client-cases__table">
            <thead>
              <tr>
                <th>Legal name</th>
                <th>Business number</th>
                <th>Role</th>
                <th>Since</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {businesses.map((business) => (
                <tr key={business.relationshipId}>
                  <td>
                    <strong>{business.legalName}</strong>
                    {business.email && <div>{business.email}</div>}
                  </td>
                  <td>{business.businessNumber}</td>
                  <td>{relationshipTypeLabels[business.relationshipType]}</td>
                  <td>
                    {new Date(business.startDate).toLocaleDateString()}
                    {business.endDate &&
                      ` – ${new Date(business.endDate).toLocaleDateString()}`}
                  </td>
                  <td>
                    {business.isActive ? (
                      <button
                        type="button"
                        className="staff-client-cases__end-link"
                        onClick={() =>
                          handleEnd(business.businessId, business.legalName)
                        }
                        disabled={endBusiness.isPending}
                      >
                        End link
                      </button>
                    ) : (
                      'Ended'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form
        className="staff-client-cases__create-form staff-client-cases__business-form"
        onSubmit={handleAdd}
      >
        <div className="staff-client-cases__field">
          <label htmlFor="business-legal-name">Legal name</label>
          <input
            id="business-legal-name"
            type="text"
            value={legalName}
            maxLength={200}
            onChange={(event) => setLegalName(event.target.value)}
            required
          />
        </div>

        <div className="staff-client-cases__field">
          <label htmlFor="business-number">Business number (BN)</label>
          <input
            id="business-number"
            type="text"
            value={businessNumber}
            placeholder="123456789 or 123456789RC0001"
            maxLength={20}
            onChange={(event) => setBusinessNumber(event.target.value)}
            required
          />
        </div>

        <div className="staff-client-cases__field">
          <label htmlFor="business-role">Client's role</label>
          <select
            id="business-role"
            value={relationshipType}
            onChange={(event) =>
              setRelationshipType(Number(event.target.value) as RelationshipType)
            }
          >
            {relationshipTypes.map((type) => (
              <option key={type} value={type}>
                {relationshipTypeLabels[type]}
              </option>
            ))}
          </select>
        </div>

        <div className="staff-client-cases__field">
          <label htmlFor="business-email">Email (optional)</label>
          <input
            id="business-email"
            type="email"
            value={email}
            maxLength={255}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>

        <div className="staff-client-cases__field">
          <label htmlFor="business-phone">Phone (optional)</label>
          <input
            id="business-phone"
            type="text"
            value={phoneNumber}
            maxLength={30}
            onChange={(event) => setPhoneNumber(event.target.value)}
          />
        </div>

        <div className="staff-client-cases__field staff-client-cases__field--description">
          <label htmlFor="business-address">Address (optional)</label>
          <input
            id="business-address"
            type="text"
            value={address}
            maxLength={500}
            onChange={(event) => setAddress(event.target.value)}
          />
        </div>

        <button
          type="submit"
          className="staff-client-cases__create-button"
          disabled={addBusiness.isPending || !legalName.trim() || !businessNumber.trim()}
        >
          {addBusiness.isPending ? 'Adding...' : 'Add Business'}
        </button>
      </form>

      {addBusiness.isError && (
        <div className="staff-client-cases__message staff-client-cases__message--error">
          {apiErrorMessage(addBusiness.error, 'Unable to add the business.')}
        </div>
      )}

      {endBusiness.isError && (
        <div className="staff-client-cases__message staff-client-cases__message--error">
          {apiErrorMessage(endBusiness.error, 'Unable to end the link.')}
        </div>
      )}
    </div>
  )
}
