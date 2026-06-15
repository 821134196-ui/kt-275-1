import {
  DurationRecord,
  DurationStatus,
  VolunteerDurationSummary,
  PaginationResult,
} from '../../types';
import { InMemoryStore, SimpleLock } from '../../common/store';
import { generateId, now } from '../../common/id';
import { checkinService } from '../checkin/service';
import { taskService } from '../task/service';
import * as crypto from 'crypto';

class DurationService {
  private durationStore = new InMemoryStore<DurationRecord>();
  private idempotentKeys = new Set<string>();
  private lock = new SimpleLock();

  private generateIdempotentKey(volunteerId: string, taskId: string, checkinId: string): string {
    const raw = `${volunteerId}:${taskId}:${checkinId}`;
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  creditDurationFromCheckin(checkinId: string): DurationRecord {
    const lockKey = `duration:credit:${checkinId}`;
    return this.lock.withLock(lockKey, () => {
      const checkin = checkinService.getCheckinRecord(checkinId);
      if (!checkin) {
        throw new Error('CHECKIN_NOT_FOUND');
      }
      if (checkin.status !== 'checked_out') {
        throw new Error('NOT_CHECKED_OUT');
      }

      const idempotentKey = this.generateIdempotentKey(
        checkin.volunteerId,
        checkin.taskId,
        checkinId
      );

      if (this.idempotentKeys.has(idempotentKey)) {
        const existing = this.durationStore.findOne(
          (d) => d.idempotentKey === idempotentKey
        );
        if (existing) return existing;
      }

      const task = taskService.getTask(checkin.taskId);
      if (!task) {
        throw new Error('TASK_NOT_FOUND');
      }

      const record: DurationRecord = {
        id: generateId(),
        idempotentKey,
        volunteerId: checkin.volunteerId,
        taskId: checkin.taskId,
        taskTitle: task.title,
        orgId: task.orgId,
        orgName: task.orgName,
        duration: checkin.actualDuration,
        status: 'pending',
        checkinId,
        version: 1,
        createdAt: now(),
        updatedAt: now(),
      };

      this.durationStore.create(record);
      this.idempotentKeys.add(idempotentKey);

      return record;
    });
  }

  safeCreditDuration(params: {
    volunteerId: string;
    taskId: string;
    checkinId: string;
    duration: number;
  }): { record: DurationRecord; isNew: boolean } {
    const idempotentKey = this.generateIdempotentKey(
      params.volunteerId,
      params.taskId,
      params.checkinId
    );

    const lockKey = `duration:safe:${idempotentKey}`;
    return this.lock.withLock(lockKey, () => {
      const existing = this.durationStore.findOne(
        (d) => d.idempotentKey === idempotentKey
      );

      if (existing) {
        return { record: existing, isNew: false };
      }

      const task = taskService.getTask(params.taskId);
      if (!task) {
        throw new Error('TASK_NOT_FOUND');
      }

      const record: DurationRecord = {
        id: generateId(),
        idempotentKey,
        volunteerId: params.volunteerId,
        taskId: params.taskId,
        taskTitle: task.title,
        orgId: task.orgId,
        orgName: task.orgName,
        duration: params.duration,
        status: 'pending',
        checkinId: params.checkinId,
        version: 1,
        createdAt: now(),
        updatedAt: now(),
      };

      this.durationStore.create(record);
      this.idempotentKeys.add(idempotentKey);

      return { record, isNew: true };
    });
  }

  confirmDuration(id: string, confirmedBy: string): DurationRecord | undefined {
    const lockKey = `duration:confirm:${id}`;
    return this.lock.withLock(lockKey, () => {
      const record = this.durationStore.findById(id);
      if (!record) return undefined;

      if (record.status === 'confirmed' || record.status === 'credited') {
        return record;
      }

      const updated = this.durationStore.update(id, {
        status: 'confirmed',
        confirmedBy,
        confirmedAt: now(),
        version: record.version + 1,
        updatedAt: now(),
      });

      return updated;
    });
  }

  confirmDurationWithVersion(
    id: string,
    expectedVersion: number,
    confirmedBy: string
  ): DurationRecord | undefined {
    const lockKey = `duration:confirm:${id}`;
    return this.lock.withLock(lockKey, () => {
      const record = this.durationStore.findById(id);
      if (!record) return undefined;
      if (record.version !== expectedVersion) {
        throw new Error('VERSION_CONFLICT');
      }

      return this.durationStore.update(id, {
        status: 'confirmed',
        confirmedBy,
        confirmedAt: now(),
        version: record.version + 1,
        updatedAt: now(),
      });
    });
  }

  batchConfirm(ids: string[], confirmedBy: string): { confirmed: number; skipped: number } {
    let confirmed = 0;
    let skipped = 0;

    for (const id of ids) {
      try {
        const result = this.confirmDuration(id, confirmedBy);
        if (result) {
          confirmed++;
        } else {
          skipped++;
        }
      } catch {
        skipped++;
      }
    }

    return { confirmed, skipped };
  }

  raiseDispute(id: string, disputeReason: string): DurationRecord | undefined {
    const record = this.durationStore.findById(id);
    if (!record) return undefined;

    return this.durationStore.update(id, {
      status: 'disputed',
      disputeReason,
      version: record.version + 1,
      updatedAt: now(),
    });
  }

  resolveDispute(
    id: string,
    resolution: 'confirm' | 'reject' | 'adjust',
    resolutionNote: string,
    adjustedDuration?: number
  ): DurationRecord | undefined {
    const record = this.durationStore.findById(id);
    if (!record || record.status !== 'disputed') return undefined;

    const updates: Partial<DurationRecord> = {
      disputeResolved: true,
      disputeResolution: resolutionNote,
      version: record.version + 1,
      updatedAt: now(),
    };

    if (resolution === 'confirm') {
      updates.status = 'confirmed';
    } else if (resolution === 'reject') {
      updates.status = 'pending';
    } else if (resolution === 'adjust' && adjustedDuration !== undefined) {
      updates.duration = adjustedDuration;
      updates.status = 'confirmed';
    }

    return this.durationStore.update(id, updates);
  }

  getDurationRecord(id: string): DurationRecord | undefined {
    return this.durationStore.findById(id);
  }

  listDurationRecords(params: {
    page: number;
    pageSize: number;
    volunteerId?: string;
    orgId?: string;
    taskId?: string;
    status?: DurationStatus;
  }): PaginationResult<DurationRecord> {
    const { page, pageSize, volunteerId, orgId, taskId, status } = params;

    return this.durationStore.paginate(
      page,
      pageSize,
      (d) => {
        if (volunteerId && d.volunteerId !== volunteerId) return false;
        if (orgId && d.orgId !== orgId) return false;
        if (taskId && d.taskId !== taskId) return false;
        if (status && d.status !== status) return false;
        return true;
      },
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  getVolunteerSummary(volunteerId: string): VolunteerDurationSummary {
    const records = this.durationStore.findMany((d) => d.volunteerId === volunteerId);

    const totalDuration = records.reduce((sum, r) => sum + r.duration, 0);
    const confirmedDuration = records
      .filter((r) => r.status === 'confirmed' || r.status === 'credited')
      .reduce((sum, r) => sum + r.duration, 0);
    const pendingDuration = records
      .filter((r) => r.status === 'pending' || r.status === 'disputed')
      .reduce((sum, r) => sum + r.duration, 0);

    const taskIds = new Set(records.map((r) => r.taskId));

    return {
      volunteerId,
      totalDuration,
      taskCount: taskIds.size,
      confirmedDuration,
      pendingDuration,
    };
  }

  getVolunteerMonthlyStats(volunteerId: string): { month: string; duration: number; taskCount: number }[] {
    const records = this.durationStore.findMany((d) => d.volunteerId === volunteerId);
    const monthMap = new Map<string, { duration: number; taskIds: Set<string> }>();

    for (const record of records) {
      const date = new Date(record.createdAt);
      const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthMap.has(month)) {
        monthMap.set(month, { duration: 0, taskIds: new Set() });
      }

      const data = monthMap.get(month)!;
      data.duration += record.duration;
      data.taskIds.add(record.taskId);
    }

    return Array.from(monthMap.entries())
      .map(([month, data]) => ({
        month,
        duration: data.duration,
        taskCount: data.taskIds.size,
      }))
      .sort((a, b) => b.month.localeCompare(a.month));
  }

  generateCertificate(volunteerId: string, volunteerName: string): {
    volunteerId: string;
    volunteerName: string;
    totalDuration: number;
    taskCount: number;
    certificateNumber: string;
    issuedAt: string;
    period: string;
  } {
    const summary = this.getVolunteerSummary(volunteerId);
    const certificateNumber = `VOL-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    return {
      volunteerId,
      volunteerName,
      totalDuration: summary.confirmedDuration,
      taskCount: summary.taskCount,
      certificateNumber,
      issuedAt: now(),
      period: '累计',
    };
  }
}

export const durationService = new DurationService();
