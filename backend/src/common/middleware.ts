import { Request, Response, NextFunction } from 'express';
import { error, ErrorCodes } from './response';

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch((err) => {
      console.error('API Error:', err);
      res.status(500).json(error(ErrorCodes.INTERNAL_ERROR, err.message || 'Internal Server Error'));
    });
  };
}

export function getPaginationParams(req: Request): { page: number; pageSize: number } {
  const page = parseInt(req.query.page as string) || 1;
  const pageSize = parseInt(req.query.pageSize as string) || 10;
  return { page, pageSize: Math.min(pageSize, 100) };
}
