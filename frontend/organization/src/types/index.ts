export interface Task {
  id: string
  orgId: string
  orgName: string
  title: string
  description: string
  location: {
    address: string
    latitude: number
    longitude: number
  }
  startTime: string
  endTime: string
  skillTags: string[]
  maxVolunteers: number
  currentVolunteers: number
  estimatedDuration: number
  status: string
  priority: string
  cycle: string
  templateId?: string
  createdAt: string
  updatedAt: string
}

export interface Application {
  id: string
  taskId: string
  volunteerId: string
  volunteerName: string
  status: string
  applyReason: string
  reviewedBy?: string
  reviewedAt?: string
  rejectReason?: string
  createdAt: string
}

export interface CheckinRecord {
  id: string
  taskId: string
  volunteerId: string
  volunteerName: string
  status: string
  checkinTime?: string
  checkoutTime?: string
  actualDuration: number
  isMakeup: boolean
  makeupReason?: string
  makeupApproved?: boolean
  createdAt: string
}

export interface DurationRecord {
  id: string
  idempotentKey: string
  volunteerId: string
  taskId: string
  taskTitle: string
  orgId: string
  orgName: string
  duration: number
  status: string
  checkinId: string
  confirmedBy?: string
  confirmedAt?: string
  disputeReason?: string
  disputeResolved?: boolean
  disputeResolution?: string
  version: number
  createdAt: string
  updatedAt: string
}

export interface OrgStats {
  orgId: string
  totalTasks: number
  totalVolunteers: number
  totalServiceDuration: number
  totalServicePeople: number
  activeVolunteers: number
  monthlyStats: MonthlyStat[]
}

export interface MonthlyStat {
  month: string
  taskCount: number
  duration: number
  volunteerCount: number
}

export interface PaginationResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

export interface Organization {
  id: string
  name: string
  logo: string
  description: string
  contactName: string
  contactPhone: string
  address: string
  createdAt: string
}

export interface QRCodePayload {
  token: string
  taskId: string
  orgId: string
  createdAt: number
  expiresAt: number
  signature: string
}
