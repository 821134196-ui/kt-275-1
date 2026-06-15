import {
  Badge,
  VolunteerBadge,
  PointRecord,
  VolunteerPointSummary,
  VolunteerRankingItem,
  PaginationResult,
} from '../../types';
import { InMemoryStore, SimpleLock } from '../../common/store';
import { generateId, now } from '../../common/id';
import { durationService } from '../duration/service';

const POINTS_PER_HOUR = 10;

const DEFAULT_BADGES: Omit<Badge, 'id'>[] = [
  { name: '初心者', description: '完成首次志愿服务', icon: '🌟', condition: 'first_task', threshold: 1 },
  { name: '热心肠', description: '累计服务满10小时', icon: '💚', condition: 'total_hours', threshold: 600 },
  { name: '达人志愿者', description: '累计服务满50小时', icon: '🏆', condition: 'total_hours', threshold: 3000 },
  { name: '传奇志愿者', description: '累计服务满100小时', icon: '👑', condition: 'total_hours', threshold: 6000 },
  { name: '月度之星', description: '单月服务满20小时', icon: '⭐', condition: 'monthly_hours', threshold: 1200 },
  { name: '连续签到', description: '连续参加5次任务', icon: '🔥', condition: 'consecutive_tasks', threshold: 5 },
  { name: '技能达人', description: '掌握5种以上技能', icon: '🎯', condition: 'skills', threshold: 5 },
  { name: '资深志愿者', description: '加入满1年', icon: '🎖️', condition: 'join_years', threshold: 1 },
];

class IncentiveService {
  private badgeStore = new InMemoryStore<Badge>();
  private volunteerBadges = new Map<string, VolunteerBadge[]>();
  private pointStore = new InMemoryStore<PointRecord>();
  private lock = new SimpleLock();

  constructor() {
    DEFAULT_BADGES.forEach((badge) => {
      this.badgeStore.create({ id: generateId(), ...badge });
    });
  }

  listBadges(): Badge[] {
    return this.badgeStore.findAll();
  }

  getBadge(id: string): Badge | undefined {
    return this.badgeStore.findById(id);
  }

  addPoints(params: {
    volunteerId: string;
    points: number;
    reason: string;
    relatedTaskId?: string;
  }): PointRecord {
    const lockKey = `points:${params.volunteerId}`;
    return this.lock.withLock(lockKey, () => {
      const record: PointRecord = {
        id: generateId(),
        volunteerId: params.volunteerId,
        points: params.points,
        reason: params.reason,
        type: 'earn',
        relatedTaskId: params.relatedTaskId,
        createdAt: now(),
      };
      this.pointStore.create(record);
      this.checkBadges(params.volunteerId);
      return record;
    });
  }

  spendPoints(params: {
    volunteerId: string;
    points: number;
    reason: string;
  }): PointRecord {
    const lockKey = `points:${params.volunteerId}`;
    return this.lock.withLock(lockKey, () => {
      const summary = this.getPointSummary(params.volunteerId);
      if (summary.totalPoints < params.points) {
        throw new Error('INSUFFICIENT_POINTS');
      }

      const record: PointRecord = {
        id: generateId(),
        volunteerId: params.volunteerId,
        points: params.points,
        reason: params.reason,
        type: 'spend',
        createdAt: now(),
      };
      this.pointStore.create(record);
      return record;
    });
  }

  awardDurationPoints(volunteerId: string, taskId: string, durationMinutes: number): PointRecord {
    const points = Math.floor(durationMinutes / 60) * POINTS_PER_HOUR;
    if (points <= 0) {
      return {} as PointRecord;
    }
    return this.addPoints({
      volunteerId,
      points,
      reason: `志愿服务时长奖励`,
      relatedTaskId: taskId,
    });
  }

  getPointSummary(volunteerId: string): VolunteerPointSummary {
    const records = this.pointStore.findMany((p) => p.volunteerId === volunteerId);
    const earnedPoints = records
      .filter((r) => r.type === 'earn')
      .reduce((sum, r) => sum + r.points, 0);
    const spentPoints = records
      .filter((r) => r.type === 'spend')
      .reduce((sum, r) => sum + r.points, 0);

    return {
      volunteerId,
      totalPoints: earnedPoints - spentPoints,
      earnedPoints,
      spentPoints,
    };
  }

