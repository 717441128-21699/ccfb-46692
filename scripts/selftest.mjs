/**
 * 领域规则自测（Node 直接运行，不经过 Metro）：
 *   node scripts/selftest.mjs
 * 覆盖：休渔禁捕、台风标红、重复报备、三级升级、ETA 超时排序、人数不符搜救、报平安复位。
 */
import { buildSeedState } from '../src/domain/seed.ts';
import {
  HOUR,
  MIN,
  checkIn,
  closeFiling,
  createFiling,
  dutyStats,
  sortDutyFilings,
  tick,
  validateFiling,
} from '../src/domain/engine.ts';
import { VESSELS, ZONES } from '../src/domain/static-data.ts';

let passed = 0;
let failed = 0;

function assert(cond, name) {
  if (cond) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failed += 1;
    console.error(`  ✗ ${name}`);
  }
}

const T0 = new Date('2026-12-05T08:00:00').getTime();
const state = buildSeedState(T0);
const cfg = state.config;
const bannedZone = ZONES.find((z) => z.bannedInMoratorium);
const openZone = ZONES.find((z) => !z.bannedInMoratorium);
const vessel = VESSELS[20]; // 种子数据未占用的船
const baseInput = {
  vesselId: vessel.id,
  vesselName: vessel.name,
  captain: vessel.captain,
  crewCount: 3,
  zoneId: openZone.id,
  etaAt: T0 + 6 * HOUR,
  departAt: T0,
  intervalMin: 180,
};

console.log('\n[1] 种子数据规模');
assert(state.filings.length >= 24, `报备单 >= 24 条（实际 ${state.filings.length}）`);
assert(state.checkIns.length >= 35, `报平安记录 >= 35 条（实际 ${state.checkIns.length}）`);
assert(state.filings.some((f) => f.status === 'search_rescue'), '种子包含搜救状态船');
assert(state.filings.some((f) => f.status === 'at_sea' && T0 > f.etaAt), '种子包含超预计回港船');

console.log('\n[2] 休渔期禁捕海区不能报备');
const moratoriumCfg = { ...cfg, moratoriumActive: true };
let err = validateFiling({ ...baseInput, zoneId: bannedZone.id }, ZONES, [], moratoriumCfg, T0);
assert(err?.code === 'banned_zone', '休渔期报备禁捕海区被拒绝');
err = validateFiling({ ...baseInput, zoneId: bannedZone.id }, ZONES, [], { ...cfg, moratoriumActive: false }, T0);
assert(err === null, '非休渔期同一海区可以报备');

console.log('\n[3] 同一船不能有两份未核销报备');
const f1 = createFiling(baseInput, openZone.name, T0);
err = validateFiling(baseInput, ZONES, [f1], cfg, T0);
assert(err?.code === 'duplicate_active', '重复出海报备被拒绝');
const closed = { ...f1, status: 'returned' };
err = validateFiling(baseInput, ZONES, [closed], cfg, T0);
assert(err === null, '上一单核销后可以再次报备');

console.log('\n[4] 报平安三级升级 + 通知渠道');
let work = { ...createFiling(baseInput, openZone.name, T0), nextCheckInAt: T0, escalation: 'normal' };
const r1 = tick([work], T0 + (cfg.remindAfterMin + 1) * MIN, cfg);
work = r1.filings[0];
assert(work.escalation === 'overdue_remind', '超时 15 分钟 -> 提醒船上');
assert(r1.drafts[0]?.channels.join() === 'app', '第一级只走 App 通道');

const r2 = tick([work], T0 + (cfg.familyAfterMin + 1) * MIN, cfg);
work = r2.filings[0];
assert(work.escalation === 'family_station', '超时 45 分钟 -> 通知家属+值班');
assert(r2.drafts[0]?.channels.includes('sms') && r2.drafts[0]?.channels.includes('call'), '第二级走短信+电话');

const r3 = tick([work], T0 + (cfg.sarAfterMin + 1) * MIN, cfg);
work = r3.filings[0];
assert(work.escalation === 'sar_standby', '超时 90 分钟 -> 搜救待命');
assert(r3.drafts.length === 1, '每跨一级只产生一条通知');

const rSilent = tick([work], T0 + (cfg.sarAfterMin + 30) * MIN, cfg);
assert(rSilent.drafts.length === 0, '级别不变时不重复发通知');

console.log('\n[5] 一键报平安复位升级并滚动应报时间');
const before = work.nextCheckInAt;
const ci = checkIn(work, T0 + 4 * HOUR, 30.1, 122.2);
work = ci.filing;
assert(work.escalation === 'normal', '报平安后升级级别复位 normal');
assert(work.nextCheckInAt === T0 + 4 * HOUR + 180 * MIN, '下次应报时间按间隔滚动');
assert(work.nextCheckInAt > before, '应报时间晚于报平安前');
assert(work.checkInIds.length === 1, '报平安记录挂到报备单');

console.log('\n[6] 回港核销：人数一致 vs 人数不符');
const okClose = closeFiling(work, work.crewCount, T0 + 5 * HOUR);
assert(okClose.filing.status === 'returned', '人数一致 -> 正常核销');
assert(okClose.filing.closeReason === 'normal', '核销原因 normal');

const bad = closeFiling(createFiling(baseInput, openZone.name, T0), 2, T0 + 5 * HOUR);
assert(bad.filing.status === 'search_rescue', '人数对不上 -> 直接升级搜救');
assert(bad.filing.closeReason === 'crew_mismatch', '核销原因 crew_mismatch');
assert(bad.notice.channels.includes('call'), '搜救通知走电话渠道');

console.log('\n[7] 值班页排序：搜救 > 台风在海 > ETA 超时（时长优先）');
const a = { ...createFiling(baseInput, openZone.name, T0), id: 'A', status: 'at_sea', etaAt: T0 - 30 * MIN };
const b = { ...createFiling(baseInput, openZone.name, T0), id: 'B', status: 'at_sea', etaAt: T0 - 90 * MIN };
const c = { ...createFiling(baseInput, openZone.name, T0), id: 'C', status: 'at_sea', etaAt: T0 + 2 * HOUR };
const sar = { ...createFiling(baseInput, openZone.name, T0), id: 'S', status: 'search_rescue', etaAt: T0 + 4 * HOUR };
let sorted = sortDutyFilings([a, b, c, sar], T0, false).map((f) => f.id);
assert(sorted.join(',') === 'S,B,A,C', `无台风排序（实际 ${sorted.join(',')}）`);
sorted = sortDutyFilings([a, b, c], T0, true).map((f) => f.id);
assert(sorted[0] === 'B' && sorted[1] === 'A', '台风下 ETA 超时更久者仍最靠前（在海船标红由 UI 处理）');

console.log('\n[8] 台风值班统计');
const stats = dutyStats([a, b, c, sar], T0, true);
assert(stats.atSea === 3 && stats.sar === 1 && stats.typhoonAtSea === 3, '台风统计：在海 3、搜救 1、台风标红 3');
const stats2 = dutyStats([a, b, c, sar], T0, false);
assert(stats2.etaOverdue === 2, '超预计回港计数为 2');

console.log(`\n结果：${passed} 通过 / ${failed} 失败\n`);
if (failed > 0) process.exit(1);
