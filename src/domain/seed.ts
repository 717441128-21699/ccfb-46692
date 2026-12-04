// 种子数据：确定性生成"一天几十条进出港 + 报平安"的演示数据
import { HOUR, MIN, resetIdSeq } from './engine';
import { VESSELS, ZONES } from './static-data';
import type { CheckIn, Filing, Notice, RootState, StationConfig } from './types';

/** mulberry32 确定性随机数（同一颗种子永远生成同一批演示数据） */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DEFAULT_CONFIG: StationConfig = {
  moratoriumActive: false,
  checkInIntervalMin: 180, // 海上每 3 小时报一次平安
  remindAfterMin: 15,
  familyAfterMin: 45,
  sarAfterMin: 90,
  typhoon: { active: false, title: '' },
};

interface RawFiling {
  filing: Filing;
  checkIns: CheckIn[];
}

function makeCheckIns(
  rng: () => number,
  filing: Filing,
  now: number,
  count: number,
  jitterMin: number,
): CheckIn[] {
  const out: CheckIn[] = [];
  const zone = ZONES.find((z) => z.id === filing.zoneId) ?? ZONES[0];
  for (let i = 0; i < count; i++) {
    const at = filing.departAt + (i + 1) * filing.checkInIntervalMin * MIN + Math.round((rng() - 0.5) * jitterMin * MIN);
    if (at >= now) break;
    const id = `seed_C_${filing.id}_${i}`;
    out.push({
      id,
      filingId: filing.id,
      at,
      lat: Math.round((zone.lat + (rng() - 0.5) * 0.05) * 10000) / 10000,
      lng: Math.round((zone.lng + (rng() - 0.5) * 0.06) * 10000) / 10000,
    });
    filing.checkInIds.push(id);
  }
  return out;
}

