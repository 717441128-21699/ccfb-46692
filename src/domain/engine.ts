// 领域引擎：纯函数规则，不依赖 React Native，可在 Node 下直接单测
import type {
  CheckIn,
  EscalationLevel,
  Filing,
  Notice,
  NoticeChannel,
  NoticeKind,
  SeaZone,
  StationConfig,
} from './types';

export const MIN = 60 * 1000;
export const HOUR = 60 * MIN;

let seq = 0;
/** 可播种的自增 id（种子数据与运行期共用，避免 id 冲突由调用方保证前缀） */
export function genId(prefix: string): string {
  seq += 1;
  return `${prefix}_${seq.toString(36)}_${(Date.now() % 1_000_000).toString(36)}`;
}

export function resetIdSeq(n: number): void {
  seq = n;
}

export interface NoticeDraft {
  kind: NoticeKind;
  title: string;
  body: string;
  channels: NoticeChannel[];
  filingId?: string;
  vesselName?: string;
}

function draft(
  kind: NoticeKind,
  title: string,
  body: string,
  channels: NoticeChannel[],
  f?: Filing,
): NoticeDraft {
  return { kind, title, body, channels, filingId: f?.id, vesselName: f?.vesselName };
}

/** 根据当前时间与应报时间计算升级级别 */
export function levelFor(f: Filing, now: number, cfg: StationConfig): EscalationLevel {
  if (f.status !== 'at_sea') return f.escalation;
  const overdueMin = (now - f.nextCheckInAt) / MIN;
  if (overdueMin >= cfg.sarAfterMin) return 'sar_standby';
  if (overdueMin >= cfg.familyAfterMin) return 'family_station';
  if (overdueMin >= cfg.remindAfterMin) return 'overdue_remind';
  return 'normal';
}

const LEVEL_ORDER: EscalationLevel[] = ['normal', 'overdue_remind', 'family_station', 'sar_standby'];

export interface TickResult {
  filings: Filing[];
  drafts: NoticeDraft[];
}

/**
 * 每秒驱动一次：
 * 1) 在海船按超时阈值推进报平安升级，跨级时产生对应通知；
 * 2) 超过预计回港时间仍未核销，产生一次 ETA 超时通知（值班页排序由 selector 处理）。
 */
export function tick(filings: Filing[], now: number, cfg: StationConfig): TickResult {
  const drafts: NoticeDraft[] = [];
  const next = filings.map((f) => {
    if (f.status !== 'at_sea') return f;
    const newLevel = levelFor(f, now, cfg);
    let updated = f;

    if (newLevel !== f.escalation && LEVEL_ORDER.indexOf(newLevel) > LEVEL_ORDER.indexOf(f.escalation)) {
      updated = { ...f, escalation: newLevel };
      if (newLevel === 'overdue_remind') {
        drafts.push(
          draft(
            'check_in_overdue_remind',
            `报平安超时提醒：${f.vesselName}`,
            `该船已超过应报时间 ${cfg.remindAfterMin} 分钟未报平安，先向船上人员发送 App 提醒。`,
            ['app'],
            f,
          ),
        );
      } else if (newLevel === 'family_station') {
        drafts.push(
          draft(
            'check_in_family_station',
            `升级通知家属与值班员：${f.vesselName}`,
            `超时 ${cfg.familyAfterMin} 分钟仍未报平安，已短信通知家属（${f.captain}）并电话提醒站里值班人员。`,
            ['sms', 'call'],
            f,
          ),
        );
      } else if (newLevel === 'sar_standby') {
        drafts.push(
          draft(
            'check_in_sar_standby',
            `搜救待命：${f.vesselName}`,
            `超时 ${cfg.sarAfterMin} 分钟无法联系，建议立即启动搜救待命，通知应急值班领导。`,
            ['sms', 'call'],
            f,
          ),
        );
      }
    }

    if (!f.etaNoticeSent && now > f.etaAt) {
      updated = { ...updated, etaNoticeSent: true };
      drafts.push(
        draft(
          'eta_overdue',
          `预计回港时间已过：${f.vesselName}`,
          `该船预计 ${fmtTime(f.etaAt)} 回港，目前仍未核销，请值班员主动联系。`,
          ['app', 'sms'],
          updated,
        ),
      );
    }
    return updated;
  });
  return { filings: next, drafts };
}

