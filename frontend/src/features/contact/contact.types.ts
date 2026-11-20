export interface CreateContactUsRequest {
  firstName: string
  lastName: string
  email: string
  phoneNumber: string
  message: string
}


export enum ContactUsStatus {
  New = 1,
  Read = 2,
  Responded = 3
}

export const ContactUsStatusLabels: Record<ContactUsStatus, string> = {
  [ContactUsStatus.New]: 'New',
  [ContactUsStatus.Read]: 'Read',
  [ContactUsStatus.Responded]: 'Responded'
}


export interface ContactUsDto {
  id: string
  firstName: string
  lastName: string
  email: string
  phoneNumber: string
  message: string
  createdAt: string
  status: ContactUsStatus
}