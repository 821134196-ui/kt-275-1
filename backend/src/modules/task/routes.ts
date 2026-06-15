import { Router } from 'express';
import { taskService } from './service';
import { success, error, ErrorCodes } from '../../common/response';
import { asyncHandler, getPaginationParams } from '../../common/middleware';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, pageSize } = getPaginationParams(req);
    const result = taskService.listTasks({
      page,
      pageSize,
      status: req.query.status as any,
      orgId: req.query.orgId as string,
      keyword: req.query.keyword as string,
      skillTag: req.query.skillTag as string,
      priority: req.query.priority as any,
    });
    res.json(success(result));
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const task = taskService.getTask(req.params.id);
    if (!task) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '任务不存在'));
      return;
    }
    res.json(success(task));
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const task = taskService.createTask(req.body);
    res.status(201).json(success(task, '任务创建成功'));
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const task = taskService.updateTask(req.params.id, req.body);
    if (!task) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '任务不存在'));
      return;
    }
    res.json(success(task, '任务更新成功'));
  })
);

router.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const task = taskService.cancelTask(req.params.id);
    if (!task) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '任务不存在'));
      return;
    }
    res.json(success(task, '任务已取消'));
  })
);

router.post(
  '/:id/start',
  asyncHandler(async (req, res) => {
    const task = taskService.startTask(req.params.id);
    if (!task) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '任务不存在'));
      return;
    }
    res.json(success(task, '任务已开始'));
  })
);

router.post(
  '/:id/complete',
  asyncHandler(async (req, res) => {
    const task = taskService.completeTask(req.params.id);
    if (!task) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '任务不存在'));
      return;
    }
    res.json(success(task, '任务已完成'));
  })
);

router.post(
  '/templates',
  asyncHandler(async (req, res) => {
    const template = taskService.createTemplate(req.body);
    res.status(201).json(success(template, '模板创建成功'));
  })
);

router.get(
  '/templates/org/:orgId',
  asyncHandler(async (req, res) => {
    const templates = taskService.listTemplates(req.params.orgId);
    res.json(success(templates));
  })
);

router.get(
  '/templates/:id',
  asyncHandler(async (req, res) => {
    const template = taskService.getTemplate(req.params.id);
    if (!template) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '模板不存在'));
      return;
    }
    res.json(success(template));
  })
);

router.post(
  '/generate-cycle',
  asyncHandler(async (req, res) => {
    const { templateId, startTime, endTime, cycle } = req.body;
    const tasks = taskService.generateCycleTasks(templateId, startTime, endTime, cycle);
    res.json(success(tasks, `成功生成 ${tasks.length} 个周期任务`));
  })
);

export default router;
