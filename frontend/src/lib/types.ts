// The backend's response shapes. Times are ISO-8601 strings.

export type Role = 'STUDENT' | 'LECTURER' | 'ADMIN'
export type ResourceType = 'LAB' | 'EQUIPMENT'
export type ResourceStatus = 'ACTIVE' | 'INACTIVE'
export type BookingStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED'

export interface User {
  id: number
  fullName: string
  email: string
  role: Role
}

export interface Resource {
  id: string
  name: string
  description: string | null
  type: ResourceType
  location: string
  capacity: number | null
  quantity: number
  status: ResourceStatus
}

export interface Booking {
  id: string
  reference: string
  resourceId: string
  resourceName: string
  userId: number
  userName: string
  startTime: string
  endTime: string
  purpose: string
  status: BookingStatus
  reviewedAt: string | null
  rejectionReason: string | null
}

export interface Slot {
  resourceId: string
  startTime: string
  endTime: string
}

export interface Page<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}
