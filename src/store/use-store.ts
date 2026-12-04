// 全局状态：Zustand + AsyncStorage 持久化；模拟时钟、引擎 tick、通知/定位服务都在这里
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  MIN,
  activeFilingFor,
  checkIn as engineCheckIn,
  closeFiling,
  createFiling,
  genId,
  mockPosition,
  noticeFromDraft,
  tick as engineTick,
  validateFiling,
  type FileFilingError,
  type FileFilingInput,
} from '@/domain/engine';
import { buildSeedState } from '@/domain/seed';
import type { Filing, Notice, RootState } from '@/domain/types';

const STORAGE_KEY = 'fishery-station-store-v1';

interface StoreState extends RootState {
  hydrated: boolean;
  lastTickAt: number;
  // 时钟
  simNow: () => number;
  setSpeed: (speed: number) => void;
  jumpMinutes: (deltaMin: number) => void;
  resetClock: () => void;
  // 配置
  toggleMoratorium: () => void;
  toggleTyphoon: () => void;
  setCheckInInterval: (min: number) => void;
  // 业务动作
  fileFiling: (input: Omit<FileFilingInput, 'departAt' | 'intervalMin'>) => {
    ok: boolean;
    error?: FileFilingError;
    filing?: Filing;
    message: string;
  };
  submitCheckIn: (lat: number, lng: number, note?: string) => { ok: boolean; message: string };
  close: (returnedCrewCount: number) => { ok: boolean; message: string };
  markAllNoticesRead: () => void;
  clearNotices: () => void;
  switchVessel: (vesselId: string) => void;
  // 演示数据
  reseed: () => void;
  // 内部
  _tick: () => void;
  _setHydrated: () => void;
}

