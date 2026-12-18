export enum RelationshipType {
  Owner = 1,
  Partner = 2,
  Director = 3,
  Shareholder = 4,
  Employee = 5,
}

export const relationshipTypeLabels: Record<RelationshipType, string> = {
  [RelationshipType.Owner]: 'Owner',
  [RelationshipType.Partner]: 'Partner',
  [RelationshipType.Director]: 'Director',
  [RelationshipType.Shareholder]: 'Shareholder',
  [RelationshipType.Employee]: 'Employee',
}

export interface ClientBusiness {
  relationshipId: string
  businessId: string
  clientId: string
  legalName: string
  businessNumber: string
  email: string
  phoneNumber: string
  address: string
  relationshipType: RelationshipType
  startDate: string
  endDate?: string | null
  isActive: boolean
}

export interface BusinessDetailsRequest {
  legalName: string
  businessNumber: string
  email?: string | null
  phoneNumber?: string | null
  address?: string | null
}

export interface AddClientBusinessRequest extends BusinessDetailsRequest {
  relationshipType: RelationshipType
}
