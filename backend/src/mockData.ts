import { taskService } from './modules/task/service';
import { dispatchService } from './modules/dispatch/service';
import { checkinService } from './modules/checkin/service';
import { durationService } from './modules/duration/service';
import { incentiveService } from './modules/incentive/service';
import { profileService } from './modules/profile/service';

export async function initMockData() {
  console.log('📦 正在初始化模拟数据...');

  const org1 = profileService.getOrganization('org-001')!;
  const org2 = profileService.getOrganization('org-002')!;
  const org3 = profileService.getOrganization('org-003')!;

  const now = new Date();
  const addDays = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d.toISOString();
  };
  const addHours = (date: string, hours: number) => {
    const d = new Date(date);
    d.setHours(d.getHours() + hours);
    return d.toISOString();
  };

  const tasks = [
    taskService.createTask({
      orgId: org1.id,
      orgName: org1.name,
      title: '社区爱心助老探访活动',
      description: '前往社区养老院，为孤寡老人提供陪伴、聊天、家务帮助等服务。请志愿者们保持耐心和热情，给老人们带去温暖。',
      location: { address: '北京市朝阳区幸福社区养老院', latitude: 39.92, longitude: 116.46 },
      startTime: addDays(1),
      endTime: addHours(addDays(1), 4),
      skillTags: ['陪伴', '沟通', '家务'],
      maxVolunteers: 8,
      estimatedDuration: 240,
      priority: 'normal',
    }),
    taskService.createTask({
      orgId: org1.id,
      orgName: org1.name,
      title: '【紧急】社区疫情防控志愿者招募',
      description: '因社区疫情防控需要，紧急招募志愿者协助核酸检测秩序维护、信息登记等工作。要求身体健康，已接种疫苗。',
      location: { address: '北京市朝阳区阳光社区服务中心', latitude: 39.93, longitude: 116.47 },
      startTime: addDays(0),
      endTime: addHours(addDays(0), 8),
      skillTags: ['防疫', '秩序维护', '信息登记'],
      maxVolunteers: 15,
      estimatedDuration: 480,
      priority: 'urgent',
    }),
    taskService.createTask({
      orgId: org2.id,
      orgName: org2.name,
      title: '城市公园环保清洁行动',
      description: '组织志愿者前往城市公园进行垃圾清理、环保宣传活动。让我们一起守护绿色家园！',
      location: { address: '上海市浦东新区世纪公园', latitude: 31.23, longitude: 121.54 },
      startTime: addDays(3),
      endTime: addHours(addDays(3), 3),
      skillTags: ['环保', '体力劳动'],
      maxVolunteers: 20,
      estimatedDuration: 180,
      priority: 'normal',
    }),
    taskService.createTask({
      orgId: org2.id,
      orgName: org2.name,
      title: '植树造林公益活动',
      description: '春季植树活动，亲手种下希望的树苗，为城市增添一抹绿色。提供树苗和工具。',
      location: { address: '上海市青浦区生态林区', latitude: 31.15, longitude: 121.12 },
      startTime: addDays(7),
      endTime: addHours(addDays(7), 5),
      skillTags: ['环保', '体力劳动'],
      maxVolunteers: 30,
      estimatedDuration: 300,
      priority: 'normal',
    }),
    taskService.createTask({
      orgId: org3.id,
      orgName: org3.name,
      title: '贫困山区儿童助学支教',
      description: '为山区小学的孩子们提供课业辅导、兴趣课程等教育支持。需要有一定的教学经验和耐心。',
      location: { address: '云南省丽江市宁蒗县希望小学', latitude: 27.05, longitude: 100.95 },
      startTime: addDays(14),
      endTime: addHours(addDays(14), 48),
      skillTags: ['教育', '辅导', '支教'],
      maxVolunteers: 5,
      estimatedDuration: 2880,
      priority: 'normal',
      cycle: 'none',
    }),
    taskService.createTask({
      orgId: org1.id,
      orgName: org1.name,
      title: '图书馆志愿服务',
      description: '协助图书馆进行图书整理、读者引导、活动支持等工作。',
      location: { address: '北京市朝阳区图书馆', latitude: 39.91, longitude: 116.45 },
      startTime: addDays(2),
      endTime: addHours(addDays(2), 6),
      skillTags: ['图书管理', '服务'],
      maxVolunteers: 6,
      estimatedDuration: 360,
      priority: 'normal',
    }),
    taskService.createTask({
      orgId: org3.id,
      orgName: org3.name,
      title: '流浪动物救助站志愿服务',
      description: '帮助照顾流浪猫狗，进行喂食、清洁、遛弯等工作。需要有爱心，不怕小动物。',
      location: { address: '广州市番禺区爱心动物救助站', latitude: 22.94, longitude: 113.39 },
      startTime: addDays(5),
      endTime: addHours(addDays(5), 4),
      skillTags: ['动物保护', '爱心'],
      maxVolunteers: 10,
      estimatedDuration: 240,
      priority: 'normal',
    }),
  ];

  const vol1 = 'vol-001';
  const vol1Name = '李明';
  const vol2 = 'vol-002';
  const vol2Name = '王芳';
  const vol3 = 'vol-003';
  const vol3Name = '张伟';

  try {
    dispatchService.applyForTask({
      taskId: tasks[0].id,
      volunteerId: vol1,
      volunteerName: vol1Name,
      applyReason: '希望能为老人们带去快乐',
    });
    dispatchService.applyForTask({
      taskId: tasks[0].id,
      volunteerId: vol2,
      volunteerName: vol2Name,
      applyReason: '退休教师，有丰富的陪伴经验',
    });
    dispatchService.applyForTask({
      taskId: tasks[2].id,
      volunteerId: vol1,
      volunteerName: vol1Name,
      applyReason: '支持环保事业',
    });
    dispatchService.applyForTask({
      taskId: tasks[2].id,
      volunteerId: vol3,
      volunteerName: vol3Name,
      applyReason: '程序员也可以为环保出力',
    });
    dispatchService.applyForTask({
      taskId: tasks[5].id,
      volunteerId: vol2,
      volunteerName: vol2Name,
      applyReason: '喜欢读书，愿意帮助图书馆',
    });
  } catch (e) {
    console.log('部分报名已存在，跳过');
  }

  dispatchService.approveApplication(
    dispatchService.listApplications({ page: 1, pageSize: 10, volunteerId: vol1, taskId: tasks[0].id }).list[0]?.id || '',
    'admin'
  );
  dispatchService.approveApplication(
    dispatchService.listApplications({ page: 1, pageSize: 10, volunteerId: vol2, taskId: tasks[0].id }).list[0]?.id || '',
    'admin'
  );
  dispatchService.approveApplication(
    dispatchService.listApplications({ page: 1, pageSize: 10, volunteerId: vol1, taskId: tasks[2].id }).list[0]?.id || '',
    'admin'
  );
  dispatchService.approveApplication(
    dispatchService.listApplications({ page: 1, pageSize: 10, volunteerId: vol2, taskId: tasks[5].id }).list[0]?.id || '',
    'admin'
  );

  console.log('✅ 模拟数据初始化完成');
  console.log(`   - 任务: ${tasks.length} 个`);
  console.log(`   - 组织: 3 个`);
  console.log(`   - 志愿者: 3 个`);
  console.log('');
}
