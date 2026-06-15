import { OrgStats, MonthlyStat } from '../../types';
import { taskService } from '../task/service';
import { durationService } from '../duration/service';
import { dispatchService } from '../dispatch/service';

class StatsService {
  getOrgStats(orgId: string): OrgStats {
    const tasksResult = taskService.listTasks({
      page: 1,
      pageSize: 1000,
      orgId,
    });

    const taskIds = tasksResult.list.map((t) => t.id);
    const totalTasks = tasksResult.total;

    const durationResult = durationService.listDurationRecords({
      page: 1,
      pageSize: 1000,
      orgId,
    });

    const totalServiceDuration = durationResult.list
      .filter((d) => d.status === 'confirmed' || d.status === 'credited')
      .reduce((sum, d) => sum + d.duration, 0);

    const volunteerIds = new Set(durationResult.list.map((d) => d.volunteerId));
    const totalVolunteers = volunteerIds.size;

    const activeVolunteers = this.calculateActiveVolunteers(orgId);

    const totalServicePeople = this.calculateTotalServicePeople(taskIds);

    const monthlyStats = this.calculateMonthlyStats(orgId);

    return {
      orgId,
      totalTasks,
      totalVolunteers,
      totalServiceDuration,
      totalServicePeople,
      activeVolunteers,
      monthlyStats,
    };
  }

  private calculateActiveVolunteers(orgId: string): number {
    const durationResult = durationService.listDurationRecords({
      page: 1,
      pageSize: 1000,
      orgId,
    });

    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const activeVolunteers = new Set<string>();

    for (const record of durationResult.list) {
      if (record.status === 'confirmed' || record.status === 'credited') {
        const recordDate = new Date(record.createdAt).getTime();
        if (recordDate >= thirtyDaysAgo) {
          activeVolunteers.add(record.volunteerId);
        }
      }
    }

    return activeVolunteers.size;
  }

  private calculateTotalServicePeople(taskIds: string[]): number {
    let total = 0;
    for (const taskId of taskIds) {
      const volunteers = dispatchService.getApprovedVolunteers(taskId);
      total += volunteers.length;
    }
    return total;
  }

  private calculateMonthlyStats(orgId: string): MonthlyStat[] {
    const durationResult = durationService.listDurationRecords({
      page: 1,
      pageSize: 1000,
      orgId,
    });

    const monthMap = new Map<
      string,
      { duration: number; taskIds: Set<string>; volunteerIds: Set<string> }
    >();

    for (const record of durationResult.list) {
      if (record.status === 'confirmed' || record.status === 'credited') {
        const date = new Date(record.createdAt);
        const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

        if (!monthMap.has(month)) {
          monthMap.set(month, { duration: 0, taskIds: new Set(), volunteerIds: new Set() });
        }

        const data = monthMap.get(month)!;
        data.duration += record.duration;
        data.taskIds.add(record.taskId);
        data.volunteerIds.add(record.volunteerId);
      }
    }

    return Array.from(monthMap.entries())
      .map(([month, data]) => ({
        month,
        taskCount: data.taskIds.size,
        duration: data.duration,
        volunteerCount: data.volunteerIds.size,
      }))
      .sort((a, b) => b.month.localeCompare(a.month))
      .slice(0, 12);
  }

  getTaskStats(taskId: string): {
    taskId: string;
    volunteerCount: number;
    checkinCount: number;
    totalDuration: number;
    avgDuration: number;
  } {
    const volunteers = dispatchService.getApprovedVolunteers(taskId);

    const durationResult = durationService.listDurationRecords({
      page: 1,
      pageSize: 1000,
      taskId,
    });

    const confirmedRecords = durationResult.list.filter(
      (d) => d.status === 'confirmed' || d.status === 'credited'
    );
    const totalDuration = confirmedRecords.reduce((sum, d) => sum + d.duration, 0);
    const avgDuration = confirmedRecords.length > 0 ? totalDuration / confirmedRecords.length : 0;

    return {
      taskId,
      volunteerCount: volunteers.length,
      checkinCount: confirmedRecords.length,
      totalDuration,
      avgDuration,
    };
  }

  getVolunteerActivityTrend(volunteerId: string): { date: string; duration: number }[] {
    const records = durationService.listDurationRecords({
      page: 1,
      pageSize: 1000,
      volunteerId,
    });

    const dayMap = new Map<string, number>();

    for (const record of records.list) {
      if (record.status === 'confirmed' || record.status === 'credited') {
        const date = record.createdAt.split('T')[0];
        dayMap.set(date, (dayMap.get(date) || 0) + record.duration);
      }
    }

    return Array.from(dayMap.entries())
      .map(([date, duration]) => ({ date, duration }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
}

export const statsService = new StatsService();
