import { Router } from 'express';
import { profileService } from './service';
import { success, error, ErrorCodes } from '../../common/response';
import { asyncHandler, getPaginationParams } from '../../common/middleware';

const router = Router();

router.get(
  '/volunteers/:id',
  asyncHandler(async (req, res) => {
    const profile = profileService.getVolunteerProfile(req.params.id);
    if (!profile) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '志愿者不存在'));
      return;
    }
    res.json(success(profile));
  })
);

router.put(
  '/volunteers/:id',
  asyncHandler(async (req, res) => {
    const profile = profileService.updateVolunteerProfile(req.params.id, req.body);
    if (!profile) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '志愿者不存在'));
      return;
    }
    res.json(success(profile, '资料已更新'));
  })
);

router.get(
  '/volunteers',
  asyncHandler(async (req, res) => {
    const { page, pageSize } = getPaginationParams(req);
    const result = profileService.listVolunteers({
      page,
      pageSize,
      keyword: req.query.keyword as string,
      skill: req.query.skill as string,
      serviceArea: req.query.serviceArea as string,
    });
    res.json(success(result));
  })
);

router.post(
  '/volunteers/:id/skills',
  asyncHandler(async (req, res) => {
    const profile = profileService.addSkill(req.params.id, req.body.skill);
    if (!profile) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '志愿者不存在'));
      return;
    }
    res.json(success(profile, '技能已添加'));
  })
);

router.delete(
  '/volunteers/:id/skills/:skill',
  asyncHandler(async (req, res) => {
    const profile = profileService.removeSkill(req.params.id, req.params.skill);
    if (!profile) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '志愿者不存在'));
      return;
    }
    res.json(success(profile, '技能已移除'));
  })
);

router.post(
  '/volunteers/:id/service-areas',
  asyncHandler(async (req, res) => {
    const profile = profileService.addServiceArea(req.params.id, req.body.area);
    if (!profile) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '志愿者不存在'));
      return;
    }
    res.json(success(profile, '服务领域已添加'));
  })
);

router.get(
  '/organizations',
  asyncHandler(async (req, res) => {
    const orgs = profileService.listOrganizations();
    res.json(success(orgs));
  })
);

router.get(
  '/organizations/:id',
  asyncHandler(async (req, res) => {
    const org = profileService.getOrganization(req.params.id);
    if (!org) {
      res.status(404).json(error(ErrorCodes.NOT_FOUND, '组织不存在'));
      return;
    }
    res.json(success(org));
  })
);

router.post(
  '/organizations',
  asyncHandler(async (req, res) => {
    const org = profileService.createOrganization(req.body);
    res.status(201).json(success(org, '组织创建成功'));
  })
);

export default router;
