import { Application, ApplicationStatus, PaginationResult } from '../../types';
import { InMemoryStore, SimpleLock } from '../../common/store';
import { generateId, now } from '../../common/id';
import { taskService } from '../task/service';

class DispatchService {
  private applicationStore = new InMemoryStore<Application>();
  private lock = new SimpleLock();

  applyForTask(params: {
    taskId: string;
    volunteerId: string;
    volunteerName: string;
    applyReason: string;
  }): { application: Application; isWaitlisted: boolean } {
    const { taskId, volunteerId, volunteerName, applyReason } = params;
    const lockKey = `task:${taskId}:apply`;

    return this.lock.withLock(lockKey, () => {
      const task = taskService.getTask(taskId);
      if (!task) {
        throw new Error('任务不存在');
      }

      const existingApp = this.applicationStore.findOne(
        (app) => app.taskId === taskId && app.volunteerId === volunteerId && app.status !== 'cancelled'
      );
      if (existingApp) {
        throw new Error('ALREADY_APPLIED');
      }

      const approvedCount = this.applicationStore.findMany(
        (app) => app.taskId === taskId && app.status === 'approved'
      ).length;

      const isWaitlisted = approvedCount >= task.maxVolunteers;

      const application: Application = {
        id: generateId(),
        taskId,
        volunteerId,
        volunteerName,
        status: isWaitlisted ? 'waitlisted' : 'pending',
        applyReason,
        createdAt: now(),
      };

      this.applicationStore.create(application);
      return { application, isWaitlisted };
    });
  }

  getApplication(id: string): Application | undefined {
    return this.applicationStore.findById(id);
  }

  listApplications(params: {
    page: number;
    pageSize: number;
    taskId?: string;
    volunteerId?: string;
    status?: ApplicationStatus;
    orgId?: string;
  }): PaginationResult<Application> {
    const { page, pageSize, taskId, volunteerId, status, orgId } = params;

    if (orgId) {
      const taskIds = taskService
        .listTasks({ page: 1, pageSize: 1000, orgId })
        .list.map((t) => t.id);
      return this.applicationStore.paginate(
        page,
        pageSize,
        (app) => {
          if (!taskIds.includes(app.taskId)) return false;
          if (taskId && app.taskId !== taskId) return false;
          if (volunteerId && app.volunteerId !== volunteerId) return false;
          if (status && app.status !== status) return false;
          return true;
        },
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    return this.applicationStore.paginate(
      page,
      pageSize,
      (app) => {
        if (taskId && app.taskId !== taskId) return false;
        if (volunteerId && app.volunteerId !== volunteerId) return false;
        if (status && app.status !== status) return false;
        return true;
      },
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  approveApplication(applicationId: string, reviewedBy: string): Application | undefined {
    const app = this.applicationStore.findById(applicationId);
    if (!app) return undefined;

    const lockKey = `task:${app.taskId}:approve`;
    return this.lock.withLock(lockKey, () => {
      const task = taskService.getTask(app.taskId);
      if (!task) return undefined;

      const approvedCount = this.applicationStore.findMany(
        (a) => a.taskId === app.taskId && a.status === 'approved'
      ).length;

      if (approvedCount >= task.maxVolunteers) {
        throw new Error('TASK_FULL');
      }

      const updated = this.applicationStore.update(applicationId, {
        status: 'approved',
        reviewedBy,
        reviewedAt: now(),
      });

      if (updated) {
        taskService.updateVolunteerCount(app.taskId, 1);
      }

      return updated;
    });
  }

  rejectApplication(applicationId: string, reviewedBy: string, rejectReason: string): Application | undefined {
    return this.applicationStore.update(applicationId, {
      status: 'rejected',
      reviewedBy,
      reviewedAt: now(),
      rejectReason,
    });
  }

  cancelApplication(applicationId: string): Application | undefined {
    const app = this.applicationStore.findById(applicationId);
    if (!app) return undefined;

    const wasApproved = app.status === 'approved';
    const updated = this.applicationStore.update(applicationId, { status: 'cancelled' });

    if (wasApproved && updated) {
      taskService.updateVolunteerCount(app.taskId, -1);
      this.promoteWaitlist(app.taskId);
    }

    return updated;
  }

  private promoteWaitlist(taskId: string): void {
    const waitlisted = this.applicationStore
      .findMany((app) => app.taskId === taskId && app.status === 'waitlisted')
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    if (waitlisted.length === 0) return;

    const task = taskService.getTask(taskId);
    if (!task) return;

    const approvedCount = this.applicationStore.findMany(
      (app) => app.taskId === taskId && app.status === 'approved'
    ).length;

    const toPromote = waitlisted.slice(0, task.maxVolunteers - approvedCount);

    for (const app of toPromote) {
      this.applicationStore.update(app.id, { status: 'pending' });
    }
  }

  assignVolunteer(params: {
    taskId: string;
    volunteerId: string;
    volunteerName: string;
    assignedBy: string;
  }): Application {
    const { taskId, volunteerId, volunteerName, assignedBy } = params;
    const lockKey = `task:${taskId}:assign`;

    return this.lock.withLock(lockKey, () => {
      const task = taskService.getTask(taskId);
      if (!task) {
        throw new Error('任务不存在');
      }

      const approvedCount = this.applicationStore.findMany(
        (app) => app.taskId === taskId && app.status === 'approved'
      ).length;

      if (approvedCount >= task.maxVolunteers) {
        throw new Error('TASK_FULL');
      }

      const existingApp = this.applicationStore.findOne(
        (app) => app.taskId === taskId && app.volunteerId === volunteerId && app.status !== 'cancelled'
      );

      if (existingApp) {
        this.applicationStore.update(existingApp.id, {
          status: 'approved',
          reviewedBy: assignedBy,
          reviewedAt: now(),
        });
        taskService.updateVolunteerCount(taskId, 1);
        return { ...existingApp, status: 'approved', reviewedBy: assignedBy, reviewedAt: now() };
      }

      const application: Application = {
        id: generateId(),
        taskId,
        volunteerId,
        volunteerName,
        status: 'approved',
        applyReason: '组织直接派单',
        reviewedBy: assignedBy,
        reviewedAt: now(),
        createdAt: now(),
      };

      this.applicationStore.create(application);
      taskService.updateVolunteerCount(taskId, 1);
      return application;
    });
  }

  reassignVolunteer(params: {
    taskId: string;
    oldVolunteerId: string;
    newVolunteerId: string;
    newVolunteerName: string;
    reassignedBy: string;
  }): { oldApp: Application; newApp: Application } | undefined {
    const oldApp = this.applicationStore.findOne(
      (app) => app.taskId === params.taskId && app.volunteerId === params.oldVolunteerId && app.status === 'approved'
    );
    if (!oldApp) return undefined;

    this.cancelApplication(oldApp.id);

    const newApp = this.assignVolunteer({
      taskId: params.taskId,
      volunteerId: params.newVolunteerId,
      volunteerName: params.newVolunteerName,
      assignedBy: params.reassignedBy,
    });

    return { oldApp: { ...oldApp, status: 'cancelled' }, newApp };
  }

  getWaitlist(taskId: string): Application[] {
    return this.applicationStore
      .findMany((app) => app.taskId === taskId && app.status === 'waitlisted')
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  getApprovedVolunteers(taskId: string): Application[] {
    return this.applicationStore.findMany(
      (app) => app.taskId === taskId && app.status === 'approved'
    );
  }
}

export const dispatchService = new DispatchService();
