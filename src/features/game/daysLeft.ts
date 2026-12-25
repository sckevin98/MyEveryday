import { type DateKey, keyToDate, todayKey } from '../habits/lib';

export function daysLeft(lastDay: DateKey): string {
  const days = Math.round((keyToDate(lastDay).getTime() - keyToDate(todayKey()).getTime()) / 86_400_000);
  return days === 0 ? 'Letzter Tag' : days === 1 ? 'Noch bis morgen' : `Noch ${days} Tage`;
}
