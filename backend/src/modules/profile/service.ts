import { VolunteerProfile, Organization, PaginationResult } from '../../types';
import { InMemoryStore } from '../../common/store';
import { generateId, now } from '../../common/id';
import { durationService } from '../duration/service';

class ProfileService {
  private volunteerStore = new InMemoryStore<VolunteerProfile>();
  private orgStore = new InMemoryStore<Organization>();

  constructor() {
    this.initMockData();
  }

  private initMockData() {
    const orgs: Organization[] = [
      {
        id: 'org-001',
        name: '阳光公益基金会',
        logo: '☀️',
        description: '致力于社区服务和公益事业的非营利组织',
        contactName: '张主任',
        contactPhone: '13800138000',
        address: '北京市朝阳区公益路88号',
        createdAt: '2023-01-01T00:00:00.000Z',
      },
      {
        id: 'org-002',
        name: '绿色地球环保协会',
        logo: '🌍',
        description: '专注环境保护和可持续发展的公益组织',
        contactName: '李秘书长',
        contactPhone: '13900139000',
        address: '上海市浦东新区环保路123号',
        createdAt: '2023-03-15T00:00:00.000Z',
      },
      {
        id: 'org-003',
        name: '爱心救助联盟',
        logo: '💝',
        description: '帮助困难群体，传递温暖与希望',
        contactName: '王会长',
        contactPhone: '13700137000',
        address: '广州市天河区爱心路66号',
        createdAt: '2023-06-01T00:00:00.000Z',
      },
    ];

    orgs.forEach((org) => this.orgStore.create(org));

    const volunteers: VolunteerProfile[] = [
      {
        id: 'vol-001',
        name: '李明',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=liming',
        phone: '13811112222',
        email: 'liming@example.com',
        bio: '热爱公益，希望用行动传递温暖。',
        skills: ['急救', '教育辅导', '驾驶'],
        serviceAreas: ['社区服务', '教育支持', '应急救援'],
        creditScore: 95,
        joinDate: '2023-06-01T00:00:00.000Z',
        totalTasks: 12,
        totalDuration: 4800,
      },
      {
        id: 'vol-002',
        name: '王芳',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=wangfang',
        phone: '13822223333',
        email: 'wangfang@example.com',
        bio: '退休教师，热衷于支教和文化传播。',
        skills: ['语文教学', '英语翻译', '书法'],
        serviceAreas: ['教育支持', '文化传播'],
        creditScore: 92,
        joinDate: '2023-08-15T00:00:00.000Z',
        totalTasks: 8,
        totalDuration: 3200,
      },
      {
        id: 'vol-003',
        name: '张伟',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=zhangwei',
        phone: '13833334444',
        email: 'zhangwei@example.com',
        bio: '程序员，希望用技术改变世界。',
        skills: ['编程', 'IT支持', '新媒体运营'],
        serviceAreas: ['科技服务', '社区服务'],
        creditScore: 88,
        joinDate: '2024-01-10T00:00:00.000Z',
        totalTasks: 5,
        totalDuration: 1500,
      },
    ];

    volunteers.forEach((v) => this.volunteerStore.create(v));
  }

  getVolunteerProfile(id: string): VolunteerProfile | undefined {
    const profile = this.volunteerStore.findById(id);
    if (profile) {
      const summary = durationService.getVolunteerSummary(id);
      return {
        ...profile,
        totalTasks: summary.taskCount,
        totalDuration: summary.confirmedDuration,
      };
    }
    return profile;
  }

  updateVolunteerProfile(id: string, updates: Partial<VolunteerProfile>): VolunteerProfile | undefined {
    return this.volunteerStore.update(id, updates);
  }

  listVolunteers(params: {
    page: number;
    pageSize: number;
    keyword?: string;
    skill?: string;
    serviceArea?: string;
  }): PaginationResult<VolunteerProfile> {
    const { page, pageSize, keyword, skill, serviceArea } = params;
    return this.volunteerStore.paginate(
      page,
      pageSize,
      (v) => {
        if (keyword && !v.name.includes(keyword)) return false;
        if (skill && !v.skills.includes(skill)) return false;
        if (serviceArea && !v.serviceAreas.includes(serviceArea)) return false;
        return true;
      },
      (a, b) => b.creditScore - a.creditScore
    );
  }

  updateCreditScore(volunteerId: string, delta: number): VolunteerProfile | undefined {
    const profile = this.volunteerStore.findById(volunteerId);
    if (!profile) return undefined;
    const newScore = Math.max(0, Math.min(100, profile.creditScore + delta));
    return this.volunteerStore.update(volunteerId, { creditScore: newScore });
  }

  getOrganization(id: string): Organization | undefined {
    return this.orgStore.findById(id);
  }

  listOrganizations(): Organization[] {
    return this.orgStore.findAll();
  }

  createOrganization(params: {
    name: string;
    logo: string;
    description: string;
    contactName: string;
    contactPhone: string;
    address: string;
  }): Organization {
    const org: Organization = {
      id: generateId(),
      ...params,
      createdAt: now(),
    };
    return this.orgStore.create(org);
  }

  addSkill(volunteerId: string, skill: string): VolunteerProfile | undefined {
    const profile = this.volunteerStore.findById(volunteerId);
    if (!profile) return undefined;
    if (profile.skills.includes(skill)) return profile;
    return this.volunteerStore.update(volunteerId, {
      skills: [...profile.skills, skill],
    });
  }

  removeSkill(volunteerId: string, skill: string): VolunteerProfile | undefined {
    const profile = this.volunteerStore.findById(volunteerId);
    if (!profile) return undefined;
    return this.volunteerStore.update(volunteerId, {
      skills: profile.skills.filter((s) => s !== skill),
    });
  }

  addServiceArea(volunteerId: string, area: string): VolunteerProfile | undefined {
    const profile = this.volunteerStore.findById(volunteerId);
    if (!profile) return undefined;
    if (profile.serviceAreas.includes(area)) return profile;
    return this.volunteerStore.update(volunteerId, {
      serviceAreas: [...profile.serviceAreas, area],
    });
  }
}

export const profileService = new ProfileService();