export interface FileFilingInput {
  vesselId: string;
  vesselName: string;
  captain: string;
  crewCount: number;
  zoneId: string;
  etaAt: number;
  departAt: number;
  intervalMin: number;
}

export type FileFilingError =
  | { code: 'banned_zone'; message: string }
  | { code: 'duplicate_active'; message: string }
  | { code: 'bad_eta'; message: string }
  | { code: 'bad_crew'; message: string };

/** 出海报备校验（休渔禁捕、重复在海、时间与人数合法性） */
export function validateFiling(
  input: FileFilingInput,
  zones: SeaZone[],
  existing: Filing[],
  cfg: StationConfig,
  now: number,
): FileFilingError | null {
  if (!Number.isFinite(input.crewCount) || input.crewCount < 1) {
    return { code: 'bad_crew', message: '出海人数至少为 1 人' };
  }
  if (input.etaAt <= now) {
    return { code: 'bad_eta', message: '预计回港时间必须晚于当前时间' };
  }
  const zone = zones.find((z) => z.id === input.zoneId);
  if (cfg.moratoriumActive && zone?.bannedInMoratorium) {
    return { code: 'banned_zone', message: `当前处于休渔期，${zone.name}为禁捕海区，不能报备` };
  }
  const dup = existing.some(
    (f) => f.vesselId === input.vesselId && (f.status === 'at_sea' || f.status === 'search_rescue'),
  );
  if (dup) {
    return { code: 'duplicate_active', message: '该船已有一份未核销的报备，不能重复出海报备' };
  }
  return null;
}

export function createFiling(input: FileFilingInput, zoneName: string, now: number): Filing {
  return {
    id: genId('F'),
    vesselId: input.vesselId,
    vesselName: input.vesselName,
    captain: input.captain,
    crewCount: input.crewCount,
    zoneId: input.zoneId,
    zoneName,
    departAt: input.departAt,
    etaAt: input.etaAt,
    nextCheckInAt: now + input.intervalMin * MIN,
    checkInIntervalMin: input.intervalMin,
    status: 'at_sea',
    escalation: 'normal',
    checkInIds: [],
    createdAt: now,
  };
}

/** 一键报平安：写入定位并把升级级别复位为 normal，滚动下一次应报时间 */
export function checkIn(
  f: Filing,
  now: number,
  lat: number,
  lng: number,
  note?: string,
): { filing: Filing; checkIn: CheckIn; notice: NoticeDraft } {
  const checkInRec: CheckIn = { id: genId('C'), filingId: f.id, at: now, lat, lng, note };
  const filing: Filing = {
    ...f,
    escalation: 'normal',
    checkInIds: [...f.checkInIds, checkInRec.id],
    nextCheckInAt: now + f.checkInIntervalMin * MIN,
  };
  const notice = draft(
    'check_in_ok',
    `报平安成功：${f.vesselName}`,
    `已于 ${fmtTime(now)} 上报位置（${lat.toFixed(3)}, ${lng.toFixed(3)}），下次报平安 ${fmtTime(filing.nextCheckInAt)}。`,
    ['app'],
    f,
  );
  return { filing, checkIn: checkInRec, notice };
}

export interface CloseResult {
  filing: Filing;
  notice: NoticeDraft;
}

/**
 * 回港核销：
 * - 人数一致 -> 正常核销；
 * - 人数对不上 -> 直接升级搜救（search_rescue），不允许正常核销。
 */
