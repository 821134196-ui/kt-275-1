import { CheckinRecord, CheckinStatus, QRCodePayload, TaskLocation, PaginationResult } from '../../types';
import { InMemoryStore, SimpleLock } from '../../common/store';
import { generateId, now, nowTimestamp } from '../../common/id';
import { isWithinRange, CHECKIN_MAX_DISTANCE } from '../../common/geo';
import { taskService } from '../task/service';
import { dispatchService } from '../dispatch/service';
import * as crypto from 'crypto';

const QR_CODE_EXPIRES_SECONDS = 30;
const CHECKIN_TIME_WINDOW_MINUTES = 30;

class CheckinService {
  private checkinStore = new InMemoryStore<CheckinRecord>();
  private qrCodeStore = new Map<string, QRCodePayload>();
  private lock = new SimpleLock();
  private secret = 'volunteer-checkin-secret-key-2024';

  generateQRCode(taskId: string, orgId: string): QRCodePayload {
    const task = taskService.getTask(taskId);
    if (!task) {
      throw new Error('任务不存在');
    }

    const createdAt = nowTimestamp();
    const expiresAt = createdAt + QR_CODE_EXPIRES_SECONDS * 1000;
    const token = generateId();

    const signature = this.signQRCode(token, taskId, orgId, createdAt, expiresAt);

    const payload: QRCodePayload = {
      token,
      taskId,
      orgId,
      createdAt,
      expiresAt,
      signature,
    };

    this.qrCodeStore.set(token, payload);
    return payload;
  }

