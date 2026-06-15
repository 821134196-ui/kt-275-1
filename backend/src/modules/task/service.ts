import { Task, TaskTemplate, TaskStatus, TaskPriority, TaskCycle, PaginationResult } from '../../types';
import { InMemoryStore } from '../../common/store';
import { generateId, now } from '../../common/id';

class TaskService {
  private taskStore = new InMemoryStore<Task>();
  private templateStore = new InMemoryStore<TaskTemplate>();

  createTask(params: {
    orgId: string;
    orgName: string;
    title: string;
    description: string;
    location: { address: string; latitude: number; longitude: number };
    startTime: string;
    endTime: string;
    skillTags: string[];
    maxVolunteers: number;
    estimatedDuration: number;
    priority?: TaskPriority;
    cycle?: TaskCycle;
    templateId?: string;
  }): Task {
    const task: Task = {
      id: generateId(),
      orgId: params.orgId,
      orgName: params.orgName,
      title: params.title,
      description: params.description,
      location: params.location,
      startTime: params.startTime,
      endTime: params.endTime,
      skillTags: params.skillTags,
      maxVolunteers: params.maxVolunteers,
      currentVolunteers: 0,
      estimatedDuration: params.estimatedDuration,
      status: 'published',
      priority: params.priority || 'normal',
      cycle: params.cycle || 'none',
      templateId: params.templateId,
      createdAt: now(),
      updatedAt: now(),
    };
    return this.taskStore.create(task);
  }

  getTask(id: string): Task | undefined {
    return this.taskStore.findById(id);
  }

  listTasks(params: {
    page: number;
    pageSize: number;
    status?: TaskStatus;
    orgId?: string;
    keyword?: string;
    skillTag?: string;
    priority?: TaskPriority;
  }): PaginationResult<Task> {
    const { page, pageSize, status, orgId, keyword, skillTag, priority } = params;
    return this.taskStore.paginate(
      page,
      pageSize,
      (task) => {
        if (status && task.status !== status) return false;
        if (orgId && task.orgId !== orgId) return false;
        if (priority && task.priority !== priority) return false;
        if (keyword && !task.title.includes(keyword) && !task.description.includes(keyword)) return false;
        if (skillTag && !task.skillTags.includes(skillTag)) return false;
        return true;
      },
      (a, b) => {
        if (a.priority === 'urgent' && b.priority !== 'urgent') return -1;
        if (b.priority === 'urgent' && a.priority !== 'urgent') return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    );
  }

  updateTask(id: string, updates: Partial<Task>): Task | undefined {
    return this.taskStore.update(id, { ...updates, updatedAt: now() });
  }

  updateVolunteerCount(taskId: string, delta: number): Task | undefined {
    const task = this.taskStore.findById(taskId);
    if (!task) return undefined;
    const newCount = Math.max(0, task.currentVolunteers + delta);
    return this.taskStore.update(taskId, {
      currentVolunteers: newCount,
      updatedAt: now(),
    });
  }

  cancelTask(id: string): Task | undefined {
    return this.taskStore.update(id, { status: 'cancelled', updatedAt: now() });
  }

  startTask(id: string): Task | undefined {
    return this.taskStore.update(id, { status: 'in_progress', updatedAt: now() });
  }

  completeTask(id: string): Task | undefined {
    return this.taskStore.update(id, { status: 'completed', updatedAt: now() });
  }

  createTemplate(params: {
    orgId: string;
    name: string;
    title: string;
    description: string;
    location: { address: string; latitude: number; longitude: number };
    skillTags: string[];
    estimatedDuration: number;
  }): TaskTemplate {
    const template: TaskTemplate = {
      id: generateId(),
      orgId: params.orgId,
      name: params.name,
      title: params.title,
      description: params.description,
      location: params.location,
      skillTags: params.skillTags,
      estimatedDuration: params.estimatedDuration,
      createdAt: now(),
    };
    return this.templateStore.create(template);
  }

  listTemplates(orgId: string): TaskTemplate[] {
    return this.templateStore.findMany((t) => t.orgId === orgId);
  }

  getTemplate(id: string): TaskTemplate | undefined {
    return this.templateStore.findById(id);
  }

  generateCycleTasks(templateId: string, startTime: string, endTime: string, cycle: TaskCycle): Task[] {
    const template = this.templateStore.findById(templateId);
    if (!template) return [];
    const tasks: Task[] = [];
    const start = new Date(startTime);
    const end = new Date(endTime);
    const durationMs = template.estimatedDuration * 60 * 1000;
    let current = new Date(start);
    while (current <= end) {
      const taskStart = new Date(current);
      const taskEnd = new Date(current.getTime() + durationMs);
      tasks.push(
        this.createTask({
          orgId: template.orgId,
          orgName: '系统生成',
          title: template.title,
          description: template.description,
          location: template.location,
          startTime: taskStart.toISOString(),
          endTime: taskEnd.toISOString(),
          skillTags: template.skillTags,
          maxVolunteers: 10,
          estimatedDuration: template.estimatedDuration,
          cycle,
          templateId,
        })
      );
      if (cycle === 'daily') current.setDate(current.getDate() + 1);
      else if (cycle === 'weekly') current.setDate(current.getDate() + 7);
      else if (cycle === 'monthly') current.setMonth(current.getMonth() + 1);
      else break;
    }
    return tasks;
  }
}

export const taskService = new TaskService();
