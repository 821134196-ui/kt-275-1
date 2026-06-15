import { ApiResponse } from '../types';

export function success<T>(data?: T, message = 'success'): ApiResponse<T> {
  return { code: 0, message, data };
}

export function error(code: number, message: string): ApiResponse {
  return { code, message };
}

export const ErrorCodes = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_ERROR: 500,
  TASK_FULL: 1001,
  ALREADY_APPLIED: 1002,
  INVALID_QR_CODE: 2001,
  QR_CODE_EXPIRED: 2002,
  LOCATION_OUT_OF_RANGE: 2003,
  ALREADY_CHECKED_IN: 2004,
  NOT_CHECKED_IN: 2005,
  CHECKIN_TIME_INVALID: 2006,
  DURATION_ALREADY_CREDITED: 3001,
  IDEMPOTENT_CONFLICT: 3002,
  INSUFFICIENT_POINTS: 4001,
};
