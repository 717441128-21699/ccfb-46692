// 渔政安全报备系统 —— 领域类型定义（纯类型，不依赖 RN，可直接在 Node 下单测）

/** 作业海区 */
export interface SeaZone {
  id: string;
  name: string;
  /** 示意图上的圆心（百分比坐标，0-100） */
  x: number;
  y: number;
  /** 示意半径（百分比） */
  r: number;
  /** 休渔期内是否为禁捕海区 */
  bannedInMoratorium: boolean;
  /** 海区大致中心经纬度（模拟定位用） */
  lat: number;
  lng: number;
}

/** 渔船档案 */
export interface Vessel {
  id: string;
  name: string;
  owner: string;
  /** 常用船长姓名 */
  captain: string;
  /** 家属联系电话（模拟） */
  familyPhone: string;
  homePort: string;
}

/** 报备状态 */
export type FilingStatus =
  | 'at_sea' // 在海（含报平安升级中）
  | 'returned' // 已回港核销
  | 'search_rescue'; // 搜救待命/搜救中

/** 报平安升级级别 */
export type EscalationLevel =
  | 'normal' // 正常
  | 'overdue_remind' // 超时：先提醒船上
  | 'family_station' // 再超时：通知家属+值班
  | 'sar_standby'; // 再超时：搜救待命

/** 一次报平安记录 */
export interface CheckIn {
  id: string;
  filingId: string;
  at: number; // 模拟时间戳
  lat: number;
  lng: number;
  note?: string;
}

/** 出海报备单 */
export interface Filing {
  id: string;
  vesselId: string;
  vesselName: string;
  captain: string;
  crewCount: number; // 出海人数
  zoneId: string;
  zoneName: string;
  departAt: number; // 出港时间
  etaAt: number; // 预计回港时间
  nextCheckInAt: number; // 下次应报平安时间
  checkInIntervalMin: number; // 本次报备的报平安间隔
  status: FilingStatus;
  escalation: EscalationLevel;
  checkInIds: string[];
  returnedAt?: number; // 实际回港时间
  returnedCrewCount?: number; // 回港核销人数
  closeReason?: 'normal' | 'crew_mismatch';
  etaNoticeSent?: boolean; // 预计回港超时通知是否已发（去重）
  createdAt: number;
}

/** 通知渠道 */
export type NoticeChannel = 'app' | 'sms' | 'call';

export type NoticeKind =
  | 'filing_created'
  | 'check_in_ok'
  | 'check_in_overdue_remind'
  | 'check_in_family_station'
  | 'check_in_sar_standby'
  | 'eta_overdue'
  | 'filing_closed'
  | 'sar_activated'
  | 'typhoon';

export interface Notice {
  id: string;
  kind: NoticeKind;
  title: string;
  body: string;
  channels: NoticeChannel[];
  at: number;
  filingId?: string;
  vesselName?: string;
  read: boolean;
}

export interface TyphoonWarning {
  active: boolean;
  title: string;
  publishedAt?: number;
}

/** 模拟时钟 */
export interface ClockState {
  /** 模拟时间起点（真实时间戳）与模拟时间起点的差：simNow = Date.now() + offsetMs */
  offsetMs: number;
  /** 流速倍率（演示用，持久化仅存倍率配置；tick 仍按真实秒*倍率推进） */
  speed: number;
}

/** 系统配置（模拟站务下发） */
export interface StationConfig {
  moratoriumActive: boolean; // 是否处于休渔期
  checkInIntervalMin: number; // 默认报平安间隔（分钟）
  /** 升级阈值（相对应报时间的超时分钟数） */
  remindAfterMin: number;
  familyAfterMin: number;
  sarAfterMin: number;
  typhoon: TyphoonWarning;
}

/** 根持久化状态 */
export interface RootState {
  version: number;
  vessels: Vessel[];
  zones: SeaZone[];
  filings: Filing[];
  checkIns: CheckIn[];
  notices: Notice[];
  config: StationConfig;
  clock: ClockState;
  currentVesselId: string; // 船老大端当前身份
  seededAt: number;
}
