export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data?: T;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginationResult<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type TaskStatus = 'draft' | 'published' | 'recruiting' | 'in_progress' | 'completed' | 'cancelled';
export type TaskPriority = 'normal' | 'urgent';
export type TaskCycle = 'none' | 'daily' | 'weekly' | 'monthly';

export interface TaskLocation {
  address: string;
  latitude: number;
  longitude: number;
}

export interface Task {
  id: string;
  orgId: string;
  orgName: string;
  title: string;
  description: string;
  location: TaskLocation;
  startTime: string;
  endTime: string;
  skillTags: string[];
  maxVolunteers: number;
  currentVolunteers: number;
  estimatedDuration: number;
  status: TaskStatus;
  priority: TaskPriority;
  cycle: TaskCycle;
  templateId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskTemplate {
  id: string;
  orgId: string;
  name: string;
  title: string;
  description: string;
  location: TaskLocation;
  skillTags: string[];
  estimatedDuration: number;
  createdAt: string;
}

export type ApplicationStatus = 'pending' | 'approved' | 'rejected' | 'waitlisted' | 'cancelled';

export interface Application {
  id: string;
  taskId: string;
  volunteerId: string;
  volunteerName: string;
  status: ApplicationStatus;
  applyReason: string;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectReason?: string;
  createdAt: string;
}

export type CheckinStatus = 'pending' | 'checked_in' | 'checked_out' | 'absent';

export interface CheckinRecord {
  id: string;
  taskId: string;
  volunteerId: string;
  volunteerName: string;
  status: CheckinStatus;
  checkinTime?: string;
  checkoutTime?: string;
  actualDuration: number;
  checkinLocation?: TaskLocation;
  checkoutLocation?: TaskLocation;
  qrCodeToken?: string;
  deviceFingerprint?: string;
  isMakeup: boolean;
  makeupReason?: string;
  makeupApproved?: boolean;
  makeupApprovedBy?: string;
  createdAt: string;
}

export interface QRCodePayload {
  token: string;
  taskId: string;
  orgId: string;
  createdAt: number;
  expiresAt: number;
  signature: string;
}

export type DurationStatus = 'pending' | 'confirmed' | 'disputed' | 'credited';

export interface DurationRecord {
  id: string;
  idempotentKey: string;
  volunteerId: string;
  taskId: string;
  taskTitle: string;
  orgId: string;
  orgName: string;
  duration: number;
  status: DurationStatus;
  checkinId: string;
  confirmedBy?: string;
  confirmedAt?: string;
  disputeReason?: string;
  disputeResolved?: boolean;
  disputeResolution?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface VolunteerDurationSummary {
  volunteerId: string;
  totalDuration: number;
  taskCount: number;
  confirmedDuration: number;
  pendingDuration: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition: string;
  threshold: number;
}

export interface VolunteerBadge {
  badgeId: string;
  earnedAt: string;
}

export interface PointRecord {
  id: string;
  volunteerId: string;
  points: number;
  reason: string;
  type: 'earn' | 'spend';
  relatedTaskId?: string;
  createdAt: string;
}

export interface VolunteerPointSummary {
  volunteerId: string;
  totalPoints: number;
  earnedPoints: number;
  spentPoints: number;
}

export interface VolunteerProfile {
  id: string;
  name: string;
  avatar: string;
  phone: string;
  email: string;
  bio: string;
  skills: string[];
  serviceAreas: string[];
  creditScore: number;
  joinDate: string;
  totalTasks: number;
  totalDuration: number;
}

export interface Organization {
  id: string;
  name: string;
  logo: string;
  description: string;
  contactName: string;
  contactPhone: string;
  address: string;
  createdAt: string;
}

export interface OrgStats {
  orgId: string;
  totalTasks: number;
  totalVolunteers: number;
  totalServiceDuration: number;
  totalServicePeople: number;
  activeVolunteers: number;
  monthlyStats: MonthlyStat[];
}

export interface MonthlyStat {
  month: string;
  taskCount: number;
  duration: number;
  volunteerCount: number;
}

export interface VolunteerRankingItem {
  volunteerId: string;
  volunteerName: string;
  avatar: string;
  totalDuration: number;
  taskCount: number;
  rank: number;
}
