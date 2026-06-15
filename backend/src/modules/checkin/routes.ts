import { Router } from 'express';
import { checkinService } from './service';
import { success, error, ErrorCodes } from '../../common/response';
import { asyncHandler, getPaginationParams } from '../../common/middleware';

const router = Router();

function handleCheckinError(res: any, e: Error) {
  switch (e.message) {
    case '任务不存在':
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '任务不存在'));
      break;
    case 'INVALID_QR_CODE':
      res.status(400).json(error(ErrorCodes.INVALID_QR_CODE, '无效的签到码'));
      break;
    case 'QR_CODE_EXPIRED':
      res.status(400).json(error(ErrorCodes.QR_CODE_EXPIRED, '签到码已过期'));
      break;
    case 'LOCATION_OUT_OF_RANGE':
      res.status(400).json(error(ErrorCodes.LOCATION_OUT_OF_RANGE, '不在签到范围内'));
      break;
    case 'ALREADY_CHECKED_IN':
      res.status(409).json(error(ErrorCodes.ALREADY_CHECKED_IN, '已签到'));
      break;
    case 'ALREADY_CHECKED_OUT':
      res.status(409).json(error(ErrorCodes.CONFLICT, '已签退'));
      break;
    case 'CHECKIN_TIME_INVALID':
      res.status(400).json(error(ErrorCodes.CHECKIN_TIME_INVALID, '不在签到时间窗口内'));
      break;
    case 'NOT_APPROVED':
      res.status(403).json(error(ErrorCodes.FORBIDDEN, '您未通过该任务审核'));
      break;
    case 'SUSPICIOUS_DEVICE':
      res.status(400).json(error(ErrorCodes.BAD_REQUEST, '设备异常，存在作弊风险'));
      break;
    default:
      throw e;
  }
}

router.post(
  '/qrcode',
  asyncHandler(async (req, res) => {
    try {
      const qrCode = checkinService.generateQRCode(req.body.taskId, req.body.orgId);
      res.json(success(qrCode, '二维码生成成功'));
    } catch (e: any) {
      if (e.message === '任务不存在') {
        res.status(404).json(error(ErrorCodes.NOT_FOUND, '任务不存在'));
        return;
      }
      throw e;
    }
  })
);

router.post(
  '/scan',
  asyncHandler(async (req, res) => {
    try {
      const record = checkinService.scanCheckin(req.body);
      res.json(success(record, '签到成功'));
    } catch (e: any) {
      handleCheckinError(res, e);
    }
  })
);

router.post(
  '/location',
  asyncHandler(async (req, res) => {
    try {
      const record = checkinService.locationCheckin(req.body);
      res.json(success(record, '签到成功'));
    } catch (e: any) {
      handleCheckinError(res, e);
    }
  })
);

router.post(
  '/checkout',
  asyncHandler(async (req, res) => {
    try {
      const record = checkinService.checkout(req.body);
      res.json(success(record, '签退成功'));
    } catch (e: any) {
      if (e.message === 'NOT_CHECKED_IN') {
        res.status(400).json(error(ErrorCodes.NOT_CHECKED_IN, '尚未签到'));
        return;
      }
      if (e.message === 'LOCATION_OUT_OF_RANGE') {
        res.status(400).json(error(ErrorCodes.LOCATION_OUT_OF_RANGE, '不在签到范围内'));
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
    const result = checkinService.listCheckinRecords({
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
    const record = checkinService.getCheckinRecord(req.params.id);
    if (!record) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '签到记录不存在'));
      return;
    }
    res.json(success(record));
  })
);

router.get(
  '/volunteer/:volunteerId/task/:taskId',
  asyncHandler(async (req, res) => {
    const record = checkinService.getVolunteerCheckin(req.params.taskId, req.params.volunteerId);
    res.json(success(record || null));
  })
);

router.post(
  '/makeup',
  asyncHandler(async (req, res) => {
    try {
      const record = checkinService.requestMakeup(req.body);
      res.status(201).json(success(record, '补签申请已提交'));
    } catch (e: any) {
      if (e.message === '任务不存在') {
        res.status(404).json(error(ErrorCodes.NOT_FOUND, '任务不存在'));
        return;
      }
      if (e.message === 'ALREADY_HAS_RECORD') {
        res.status(409).json(error(ErrorCodes.CONFLICT, '已有签到记录'));
        return;
      }
      if (e.message === 'NOT_APPROVED') {
        res.status(403).json(error(ErrorCodes.FORBIDDEN, '您未通过该任务审核'));
        return;
      }
      throw e;
    }
  })
);

router.put(
  '/makeup/:id/approve',
  asyncHandler(async (req, res) => {
    const record = checkinService.approveMakeup(req.params.id, req.body.approvedBy);
    if (!record) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '补签记录不存在'));
      return;
    }
    res.json(success(record, '补签已通过'));
  })
);

router.put(
  '/makeup/:id/reject',
  asyncHandler(async (req, res) => {
    const record = checkinService.rejectMakeup(req.params.id, req.body.rejectReason);
    if (!record) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '补签记录不存在'));
      return;
    }
    res.json(success(record, '补签已拒绝'));
  })
);

router.get(
  '/task/:taskId/stats',
  asyncHandler(async (req, res) => {
    const stats = checkinService.getTaskCheckinStats(req.params.taskId);
    res.json(success(stats));
  })
);

export default router;