  private signQRCode(
    token: string,
    taskId: string,
    orgId: string,
    createdAt: number,
    expiresAt: number
  ): string {
    const data = `${token}:${taskId}:${orgId}:${createdAt}:${expiresAt}:${this.secret}`;
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  verifyQRCode(token: string): { valid: boolean; payload?: QRCodePayload; reason?: string } {
    const payload = this.qrCodeStore.get(token);
    if (!payload) {
      return { valid: false, reason: 'INVALID_QR_CODE' };
    }

    const expectedSignature = this.signQRCode(
      payload.token,
      payload.taskId,
      payload.orgId,
      payload.createdAt,
      payload.expiresAt
    );
    if (payload.signature !== expectedSignature) {
      return { valid: false, reason: 'INVALID_SIGNATURE' };
    }

    if (Date.now() > payload.expiresAt) {
      return { valid: false, reason: 'QR_CODE_EXPIRED' };
    }

    return { valid: true, payload };
  }

  scanCheckin(params: {
    token: string;
    volunteerId: string;
    volunteerName: string;
    location: TaskLocation;
    deviceFingerprint: string;
  }): CheckinRecord {
    const { token, volunteerId, volunteerName, location, deviceFingerprint } = params;
    const verification = this.verifyQRCode(token);

    if (!verification.valid) {
      if (verification.reason === 'QR_CODE_EXPIRED') {
        throw new Error('QR_CODE_EXPIRED');
      }
      throw new Error('INVALID_QR_CODE');
    }

    const taskId = verification.payload!.taskId;
    return this.doCheckin(taskId, volunteerId, volunteerName, location, deviceFingerprint, false);
  }

  locationCheckin(params: {
    taskId: string;
    volunteerId: string;
    volunteerName: string;
    location: TaskLocation;
    deviceFingerprint: string;
  }): CheckinRecord {
    return this.doCheckin(
      params.taskId,
      params.volunteerId,
      params.volunteerName,
      params.location,
      params.deviceFingerprint,
      false
    );
  }

  private doCheckin(
    taskId: string,
    volunteerId: string,
    volunteerName: string,
    location: TaskLocation,
    deviceFingerprint: string,
    isMakeup: boolean
  ): CheckinRecord {
    const lockKey = `checkin:${taskId}:${volunteerId}`;
    return this.lock.withLock(lockKey, () => {
      const task = taskService.getTask(taskId);
      if (!task) {
        throw new Error('任务不存在');
      }

      const approved = dispatchService.getApprovedVolunteers(taskId);
      const isApproved = approved.some((a) => a.volunteerId === volunteerId);
      if (!isApproved) {
        throw new Error('NOT_APPROVED');
      }

      const existing = this.checkinStore.findOne(
        (c) => c.taskId === taskId && c.volunteerId === volunteerId && c.status !== 'absent'
      );
      if (existing && existing.status === 'checked_in') {
        throw new Error('ALREADY_CHECKED_IN');
      }
      if (existing && existing.status === 'checked_out') {
        throw new Error('ALREADY_CHECKED_OUT');
      }

      if (!isMakeup && !this.isCheckinTimeValid(task.startTime)) {
        throw new Error('CHECKIN_TIME_INVALID');
      }

      if (!isMakeup && !isWithinRange(location, task.location, CHECKIN_MAX_DISTANCE)) {
        throw new Error('LOCATION_OUT_OF_RANGE');
      }

      if (!isMakeup && this.isDeviceSuspicious(taskId, volunteerId, deviceFingerprint)) {
        throw new Error('SUSPICIOUS_DEVICE');
      }

      const checkin: CheckinRecord = {
        id: generateId(),
        taskId,
        volunteerId,
        volunteerName,
        status: 'checked_in',
        checkinTime: now(),
        actualDuration: 0,
        checkinLocation: location,
        deviceFingerprint,
        isMakeup,
        createdAt: now(),
      };

      this.checkinStore.create(checkin);
      return checkin;
    });
  }

  private isCheckinTimeValid(taskStartTime: string): boolean {
    const taskStart = new Date(taskStartTime).getTime();
    const nowTime = Date.now();
    const windowMs = CHECKIN_TIME_WINDOW_MINUTES * 60 * 1000;
    return nowTime >= taskStart - windowMs && nowTime <= taskStart + windowMs;
  }

  private isDeviceSuspicious(taskId: string, volunteerId: string, deviceFingerprint: string): boolean {
    const sameDeviceOthers = this.checkinStore.findMany(
      (c) => c.taskId === taskId && c.volunteerId !== volunteerId && c.deviceFingerprint === deviceFingerprint
    );
    return sameDeviceOthers.length > 0;
  }

  checkout(params: {
    taskId: string;
    volunteerId: string;
    location: TaskLocation;
  }): CheckinRecord {
    const { taskId, volunteerId, location } = params;
    const lockKey = `checkin:${taskId}:${volunteerId}`;

    return this.lock.withLock(lockKey, () => {
      const record = this.checkinStore.findOne(
        (c) => c.taskId === taskId && c.volunteerId === volunteerId && c.status === 'checked_in'
      );
      if (!record) {
        throw new Error('NOT_CHECKED_IN');
      }

      const task = taskService.getTask(taskId);
      if (task && !isWithinRange(location, task.location, CHECKIN_MAX_DISTANCE)) {
        throw new Error('LOCATION_OUT_OF_RANGE');
      }

      const checkinTime = new Date(record.checkinTime!).getTime();
      const checkoutTime = Date.now();
      const actualDuration = Math.round((checkoutTime - checkinTime) / 60000);

      const updated = this.checkinStore.update(record.id, {
        status: 'checked_out',
        checkoutTime: now(),
        actualDuration,
        checkoutLocation: location,
      });

      return updated!;
    });
  }

  getCheckinRecord(id: string): CheckinRecord | undefined {
    return this.checkinStore.findById(id);
  }

  getVolunteerCheckin(taskId: string, volunteerId: string): CheckinRecord | undefined {
    return this.checkinStore.findOne(
      (c) => c.taskId === taskId && c.volunteerId === volunteerId
    );
  }

  listCheckinRecords(params: {
    page: number;
    pageSize: number;
    taskId?: string;
    volunteerId?: string;
    status?: CheckinStatus;
    orgId?: string;
  }): PaginationResult<CheckinRecord> {
    const { page, pageSize, taskId, volunteerId, status, orgId } = params;

    if (orgId) {
      const taskIds = taskService
        .listTasks({ page: 1, pageSize: 1000, orgId })
        .list.map((t) => t.id);
      return this.checkinStore.paginate(
        page,
        pageSize,
        (c) => {
          if (!taskIds.includes(c.taskId)) return false;
          if (taskId && c.taskId !== taskId) return false;
          if (volunteerId && c.volunteerId !== volunteerId) return false;
          if (status && c.status !== status) return false;
          return true;
        },
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    return this.checkinStore.paginate(
      page,
      pageSize,
      (c) => {
        if (taskId && c.taskId !== taskId) return false;
        if (volunteerId && c.volunteerId !== volunteerId) return false;
        if (status && c.status !== status) return false;
        return true;
      },
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  requestMakeup(params: {
    taskId: string;
    volunteerId: string;
    volunteerName: string;
    makeupReason: string;
    checkinTime: string;
    checkoutTime: string;
  }): CheckinRecord {
    const lockKey = `checkin:${params.taskId}:${params.volunteerId}`;

    return this.lock.withLock(lockKey, () => {
      const task = taskService.getTask(params.taskId);
      if (!task) {
        throw new Error('任务不存在');
      }

      const existing = this.checkinStore.findOne(
        (c) => c.taskId === params.taskId && c.volunteerId === params.volunteerId
      );
      if (existing) {
        throw new Error('ALREADY_HAS_RECORD');
      }

      const approved = dispatchService.getApprovedVolunteers(params.taskId);
      const isApproved = approved.some((a) => a.volunteerId === params.volunteerId);
      if (!isApproved) {
        throw new Error('NOT_APPROVED');
      }

      const duration = Math.round(
        (new Date(params.checkoutTime).getTime() - new Date(params.checkinTime).getTime()) / 60000
      );

      const record: CheckinRecord = {
        id: generateId(),
        taskId: params.taskId,
        volunteerId: params.volunteerId,
        volunteerName: params.volunteerName,
        status: 'pending',
        checkinTime: params.checkinTime,
        checkoutTime: params.checkoutTime,
        actualDuration: duration,
        isMakeup: true,
        makeupReason: params.makeupReason,
        makeupApproved: false,
        createdAt: now(),
      };

      this.checkinStore.create(record);
      return record;
    });
  }

  approveMakeup(checkinId: string, approvedBy: string): CheckinRecord | undefined {
    const record = this.checkinStore.findById(checkinId);
    if (!record || !record.isMakeup) return undefined;

    return this.checkinStore.update(checkinId, {
      status: 'checked_out',
      makeupApproved: true,
      makeupApprovedBy: approvedBy,
    });
  }

  rejectMakeup(checkinId: string, rejectReason: string): CheckinRecord | undefined {
    const record = this.checkinStore.findById(checkinId);
    if (!record || !record.isMakeup) return undefined;

    return this.checkinStore.update(checkinId, {
      status: 'absent',
      makeupApproved: false,
      makeupApprovedBy: rejectReason,
    });
  }

  getTaskCheckinStats(taskId: string): {
    total: number;
    checkedIn: number;
    checkedOut: number;
    absent: number;
    pendingMakeup: number;
  } {
    const records = this.checkinStore.findMany((c) => c.taskId === taskId);
    return {
      total: records.length,
      checkedIn: records.filter((r) => r.status === 'checked_in').length,
      checkedOut: records.filter((r) => r.status === 'checked_out').length,
      absent: records.filter((r) => r.status === 'absent').length,
      pendingMakeup: records.filter((r) => r.isMakeup && r.status === 'pending').length,
    };
  }
}

export const checkinService = new CheckinService();