function pushNotice(state: RootState, n: Notice): Notice[] {
  return [n, ...state.notices].slice(0, 200);
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      ...buildSeedState(Date.now()),
      hydrated: false,
      lastTickAt: Date.now(),

      simNow: () => Date.now() + get().clock.offsetMs,

      setSpeed: (speed) => set((s) => ({ clock: { ...s.clock, speed } })),

      jumpMinutes: (deltaMin) =>
        set((s) => ({ clock: { ...s.clock, offsetMs: s.clock.offsetMs + deltaMin * MIN } })),

      resetClock: () => set((s) => ({ clock: { offsetMs: 0, speed: s.clock.speed } })),

      toggleMoratorium: () =>
        set((s) => ({ config: { ...s.config, moratoriumActive: !s.config.moratoriumActive } })),

      toggleTyphoon: () =>
        set((s) => {
          const active = !s.config.typhoon.active;
          const typhoon = active
            ? { active: true, title: '今年第 14 号台风"南玛都"蓝色预警', publishedAt: get().simNow() }
            : { active: false, title: '' };
          const notices = active
            ? pushNotice(s, {
                id: genId('N'),
                kind: 'typhoon',
                title: '台风预警发布',
                body: `${typhoon.title}：请通知在海船舶择机回港避风，值班页在海船舶已标红。`,
                channels: ['app', 'sms'],
                at: get().simNow(),
                read: false,
              })
            : s.notices;
          return { config: { ...s.config, typhoon }, notices };
        }),

      setCheckInInterval: (min) =>
        set((s) => ({ config: { ...s.config, checkInIntervalMin: min } })),

      fileFiling: (input) => {
        const s = get();
        const now = s.simNow();
        const full: FileFilingInput = {
          ...input,
          departAt: now,
          intervalMin: s.config.checkInIntervalMin,
        };
        const err = validateFiling(full, s.zones, s.filings, s.config, now);
        if (err) return { ok: false, error: err, message: err.message };
        const zone = s.zones.find((z) => z.id === input.zoneId)!;
        const filing = createFiling(full, zone.name, now);
        const notice = noticeFromDraft(
          {
            kind: 'filing_created',
            title: `出海报备：${filing.vesselName}`,
            body: `${filing.captain} 等 ${filing.crewCount} 人前往 ${filing.zoneName}，预计 ${new Date(filing.etaAt).getHours()}:${String(
              new Date(filing.etaAt).getMinutes(),
            ).padStart(2, '0')} 回港。`,
            channels: ['app'],
            filingId: filing.id,
            vesselName: filing.vesselName,
          },
          now,
        );
        set({ filings: [filing, ...s.filings], notices: pushNotice(s, notice) });
        return { ok: true as const, filing, message: '报备成功，站里值班页已同步' };
      },

      submitCheckIn: (lat, lng, note) => {
        const s = get();
        const now = s.simNow();
        const f = activeFilingFor(s.currentVesselId, s.filings);
        if (!f) return { ok: false, message: '当前船舶没有在海报备单' };
        if (f.status !== 'at_sea') return { ok: false, message: '该报备单处于搜救状态，不能普通报平安' };
        const { filing, checkIn: rec, notice } = engineCheckIn(f, now, lat, lng, note);
        set({
          filings: s.filings.map((x) => (x.id === filing.id ? filing : x)),
          checkIns: [rec, ...s.checkIns],
          notices: pushNotice(s, noticeFromDraft(notice, now)),
        });
        return { ok: true, message: '报平安成功，位置已随单上报' };
      },

      close: (returnedCrewCount) => {
        const s = get();
        const now = s.simNow();
        const f = activeFilingFor(s.currentVesselId, s.filings);
        if (!f) return { ok: false, message: '当前船舶没有可核销的报备单' };
        if (f.status !== 'at_sea') return { ok: false, message: '该报备单已处于搜救状态' };
        const { filing, notice } = closeFiling(f, returnedCrewCount, now);
        set({
          filings: s.filings.map((x) => (x.id === filing.id ? filing : x)),
          notices: pushNotice(s, noticeFromDraft(notice, now)),
        });
        return filing.status === 'returned'
          ? { ok: true, message: '核销完成，全员安全回港' }
          : { ok: false, message: notice.body };
      },

      markAllNoticesRead: () => set((s) => ({ notices: s.notices.map((n) => ({ ...n, read: true })) })),
      clearNotices: () => set({ notices: [] }),
      switchVessel: (vesselId) => set({ currentVesselId: vesselId }),

      reseed: () => {
        const fresh = buildSeedState(Date.now());
        set({ ...fresh, hydrated: true, lastTickAt: Date.now() });
      },

      _tick: () => {
        const s = get();
        const realNow = Date.now();
        // 锚点法：本次模拟增量 = 真实流逝 * 流速；推进后折回 offsetMs 持久化
        const elapsed = (realNow - s.lastTickAt) * s.clock.speed;
        if (elapsed <= 0) return;
        const now = s.simNow() + elapsed;
        const { filings, drafts } = engineTick(s.filings, now, s.config);
        const nextClock = { ...s.clock, offsetMs: now - realNow };
        if (drafts.length === 0) {
          set({ clock: nextClock, lastTickAt: realNow });
          return;
        }
        const newNotices = drafts.map((d) => noticeFromDraft(d, now));
        set({
          filings,
          clock: nextClock,
          lastTickAt: realNow,
          notices: [...newNotices.reverse(), ...s.notices].slice(0, 200),
        });
      },

      _setHydrated: () => set({ hydrated: true, lastTickAt: Date.now() }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => {
        const { hydrated, lastTickAt, ...rest } = s as StoreState;
        void hydrated;
        void lastTickAt;
        return rest;
      },
      onRehydrateStorage: () => (state) => {
        state?._setHydrated();
      },
      version: 1,
    },
  ),
);

// ---------- 模拟站务服务：本地异步 API（模拟网络时延） ----------
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const stationApi = {
  /** 模拟 GPS 定位：以当前船舶报备海区为中心漂移 */
  async locate(): Promise<{ lat: number; lng: number; zoneName: string }> {
    await delay(450);
    const s = useStore.getState();
    const f = activeFilingFor(s.currentVesselId, s.filings);
    const zone = f ? s.zones.find((z) => z.id === f.zoneId) : s.zones[0];
    const pos = mockPosition(zone ?? s.zones[0], Math.floor(s.simNow() / MIN));
    return { ...pos, zoneName: zone?.name ?? '' };
  },

  /** 模拟推送：站内通知已入 store，短信/电话渠道仅在通知中心标记（开发期不真正下发） */
  channelsFor(kind: Notice['kind']): string {
    const map: Record<Notice['kind'], string> = {
      filing_created: 'App 推送',
      check_in_ok: 'App 推送',
      check_in_overdue_remind: 'App 推送（模拟通知）',
      check_in_family_station: '家属短信 + 值班电话（模拟）',
      check_in_sar_standby: '应急短信 + 值班电话（模拟）',
      eta_overdue: 'App 推送 + 短信（模拟）',
      filing_closed: 'App 推送',
      sar_activated: '搜救短信 + 电话（模拟）',
      typhoon: 'App 推送 + 全网短信（模拟）',
    };
    return map[kind];
  },
};
