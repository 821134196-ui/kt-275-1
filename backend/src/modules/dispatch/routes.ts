import { Router } from 'express';
import { dispatchService } from './service';
import { success, error, ErrorCodes } from '../../common/response';
import { asyncHandler, getPaginationParams } from '../../common/middleware';

const router = Router();

router.post(
  '/apply',
  asyncHandler(async (req, res) => {
    try {
      const result = dispatchService.applyForTask(req.body);
      res.status(201).json(success(result, result.isWaitlisted ? '已加入候补队列' : '报名成功'));
    } catch (e: any) {
      if (e.message === 'ALREADY_APPLIED') {
        res.status(409).json(error(ErrorCodes.ALREADY_APPLIED, '您已报名该任务'));
        return;
      }
      if (e.message === '任务不存在') {
        res.status(404).json(error(ErrorCodes.NOT_FOUND, '任务不存在'));
        return;
      }
      throw e;
    }
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, pageSize } = getPaginationParams(req);
    const result = dispatchService.listApplications({
      page,
      pageSize,
      taskId: req.query.taskId as string,
      volunteerId: req.query.volunteerId as string,
      status: req.query.status as any,
      orgId: req.query.orgId as string,
    });
    res.json(success(result));
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const app = dispatchService.getApplication(req.params.id);
    if (!app) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '报名不存在'));
      return;
    }
    res.json(success(app));
  })
);

router.put(
  '/:id/approve',
  asyncHandler(async (req, res) => {
    try {
      const app = dispatchService.approveApplication(req.params.id, req.body.reviewedBy);
      if (!app) {
        res.status(404).json(error(ErrorCodes.NOT_FOUND, '报名不存在'));
        return;
      }
      res.json(success(app, '审核通过'));
    } catch (e: any) {
      if (e.message === 'TASK_FULL') {
        res.status(409).json(error(ErrorCodes.TASK_FULL, '任务名额已满'));
        return;
      }
      throw e;
    }
  })
);

router.put(
  '/:id/reject',
  asyncHandler(async (req, res) => {
    const app = dispatchService.rejectApplication(
      req.params.id,
      req.body.reviewedBy,
      req.body.rejectReason
    );
    if (!app) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '报名不存在'));
      return;
    }
    res.json(success(app, '已拒绝'));
  })
);

router.put(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const app = dispatchService.cancelApplication(req.params.id);
    if (!app) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '报名不存在'));
      return;
    }
    res.json(success(app, '已取消报名'));
  })
);

router.post(
  '/assign',
  asyncHandler(async (req, res) => {
    try {
      const app = dispatchService.assignVolunteer(req.body);
      res.status(201).json(success(app, '派单成功'));
    } catch (e: any) {
      if (e.message === 'TASK_FULL') {
        res.status(409).json(error(ErrorCodes.TASK_FULL, '任务名额已满'));
        return;
      }
      if (e.message === '任务不存在') {
        res.status(404).json(error(ErrorCodes.NOT_FOUND, '任务不存在'));
        return;
      }
      throw e;
    }
  })
);

router.post(
  '/reassign',
  asyncHandler(async (req, res) => {
    try {
      const result = dispatchService.reassignVolunteer(req.body);
      if (!result) {
        res.status(404).json(error(ErrorCodes.NOT_FOUND, '原报名不存在'));
        return;
      }
      res.json(success(result, '改派成功'));
    } catch (e: any) {
      if (e.message === 'TASK_FULL') {
        res.status(409).json(error(ErrorCodes.TASK_FULL, '任务名额已满'));
        return;
      }
      throw e;
    }
  })
);

router.get(
  '/task/:taskId/waitlist',
  asyncHandler(async (req, res) => {
    const waitlist = dispatchService.getWaitlist(req.params.taskId);
    res.json(success(waitlist));
  })
);

router.get(
  '/task/:taskId/approved',
  asyncHandler(async (req, res) => {
    const volunteers = dispatchService.getApprovedVolunteers(req.params.taskId);
    res.json(success(volunteers));
  })
);

export default router;
