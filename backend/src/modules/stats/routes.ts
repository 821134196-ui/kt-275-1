import { Router } from 'express';
import { statsService } from './service';
import { success } from '../../common/response';
import { asyncHandler } from '../../common/middleware';

const router = Router();

router.get(
  '/organization/:orgId',
  asyncHandler(async (req, res) => {
    const stats = statsService.getOrgStats(req.params.orgId);
    res.json(success(stats));
  })
);

router.get(
  '/task/:taskId',
  asyncHandler(async (req, res) => {
    const stats = statsService.getTaskStats(req.params.taskId);
    res.json(success(stats));
  })
);

router.get(
  '/volunteer/:volunteerId/trend',
  asyncHandler(async (req, res) => {
    const trend = statsService.getVolunteerActivityTrend(req.params.volunteerId);
    res.json(success(trend));
  })
);

export default router;
