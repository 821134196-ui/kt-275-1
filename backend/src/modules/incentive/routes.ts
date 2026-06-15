import { Router } from 'express';
import { incentiveService } from './service';
import { success, error, ErrorCodes } from '../../common/response';
import { asyncHandler, getPaginationParams } from '../../common/middleware';

const router = Router();

router.get(
  '/badges',
  asyncHandler(async (req, res) => {
    const badges = incentiveService.listBadges();
    res.json(success(badges));
  })
);

router.get(
  '/badges/:id',
  asyncHandler(async (req, res) => {
    const badge = incentiveService.getBadge(req.params.id);
    if (!badge) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '勋章不存在'));
      return;
    }
    res.json(success(badge));
  })
);

router.get(
  '/volunteer/:id/badges',
  asyncHandler(async (req, res) => {
    const badges = incentiveService.getVolunteerBadges(req.params.id);
    res.json(success(badges));
  })
);

router.post(
  '/points/add',
  asyncHandler(async (req, res) => {
    const record = incentiveService.addPoints(req.body);
    res.json(success(record, '积分已添加'));
  })
);

router.post(
  '/points/spend',
  asyncHandler(async (req, res) => {
    try {
      const record = incentiveService.spendPoints(req.body);
      res.json(success(record, '积分已扣除'));
    } catch (e: any) {
      if (e.message === 'INSUFFICIENT_POINTS') {
        res.status(400).json(error(ErrorCodes.INSUFFICIENT_POINTS, '积分不足'));
        return;
      }
      throw e;
    }
  })
);

router.get(
  '/points/:volunteerId/summary',
  asyncHandler(async (req, res) => {
    const summary = incentiveService.getPointSummary(req.params.volunteerId);
    res.json(success(summary));
  })
);

router.get(
  '/points/:volunteerId/records',
  asyncHandler(async (req, res) => {
    const { page, pageSize } = getPaginationParams(req);
    const result = incentiveService.listPointRecords({
      page,
      pageSize,
      volunteerId: req.params.volunteerId,
      type: req.query.type as any,
    });
    res.json(success(result));
  })
);

router.get(
  '/ranking',
  asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit as string) || 20;
    const ranking = incentiveService.getRanking(limit);
    res.json(success(ranking));
  })
);

router.post(
  '/exchange',
  asyncHandler(async (req, res) => {
    const result = incentiveService.exchangeReward(req.body);
    if (result.success) {
      res.json(success(result, result.message));
    } else {
      res.status(400).json(error(ErrorCodes.BAD_REQUEST, result.message));
    }
  })
);

export default router;
