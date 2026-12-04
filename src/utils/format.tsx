// 时间与文案格式化
import { HOUR, MIN } from '@/domain/engine';
import type { EscalationLevel, FilingStatus, NoticeChannel } from '@/domain/types';

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function fmtHM(ts: number): string {
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fmtMDHM(ts: number): string {
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fmtFull(ts: number): string {
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 相对时间："3分钟后"/"12分钟前" */
export function relTime(target: number, now: number): string {
  const diffMin = Math.round((target - now) / MIN);
  if (diffMin === 0) return '现在';
  const abs = Math.abs(diffMin);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const span = h > 0 ? `${h}小时${m > 0 ? `${m}分` : ''}` : `${m}分钟`;
  return diffMin > 0 ? `${span}后` : `${span}前`;
}

export function durationLabel(ms: number): string {
  const min = Math.max(0, Math.round(ms / MIN));
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}分钟`;
  return m === 0 ? `${h}小时` : `${h}小时${m}分`;
}

export const ESCALATION_TEXT: Record<EscalationLevel, string> = {
  normal: '正常',
  overdue_remind: '超时·提醒船上',
  family_station: '超时·通知家属值班',
  sar_standby: '搜救待命',
};

export const STATUS_TEXT: Record<FilingStatus, string> = {
  at_sea: '在海',
  returned: '已回港',
  search_rescue: '搜救中',
};

export const CHANNEL_TEXT: Record<NoticeChannel, string> = {
  app: 'App',
  sms: '短信',
  call: '电话',
};

export function etaCountdown(f: { etaAt: number; status: FilingStatus }, now: number): string {
  if (f.status !== 'at_sea') return '—';
  const diff = f.etaAt - now;
  if (diff > 0) return `距预计回港 ${durationLabel(diff)}`;
  return `已超预计回港 ${durationLabel(-diff)}`;
}

export { HOUR, MIN };
