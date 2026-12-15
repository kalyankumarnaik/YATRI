import { YATRI_BRAND } from '@yatri/config';

export function isWithinNightGuardWindow(
  date: Date,
  timezoneOffsetMinutes = 330, // IST (+05:30) default
): boolean {
  const localMs = date.getTime() + timezoneOffsetMinutes * 60_000;
  const localHour = new Date(localMs).getUTCHours();
  const { startHourLocal, endHourLocal } = YATRI_BRAND.nightGuardWindowHours;
  if (startHourLocal > endHourLocal) {
    return localHour >= startHourLocal || localHour < endHourLocal;
  }
  return localHour >= startHourLocal && localHour < endHourLocal;
}

export function addSecondsIso(baseDate: Date, ttlSeconds: number): string {
  return new Date(baseDate.getTime() + ttlSeconds * 1000).toISOString();
}

export function isIsoExpired(expiresAtIso: string, now: Date = new Date()): boolean {
  const expiresMs = Date.parse(expiresAtIso);
  if (Number.isNaN(expiresMs)) {
    return true;
  }
  return now.getTime() > expiresMs;
}
