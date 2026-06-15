import { TaskLocation } from '../types';

export function calculateDistance(
  loc1: TaskLocation,
  loc2: TaskLocation
): number {
  const R = 6371000;
  const dLat = ((loc2.latitude - loc1.latitude) * Math.PI) / 180;
  const dLon = ((loc2.longitude - loc1.longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((loc1.latitude * Math.PI) / 180) *
      Math.cos((loc2.latitude * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function isWithinRange(
  loc1: TaskLocation,
  loc2: TaskLocation,
  maxDistanceMeters: number
): boolean {
  return calculateDistance(loc1, loc2) <= maxDistanceMeters;
}

export const CHECKIN_MAX_DISTANCE = 500;
