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
  checkinLocation?: {
    address: string
    latitude: number
    longitude: number
  }
  checkoutLocation?: {
    address: string
    latitude: number
    longitude: number
  }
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

export interface VolunteerProfile {
  id: string
  name: string
  avatar: string
  phone: string
  email: string
  bio: string
  skills: string[]
  serviceAreas: string[]
  creditScore: number
  joinDate: string
  totalTasks: number
  totalDuration: number
}

export interface Badge {
  id: string
  name: string
  description: string
  icon: string
  condition: string
  threshold: number
  earnedAt?: string
}

export interface PointRecord {
  id: string
  volunteerId: string
  points: number
  reason: string
  type: 'earn' | 'spend'
  relatedTaskId?: string
  createdAt: string
}

export interface PointSummary {
  volunteerId: string
  totalPoints: number
  earnedPoints: number
  spentPoints: number
}

export interface DurationSummary {
  volunteerId: string
  totalDuration: number
  taskCount: number
  confirmedDuration: number
  pendingDuration: number
}

export interface RankingItem {
  volunteerId: string
  volunteerName: string
  avatar: string
  totalDuration: number
  taskCount: number
  rank: number
}

export interface PaginationResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}
