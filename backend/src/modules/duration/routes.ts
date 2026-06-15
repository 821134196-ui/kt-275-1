import { Router } from 'express';
import { durationService } from './service';
import { success, error, ErrorCodes } from '../../common/response';
import { asyncHandler, getPaginationParams } from '../../common/middleware';

const router = Router();

router.post(
  '/credit',
  asyncHandler(async (req, res) => {
    try {
      const result = durationService.safeCreditDuration(req.body);
      res.json(success(result, result.isNew ? '时长已计入' : '时长已存在（幂等）'));
    } catch (e: any) {
      if (e.message === 'TASK_NOT_FOUND') {
        res.status(404).json(error(ErrorCodes.NOT_FOUND, '任务不存在'));
        return;
      }
      throw e;
    }
  })
);

router.post(
  '/credit-from-checkin/:checkinId',
  asyncHandler(async (req, res) => {
    try {
      const record = durationService.creditDurationFromCheckin(req.params.checkinId);
      res.json(success(record, '时长已计入'));
    } catch (e: any) {
      if (e.message === 'CHECKIN_NOT_FOUND') {
        res.status(404).json(error(ErrorCodes.NOT_FOUND, '签到记录不存在'));
        return;
      }
      if (e.message === 'NOT_CHECKED_OUT') {
        res.status(400).json(error(ErrorCodes.BAD_REQUEST, '尚未签退'));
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
    const result = durationService.listDurationRecords({
      page,
      pageSize,
      volunteerId: req.query.volunteerId as string,
      orgId: req.query.orgId as string,
      taskId: req.query.taskId as string,
      status: req.query.status as any,
    });
    res.json(success(result));
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const record = durationService.getDurationRecord(req.params.id);
    if (!record) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '时长记录不存在'));
      return;
    }
    res.json(success(record));
  })
);

router.put(
  '/:id/confirm',
  asyncHandler(async (req, res) => {
    const record = durationService.confirmDuration(req.params.id, req.body.confirmedBy);
    if (!record) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '时长记录不存在'));
      return;
    }
    res.json(success(record, '时长已确认'));
  })
);

router.put(
  '/:id/confirm-optimistic',
  asyncHandler(async (req, res) => {
    try {
      const record = durationService.confirmDurationWithVersion(
        req.params.id,
        req.body.version,
        req.body.confirmedBy
      );
      if (!record) {
        res.status(404).json(error(ErrorCodes.NOT_FOUND, '时长记录不存在'));
        return;
      }
      res.json(success(record, '时长已确认'));
    } catch (e: any) {
      if (e.message === 'VERSION_CONFLICT') {
        res.status(409).json(error(ErrorCodes.IDEMPOTENT_CONFLICT, '版本冲突，请刷新后重试'));
        return;
      }
      throw e;
    }
  })
);

router.post(
  '/batch-confirm',
  asyncHandler(async (req, res) => {
    const result = durationService.batchConfirm(req.body.ids, req.body.confirmedBy);
    res.json(success(result, `已确认 ${result.confirmed} 条，跳过 ${result.skipped} 条`));
  })
);

router.post(
  '/:id/dispute',
  asyncHandler(async (req, res) => {
    const record = durationService.raiseDispute(req.params.id, req.body.disputeReason);
    if (!record) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '时长记录不存在'));
      return;
    }
    res.json(success(record, '争议已提交'));
  })
);

router.post(
  '/:id/resolve-dispute',
  asyncHandler(async (req, res) => {
    const record = durationService.resolveDispute(
      req.params.id,
      req.body.resolution,
      req.body.resolutionNote,
      req.body.adjustedDuration
    );
    if (!record) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '时长记录不存在或非争议状态'));
      return;
    }
    res.json(success(record, '争议已处理'));
  })
);

router.get(
  '/volunteer/:id/summary',
  asyncHandler(async (req, res) => {
    const summary = durationService.getVolunteerSummary(req.params.id);
    res.json(success(summary));
  })
);

router.get(
  '/volunteer/:id/monthly',
  asyncHandler(async (req, res) => {
    const stats = durationService.getVolunteerMonthlyStats(req.params.id);
    res.json(success(stats));
  })
);

router.get(
  '/certificate/:volunteerId',
  asyncHandler(async (req, res) => {
    const cert = durationService.generateCertificate(
      req.params.volunteerId,
      req.query.name as string || '志愿者'
    );
    res.json(success(cert));
  })
);

export default router;