export function buildSeedState(now: number): RootState {
  resetIdSeq(1000); // 运行期 genId 从更大序号开始，避免与种子 id 冲突
  const rng = mulberry32(20261205);
  const filings: Filing[] = [];
  const checkIns: CheckIn[] = [];
  const notices: Notice[] = [];

  const push = (raw: RawFiling) => {
    filings.push(raw.filing);
    checkIns.push(...raw.checkIns);
  };

  const baseFiling = (partial: Partial<Filing> & Pick<Filing, 'id' | 'vesselId' | 'vesselName' | 'captain' | 'crewCount' | 'zoneId' | 'zoneName' | 'departAt' | 'etaAt'>): Filing => ({
    nextCheckInAt: partial.departAt + DEFAULT_CONFIG.checkInIntervalMin * MIN,
    checkInIntervalMin: DEFAULT_CONFIG.checkInIntervalMin,
    status: 'at_sea',
    escalation: 'normal',
    checkInIds: [],
    createdAt: partial.departAt,
    ...partial,
  });

  // ---------- 在海船 10 条 ----------
  // 8 条正常在海、1 条报平安超时提醒、1 条同时超预计回港
  const activeSpec: { v: number; zone: number; departH: number; etaH: number; crew: number; overdue?: 'remind' | 'family' | 'eta' }[] = [
    { v: 0, zone: 0, departH: 6.5, etaH: 2.5, crew: 4 },
    { v: 1, zone: 3, departH: 5.0, etaH: 4.0, crew: 6 },
    { v: 2, zone: 4, departH: 4.0, etaH: 5.0, crew: 3 },
    { v: 3, zone: 5, departH: 7.0, etaH: 2.0, crew: 5 },
    { v: 4, zone: 0, departH: 3.0, etaH: 6.0, crew: 2 },
    { v: 5, zone: 3, departH: 6.0, etaH: 3.0, crew: 7, overdue: 'remind' },
    { v: 6, zone: 2, departH: 8.0, etaH: 1.5, crew: 4 },
    { v: 7, zone: 4, departH: 2.5, etaH: 6.5, crew: 3 },
    { v: 8, zone: 5, departH: 9.5, etaH: 1.0, crew: 5, overdue: 'family' },
    { v: 9, zone: 1, departH: 11.0, etaH: -0.75, crew: 4, overdue: 'eta' }, // 已过预计回港 45 分钟
  ];

  activeSpec.forEach((spec, idx) => {
    const vessel = VESSELS[spec.v];
    const zone = ZONES[spec.zone];
    const departAt = now - spec.departH * HOUR;
    const etaAt = now + spec.etaH * HOUR;
    const f = baseFiling({
      id: `seed_F_active_${idx}`,
      vesselId: vessel.id,
      vesselName: vessel.name,
      captain: vessel.captain,
      crewCount: spec.crew,
      zoneId: zone.id,
      zoneName: zone.name,
      departAt,
      etaAt,
    });
    const raw: RawFiling = { filing: f, checkIns: [] };
    raw.checkIns = makeCheckIns(rng, f, now, 4, 20);

    if (spec.overdue === 'remind') {
      f.nextCheckInAt = now - (DEFAULT_CONFIG.remindAfterMin + 6) * MIN;
      f.escalation = 'overdue_remind';
      notices.push(seedNotice(now - 6 * MIN, 'check_in_overdue_remind', `报平安超时提醒：${f.vesselName}`, '该船已超过应报时间 15 分钟未报平安，先向船上人员发送 App 提醒。', ['app'], f.id));
    } else if (spec.overdue === 'family') {
      f.nextCheckInAt = now - (DEFAULT_CONFIG.familyAfterMin + 8) * MIN;
      f.escalation = 'family_station';
      notices.push(seedNotice(now - 38 * MIN, 'check_in_overdue_remind', `报平安超时提醒：${f.vesselName}`, '该船已超过应报时间 15 分钟未报平安，先向船上人员发送 App 提醒。', ['app'], f.id));
      notices.push(seedNotice(now - 8 * MIN, 'check_in_family_station', `升级通知家属与值班员：${f.vesselName}`, '超时 45 分钟仍未报平安，已短信通知家属并电话提醒站里值班人员。', ['sms', 'call'], f.id));
    } else if (spec.overdue === 'eta') {
      f.etaNoticeSent = true;
      notices.push(seedNotice(now - 45 * MIN, 'eta_overdue', `预计回港时间已过：${f.vesselName}`, '该船预计回港时间已到，目前仍未核销，请值班员主动联系。', ['app', 'sms'], f.id));
    } else if (raw.checkIns.length > 0) {
      f.nextCheckInAt = raw.checkIns[raw.checkIns.length - 1].at + f.checkInIntervalMin * MIN;
    }
    push(raw);
  });

  // ---------- 搜救 2 条 ----------
  // 1) 机器故障漂了一夜（去年真实案例的演示还原）；2) 回港人数对不上
  const driftVessel = VESSELS[10];
  const driftZone = ZONES[5];
  const driftDepart = now - 19 * HOUR;
  const drift = baseFiling({
    id: 'seed_F_sar_drift',
    vesselId: driftVessel.id,
    vesselName: driftVessel.name,
    captain: driftVessel.captain,
    crewCount: 3,
    zoneId: driftZone.id,
    zoneName: driftZone.name,
    departAt: driftDepart,
    etaAt: now - 8 * HOUR,
    status: 'search_rescue',
    escalation: 'sar_standby',
    nextCheckInAt: now - 10 * HOUR,
    etaNoticeSent: true,
  });
  const driftCheckIns = makeCheckIns(rng, drift, now - 10 * HOUR, 3, 15);
  push({ filing: drift, checkIns: driftCheckIns });
  notices.push(seedNotice(now - 9.4 * HOUR, 'check_in_sar_standby', `搜救待命：${drift.vesselName}`, '超时 90 分钟无法联系，建议立即启动搜救待命。', ['sms', 'call'], drift.id));
  notices.push(seedNotice(now - 8.2 * HOUR, 'sar_activated', `启动搜救：${drift.vesselName}`, '夜间失联，疑似主机故障漂移，已协调附近船舶与海警搜救。', ['sms', 'call'], drift.id));

  const mismatchVessel = VESSELS[11];
  const mismatchZone = ZONES[0];
  const mismatchDepart = now - 6 * HOUR;
  const mismatch = baseFiling({
    id: 'seed_F_sar_crew',
    vesselId: mismatchVessel.id,
    vesselName: mismatchVessel.name,
    captain: mismatchVessel.captain,
    crewCount: 5,
    zoneId: mismatchZone.id,
    zoneName: mismatchZone.name,
    departAt: mismatchDepart,
    etaAt: now - 40 * MIN,
    status: 'search_rescue',
    escalation: 'sar_standby',
    returnedAt: now - 35 * MIN,
    returnedCrewCount: 4,
    closeReason: 'crew_mismatch',
    etaNoticeSent: true,
  });
  push({ filing: mismatch, checkIns: makeCheckIns(rng, mismatch, now - 35 * MIN, 2, 12) });
  notices.push(seedNotice(now - 35 * MIN, 'sar_activated', `人数不符，启动搜救：${mismatch.vesselName}`, '报备 5 人，回港仅 4 人，少 1 人，已升级搜救待命并通知值班领导与海警。', ['sms', 'call'], mismatch.id));

  // ---------- 今天已回港核销 16 条 ----------
  for (let i = 0; i < 16; i++) {
    const vessel = VESSELS[12 + (i % 12)];
    const zone = ZONES[Math.floor(rng() * ZONES.length)];
    const departAt = now - (14 - i * 0.5) * HOUR - Math.floor(rng() * 40) * MIN;
    const tripMin = 3.5 * HOUR + Math.floor(rng() * 3.5 * HOUR);
    const returnedAt = departAt + tripMin;
    if (returnedAt >= now - 10 * MIN) continue;
    const f = baseFiling({
      id: `seed_F_returned_${i}`,
      vesselId: vessel.id,
      vesselName: vessel.name,
      captain: vessel.captain,
      crewCount: 2 + Math.floor(rng() * 5),
      zoneId: zone.id,
      zoneName: zone.name,
      departAt,
      etaAt: returnedAt + 30 * MIN,
      status: 'returned',
      escalation: 'normal',
      returnedAt,
      returnedCrewCount: 0,
      closeReason: 'normal',
    });
    f.returnedCrewCount = f.crewCount;
    const raw: RawFiling = { filing: f, checkIns: makeCheckIns(rng, f, returnedAt, 3, 18) };
    push(raw);
    notices.push(seedNotice(returnedAt, 'filing_closed', `回港核销完成：${f.vesselName}`, `全员 ${f.crewCount} 人安全回港，报备单已核销。`, ['app'], f.id));
  }

  // 在海船的出港通知
  filings
    .filter((f) => f.id.startsWith('seed_F_active'))
    .forEach((f) => {
      notices.push(seedNotice(f.departAt, 'filing_created', `出海报备：${f.vesselName}`, `${f.captain} 等 ${f.crewCount} 人前往 ${f.zoneName}，预计回港 ${new Date(f.etaAt).getHours()}:${String(new Date(f.etaAt).getMinutes()).padStart(2, '0')}。`, ['app'], f.id));
    });

  notices.sort((a, b) => b.at - a.at);

  return {
    version: 1,
    vessels: VESSELS,
    zones: ZONES,
    filings,
    checkIns,
    notices: notices.slice(0, 80),
    config: DEFAULT_CONFIG,
    clock: { offsetMs: 0, speed: 1 },
    currentVesselId: VESSELS[0].id,
    seededAt: now,
  };
}

function seedNotice(
  at: number,
  kind: Notice['kind'],
  title: string,
  body: string,
  channels: Notice['channels'],
  filingId?: string,
): Notice {
  return {
    id: `seed_N_${at}_${Math.round(at % 997)}_${kind}`,
    kind,
    title,
    body,
    channels,
    at,
    filingId,
    read: true,
  };
}