export function closeFiling(f: Filing, returnedCrewCount: number, now: number): CloseResult {
  if (returnedCrewCount !== f.crewCount) {
    const filing: Filing = {
      ...f,
      status: 'search_rescue',
      escalation: 'sar_standby',
      returnedAt: now,
      returnedCrewCount,
      closeReason: 'crew_mismatch',
    };
    return {
      filing,
      notice: draft(
        'sar_activated',
        `人数不符，启动搜救：${f.vesselName}`,
        `报备 ${f.crewCount} 人，回港仅 ${returnedCrewCount} 人，少 ${f.crewCount - returnedCrewCount} 人，已升级搜救待命并通知值班领导与海警。`,
        ['sms', 'call'],
        filing,
      ),
    };
  }
  const filing: Filing = {
    ...f,
    status: 'returned',
    escalation: 'normal',
    returnedAt: now,
    returnedCrewCount,
    closeReason: 'normal',
  };
  return {
    filing,
    notice: draft(
      'filing_closed',
      `回港核销完成：${f.vesselName}`,
      `全员 ${returnedCrewCount} 人安全回港，报备单已核销。`,
      ['app'],
      filing,
    ),
  };
}

/** 值班页排序：搜救 > 红色台风在海 > 超预计回港（按超时时长）> 升级级别 > 应报时间临近 */
export function sortDutyFilings(filings: Filing[], now: number, typhoonActive: boolean): Filing[] {
  const rank: Record<EscalationLevel, number> = {
    sar_standby: 3,
    family_station: 2,
    overdue_remind: 1,
    normal: 0,
  };
  return [...filings].sort((a, b) => {
    const aSAR = a.status === 'search_rescue' ? 1 : 0;
    const bSAR = b.status === 'search_rescue' ? 1 : 0;
    if (aSAR !== bSAR) return bSAR - aSAR;

    const aActive = a.status === 'at_sea' ? 1 : 0;
    const bActive = b.status === 'at_sea' ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive; // 在海的排在已核销前面

    const aTyphoon = typhoonActive && a.status === 'at_sea' ? 1 : 0;
    const bTyphoon = typhoonActive && b.status === 'at_sea' ? 1 : 0;
    if (aTyphoon !== bTyphoon) return bTyphoon - aTyphoon;

    const aEtaOver = Math.max(0, now - a.etaAt);
    const bEtaOver = Math.max(0, now - b.etaAt);
    if (aEtaOver !== bEtaOver) return bEtaOver - aEtaOver; // 超时越久越靠前

    if (rank[a.escalation] !== rank[b.escalation]) return rank[b.escalation] - rank[a.escalation];
    return a.nextCheckInAt - b.nextCheckInAt;
  });
}

export interface DutyStats {
  total: number;
  atSea: number;
  etaOverdue: number;
  checkInOverdue: number;
  sar: number;
  typhoonAtSea: number;
}

export function dutyStats(filings: Filing[], now: number, typhoonActive: boolean): DutyStats {
  const active = filings.filter((f) => f.status === 'at_sea');
  return {
    total: filings.length,
    atSea: active.length,
    etaOverdue: active.filter((f) => now > f.etaAt).length,
    checkInOverdue: active.filter((f) => f.escalation !== 'normal').length,
    sar: filings.filter((f) => f.status === 'search_rescue').length,
    typhoonAtSea: typhoonActive ? active.length : 0,
  };
}

export function activeFilingFor(vesselId: string, filings: Filing[]): Filing | undefined {
  return filings.find(
    (f) => f.vesselId === vesselId && (f.status === 'at_sea' || f.status === 'search_rescue'),
  );
}

/** 模拟定位：以海区中心为基准叠加确定性漂移（不用 Math.random，保证可复现） */
export function mockPosition(zone: SeaZone, salt: number): { lat: number; lng: number } {
  const dLat = ((salt % 7) - 3) * 0.012;
  const dLng = (((salt * 3) % 9) - 4) * 0.015;
  return { lat: round4(zone.lat + dLat), lng: round4(zone.lng + dLng) };
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

// ---------- 时间格式化（引擎内自用，UI 另有 utils/format） ----------
function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}
export function fmtTime(ts: number): string {
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function fmtDateTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function noticeFromDraft(d: NoticeDraft, now: number): Notice {
  return { id: genId('N'), at: now, read: false, ...d };
}