  listPointRecords(params: {
    page: number;
    pageSize: number;
    volunteerId: string;
    type?: 'earn' | 'spend';
  }): PaginationResult<PointRecord> {
    const { page, pageSize, volunteerId, type } = params;
    return this.pointStore.paginate(
      page,
      pageSize,
      (p) => {
        if (p.volunteerId !== volunteerId) return false;
        if (type && p.type !== type) return false;
        return true;
      },
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  getVolunteerBadges(volunteerId: string): (Badge & { earnedAt: string })[] {
    const earned = this.volunteerBadges.get(volunteerId) || [];
    return earned.map((vb) => {
      const badge = this.badgeStore.findById(vb.badgeId)!;
      return { ...badge, earnedAt: vb.earnedAt };
    });
  }

  private checkBadges(volunteerId: string): void {
    const durationSummary = durationService.getVolunteerSummary(volunteerId);
    const pointSummary = this.getPointSummary(volunteerId);
    const allBadges = this.badgeStore.findAll();
    const earnedBadgeIds = (this.volunteerBadges.get(volunteerId) || []).map((b) => b.badgeId);

    for (const badge of allBadges) {
      if (earnedBadgeIds.includes(badge.id)) continue;

      let earned = false;
      switch (badge.condition) {
        case 'first_task':
          earned = durationSummary.taskCount >= badge.threshold;
          break;
        case 'total_hours':
          earned = durationSummary.confirmedDuration >= badge.threshold;
          break;
        case 'skills':
          earned = false;
          break;
        default:
          break;
      }

      if (earned) {
        const earnedList = this.volunteerBadges.get(volunteerId) || [];
        earnedList.push({ badgeId: badge.id, earnedAt: now() });
        this.volunteerBadges.set(volunteerId, earnedList);
      }
    }
  }

  getRanking(limit = 20): VolunteerRankingItem[] {
    const durationMap = new Map<string, { duration: number; taskCount: number; name: string; avatar: string }>();

    const allVolunteers = new Set<string>();
    const allRecords = durationService.listDurationRecords({
      page: 1,
      pageSize: 1000,
    });

    for (const record of allRecords.list) {
      if (record.status === 'confirmed' || record.status === 'credited') {
        allVolunteers.add(record.volunteerId);
        const current = durationMap.get(record.volunteerId) || {
          duration: 0,
          taskCount: 0,
          name: record.volunteerId,
          avatar: '',
        };
        current.duration += record.duration;
        durationMap.set(record.volunteerId, current);
      }
    }

    const taskCountMap = new Map<string, Set<string>>();
    for (const record of allRecords.list) {
      if (record.status === 'confirmed' || record.status === 'credited') {
        if (!taskCountMap.has(record.volunteerId)) {
          taskCountMap.set(record.volunteerId, new Set());
        }
        taskCountMap.get(record.volunteerId)!.add(record.taskId);
      }
    }

    const ranking: VolunteerRankingItem[] = [];
    for (const [volunteerId, data] of durationMap.entries()) {
      ranking.push({
        volunteerId,
        volunteerName: `志愿者${volunteerId.substr(0, 6)}`,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${volunteerId}`,
        totalDuration: data.duration,
        taskCount: taskCountMap.get(volunteerId)?.size || 0,
        rank: 0,
      });
    }

    ranking.sort((a, b) => b.totalDuration - a.totalDuration);
    ranking.forEach((item, index) => {
      item.rank = index + 1;
    });

    return ranking.slice(0, limit);
  }

  exchangeReward(params: {
    volunteerId: string;
    rewardId: string;
    rewardName: string;
    points: number;
  }): { success: boolean; record?: PointRecord; message: string } {
    try {
      const record = this.spendPoints({
        volunteerId: params.volunteerId,
        points: params.points,
        reason: `兑换 ${params.rewardName}`,
      });
      return { success: true, record, message: '兑换成功' };
    } catch (e: any) {
      if (e.message === 'INSUFFICIENT_POINTS') {
        return { success: false, message: '积分不足' };
      }
      return { success: false, message: e.message };
    }
  }
}

export const incentiveService = new IncentiveService();
