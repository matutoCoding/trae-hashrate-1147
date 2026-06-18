import { create } from 'zustand';
import dayjs from 'dayjs';
import type {
  BatteryBatch,
  BatteryFlow,
  RecallNotice,
  RecallTask,
  StationRecallItem,
  OwnerRecallItem,
  PricingTier,
  SwapRecord,
  Bill,
  Station,
  Owner,
  TierValidationError
} from '../types';

const STORAGE_KEY = 'battery_swap_app_state_v1';

const mockBatches: BatteryBatch[] = [
  { id: '1', batchNo: 'BAT-2026-0601-A', manufacturer: '宁德时代', productionDate: '2026-06-01', expiryDate: '2031-06-01', quantity: 500, status: 'normal', createdAt: '2026-06-02 09:00:00' },
  { id: '2', batchNo: 'BAT-2026-0605-B', manufacturer: '比亚迪', productionDate: '2026-06-05', expiryDate: '2031-06-05', quantity: 300, status: 'warning', remark: '质检发现少量电池内阻偏高', createdAt: '2026-06-06 10:30:00' },
  { id: '3', batchNo: 'BAT-2026-0610-C', manufacturer: '宁德时代', productionDate: '2026-06-10', expiryDate: '2031-06-10', quantity: 400, status: 'normal', createdAt: '2026-06-11 08:15:00' },
  { id: '4', batchNo: 'BAT-2026-0615-D', manufacturer: '国轩高科', productionDate: '2026-06-15', expiryDate: '2031-06-15', quantity: 200, status: 'normal', createdAt: '2026-06-16 14:00:00' }
];

const mockStations: Station[] = [
  { id: 's1', name: '朝阳区国贸换电站', address: '北京市朝阳区建国门外大街1号', phone: '010-66660001' },
  { id: 's2', name: '海淀区中关村换电站', address: '北京市海淀区中关村大街27号', phone: '010-66660002' },
  { id: 's3', name: '西城区金融街换电站', address: '北京市西城区金融街7号', phone: '010-66660003' },
  { id: 's4', name: '丰台区丽泽换电站', address: '北京市丰台区丽泽路18号', phone: '010-66660004' }
];

const mockOwners: Owner[] = [
  { id: 'o1', name: '张伟', phone: '13800138001', carPlate: '京A·12345' },
  { id: 'o2', name: '李娜', phone: '13800138002', carPlate: '京A·67890' },
  { id: 'o3', name: '王强', phone: '13800138003', carPlate: '京B·11111' },
  { id: 'o4', name: '刘洋', phone: '13800138004', carPlate: '京B·22222' },
  { id: 'o5', name: '陈静', phone: '13800138005', carPlate: '京C·33333' }
];

const mockFlows: BatteryFlow[] = [
  { id: 'f1', batchNo: 'BAT-2026-0601-A', type: 'station', targetId: 's1', targetName: '朝阳区国贸换电站', quantity: 100, flowDate: '2026-06-03', operator: '管理员', remark: '首次配送' },
  { id: 'f2', batchNo: 'BAT-2026-0601-A', type: 'station', targetId: 's2', targetName: '海淀区中关村换电站', quantity: 80, flowDate: '2026-06-03', operator: '管理员' },
  { id: 'f3', batchNo: 'BAT-2026-0601-A', type: 'owner', targetId: 'o1', targetName: '张伟', targetPhone: '13800138001', quantity: 1, flowDate: '2026-06-04', operator: '国贸站' },
  { id: 'f4', batchNo: 'BAT-2026-0601-A', type: 'owner', targetId: 'o2', targetName: '李娜', targetPhone: '13800138002', quantity: 1, flowDate: '2026-06-05', operator: '中关村站' },
  { id: 'f5', batchNo: 'BAT-2026-0605-B', type: 'station', targetId: 's3', targetName: '西城区金融街换电站', quantity: 150, flowDate: '2026-06-07', operator: '管理员' },
  { id: 'f6', batchNo: 'BAT-2026-0605-B', type: 'station', targetId: 's4', targetName: '丰台区丽泽换电站', quantity: 100, flowDate: '2026-06-07', operator: '管理员' },
  { id: 'f7', batchNo: 'BAT-2026-0605-B', type: 'owner', targetId: 'o3', targetName: '王强', targetPhone: '13800138003', quantity: 1, flowDate: '2026-06-08', operator: '金融街站' },
  { id: 'f8', batchNo: 'BAT-2026-0605-B', type: 'owner', targetId: 'o4', targetName: '刘洋', targetPhone: '13800138004', quantity: 1, flowDate: '2026-06-09', operator: '丽泽站' },
  { id: 'f9', batchNo: 'BAT-2026-0610-C', type: 'station', targetId: 's1', targetName: '朝阳区国贸换电站', quantity: 120, flowDate: '2026-06-12', operator: '管理员' },
  { id: 'f10', batchNo: 'BAT-2026-0610-C', type: 'owner', targetId: 'o5', targetName: '陈静', targetPhone: '13800138005', quantity: 1, flowDate: '2026-06-13', operator: '国贸站' }
];

const mockPricingTiers: PricingTier[] = [
  { id: 't1', tierName: '第一档（1-5次）', minTimes: 1, maxTimes: 5, unitPrice: 80 },
  { id: 't2', tierName: '第二档（6-15次）', minTimes: 6, maxTimes: 15, unitPrice: 65 },
  { id: 't3', tierName: '第三档（16-30次）', minTimes: 16, maxTimes: 30, unitPrice: 50 },
  { id: 't4', tierName: '第四档（31次以上）', minTimes: 31, maxTimes: null, unitPrice: 40, isUnlimited: true }
];

const currentMonth = dayjs().format('YYYY-MM');
const mockSwapRecords: SwapRecord[] = [
  { id: 'r1', ownerId: 'o1', ownerName: '张伟', ownerPhone: '13800138001', stationId: 's1', stationName: '朝阳区国贸换电站', batteryBatchNo: 'BAT-2026-0601-A', swapDate: '2026-06-04 10:20:00', monthKey: currentMonth },
  { id: 'r2', ownerId: 'o1', ownerName: '张伟', ownerPhone: '13800138001', stationId: 's2', stationName: '海淀区中关村换电站', batteryBatchNo: 'BAT-2026-0601-A', swapDate: '2026-06-06 08:45:00', monthKey: currentMonth },
  { id: 'r3', ownerId: 'o1', ownerName: '张伟', ownerPhone: '13800138001', stationId: 's1', stationName: '朝阳区国贸换电站', batteryBatchNo: 'BAT-2026-0610-C', swapDate: '2026-06-08 18:30:00', monthKey: currentMonth },
  { id: 'r4', ownerId: 'o1', ownerName: '张伟', ownerPhone: '13800138001', stationId: 's3', stationName: '西城区金融街换电站', batteryBatchNo: 'BAT-2026-0605-B', swapDate: '2026-06-10 12:15:00', monthKey: currentMonth },
  { id: 'r5', ownerId: 'o2', ownerName: '李娜', ownerPhone: '13800138002', stationId: 's2', stationName: '海淀区中关村换电站', batteryBatchNo: 'BAT-2026-0601-A', swapDate: '2026-06-05 09:00:00', monthKey: currentMonth },
  { id: 'r6', ownerId: 'o2', ownerName: '李娜', ownerPhone: '13800138002', stationId: 's4', stationName: '丰台区丽泽换电站', batteryBatchNo: 'BAT-2026-0605-B', swapDate: '2026-06-07 16:20:00', monthKey: currentMonth },
  { id: 'r7', ownerId: 'o3', ownerName: '王强', ownerPhone: '13800138003', stationId: 's3', stationName: '西城区金融街换电站', batteryBatchNo: 'BAT-2026-0605-B', swapDate: '2026-06-08 11:30:00', monthKey: currentMonth },
  { id: 'r8', ownerId: 'o4', ownerName: '刘洋', ownerPhone: '13800138004', stationId: 's4', stationName: '丰台区丽泽换电站', batteryBatchNo: 'BAT-2026-0605-B', swapDate: '2026-06-09 14:00:00', monthKey: currentMonth },
  { id: 'r9', ownerId: 'o5', ownerName: '陈静', ownerPhone: '13800138005', stationId: 's1', stationName: '朝阳区国贸换电站', batteryBatchNo: 'BAT-2026-0610-C', swapDate: '2026-06-13 17:45:00', monthKey: currentMonth },
  { id: 'r10', ownerId: 'o1', ownerName: '张伟', ownerPhone: '13800138001', stationId: 's2', stationName: '海淀区中关村换电站', batteryBatchNo: 'BAT-2026-0610-C', swapDate: '2026-06-15 10:00:00', monthKey: currentMonth },
  { id: 'r11', ownerId: 'o1', ownerName: '张伟', ownerPhone: '13800138001', stationId: 's1', stationName: '朝阳区国贸换电站', batteryBatchNo: 'BAT-2026-0610-C', swapDate: '2026-06-17 09:30:00', monthKey: currentMonth },
  { id: 'r12', ownerId: 'o1', ownerName: '张伟', ownerPhone: '13800138001', stationId: 's3', stationName: '西城区金融街换电站', batteryBatchNo: 'BAT-2026-0610-C', swapDate: '2026-06-18 15:20:00', monthKey: currentMonth }
];

type PersistedState = Omit<AppState, PersistedActionsKey>;
type PersistedActionsKey =
  | 'addBatteryBatch' | 'updateBatteryBatch' | 'deleteBatteryBatch'
  | 'addBatteryFlow' | 'getFlowsByBatchNo'
  | 'addRecallNotice' | 'sendRecallNotice' | 'completeRecallNotice'
  | 'createRecallTaskFromBatch' | 'notifyRecallItem' | 'recycleStationItem' | 'processOwnerItem' | 'markRecallTaskCompleted'
  | 'validatePricingTiers' | 'updatePricingTier' | 'addPricingTier' | 'deletePricingTier'
  | 'addSwapRecord' | 'getMonthlySwapCount' | 'getSwapRecordsByOwnerAndMonth'
  | 'generateBill' | 'regenerateAllBills' | 'payBill'
  | 'calculateTieredPrice' | 'getNextTierInfo'
  | 'resetToMockData';

const PERSIST_KEYS: (keyof PersistedState)[] = [
  'batteryBatches', 'batteryFlows', 'recallNotices', 'recallTasks',
  'pricingTiers', 'swapRecords', 'bills', 'stations', 'owners'
];

function getInitialMockState() {
  return {
    batteryBatches: mockBatches,
    batteryFlows: mockFlows,
    recallNotices: [],
    recallTasks: [],
    pricingTiers: mockPricingTiers,
    swapRecords: mockSwapRecords,
    bills: [],
    stations: mockStations,
    owners: mockOwners
  };
}

function loadPersisted(): Partial<PersistedState> | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function savePersisted(state: PersistedState) {
  if (typeof localStorage === 'undefined') return;
  try {
    const pick: Partial<PersistedState> = {};
    PERSIST_KEYS.forEach((k) => {
      (pick as any)[k] = (state as any)[k];
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pick));
  } catch {
    // ignore
  }
}

interface AppState {
  batteryBatches: BatteryBatch[];
  batteryFlows: BatteryFlow[];
  recallNotices: RecallNotice[];
  recallTasks: RecallTask[];
  pricingTiers: PricingTier[];
  swapRecords: SwapRecord[];
  bills: Bill[];
  stations: Station[];
  owners: Owner[];

  addBatteryBatch: (batch: Omit<BatteryBatch, 'id' | 'createdAt'>) => void;
  updateBatteryBatch: (id: string, batch: Partial<BatteryBatch>) => void;
  deleteBatteryBatch: (id: string) => void;

  addBatteryFlow: (flow: Omit<BatteryFlow, 'id'>) => void;
  getFlowsByBatchNo: (batchNo: string) => BatteryFlow[];

  addRecallNotice: (notice: Omit<RecallNotice, 'id' | 'createdAt'>) => void;
  sendRecallNotice: (id: string) => void;
  completeRecallNotice: (id: string) => void;

  createRecallTaskFromBatch: (batchNo: string) => RecallTask;
  notifyRecallItem: (taskId: string, target: { type: 'station'; index: number } | { type: 'owner'; index: number }) => void;
  recycleStationItem: (taskId: string, stationIndex: number) => void;
  processOwnerItem: (taskId: string, ownerIndex: number) => void;
  markRecallTaskCompleted: (taskId: string) => void;

  validatePricingTiers: (tiers: PricingTier[], excludeId?: string) => TierValidationError[];
  updatePricingTier: (id: string, tier: Partial<PricingTier>) => { ok: boolean; errors?: TierValidationError[] };
  addPricingTier: (tier: Omit<PricingTier, 'id'>) => { ok: boolean; errors?: TierValidationError[] };
  deletePricingTier: (id: string) => { ok: boolean; errors?: TierValidationError[] };

  addSwapRecord: (record: Omit<SwapRecord, 'id' | 'monthKey'>) => void;
  getMonthlySwapCount: (ownerId: string, monthKey: string) => number;
  getSwapRecordsByOwnerAndMonth: (ownerId: string, monthKey: string) => SwapRecord[];

  generateBill: (ownerId: string, monthKey: string) => Bill;
  regenerateAllBills: () => void;
  payBill: (id: string) => void;

  calculateTieredPrice: (times: number) => { total: number; tiers: { tierName: string; times: number; unitPrice: number; subtotal: number }[] };
  getNextTierInfo: (currentTimes: number) => { currentTier: PricingTier | null; nextTier: PricingTier | null; remainingToNext: number } | null;

  resetToMockData: () => void;
}

export const useAppStore = create<AppState>((set, get) => {
  const persisted = loadPersisted();
  const initial = { ...getInitialMockState(), ...(persisted || {}) } as PersistedState;

  // 首次加载若无账单则生成
  if (!initial.bills || initial.bills.length === 0) {
    const monthKeys = [...new Set(initial.swapRecords.map((r) => r.monthKey))];
    const bills: Bill[] = [];
    for (const owner of initial.owners) {
      for (const monthKey of monthKeys) {
        const records = initial.swapRecords.filter((r) => r.ownerId === owner.id && r.monthKey === monthKey);
        if (records.length === 0) continue;
        const { total, tiers } = (() => {
          const sorted = [...initial.pricingTiers].sort((a, b) => a.minTimes - b.minTimes);
          const result: { tierName: string; times: number; unitPrice: number; subtotal: number }[] = [];
          let remaining = records.length;
          let totalAmt = 0;
          for (const tier of sorted) {
            if (remaining <= 0) break;
            const tierMax = tier.maxTimes ?? Infinity;
            const tierCapacity = tierMax - tier.minTimes + 1;
            const timesInTier = Math.min(remaining, tierCapacity);
            const subtotal = timesInTier * tier.unitPrice;
            result.push({ tierName: tier.tierName, times: timesInTier, unitPrice: tier.unitPrice, subtotal });
            totalAmt += subtotal;
            remaining -= timesInTier;
          }
          return { total: totalAmt, tiers: result };
        })();
        bills.push({
          id: 'b' + owner.id + monthKey,
          ownerId: owner.id,
          ownerName: owner.name,
          ownerPhone: owner.phone,
          monthKey,
          totalTimes: records.length,
          tierDetails: tiers,
          totalAmount: total,
          status: 'unpaid',
          createdAt: dayjs(monthKey + '-28').format('YYYY-MM-DD HH:mm:ss')
        });
      }
    }
    initial.bills = bills;
  }

  return {
    ...initial,

    addBatteryBatch: (batch) => set((state) => {
      const next = {
        ...state,
        batteryBatches: [...state.batteryBatches, { ...batch, id: Date.now().toString(), createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss') }]
      };
      savePersisted(next);
      return next;
    }),

    updateBatteryBatch: (id, batch) => set((state) => {
      const next = {
        ...state,
        batteryBatches: state.batteryBatches.map((b) => (b.id === id ? { ...b, ...batch } : b))
      };
      savePersisted(next);
      return next;
    }),

    deleteBatteryBatch: (id) => set((state) => {
      const next = { ...state, batteryBatches: state.batteryBatches.filter((b) => b.id !== id) };
      savePersisted(next);
      return next;
    }),

    addBatteryFlow: (flow) => set((state) => {
      const next = { ...state, batteryFlows: [...state.batteryFlows, { ...flow, id: 'f' + Date.now() }] };
      savePersisted(next);
      return next;
    }),

    getFlowsByBatchNo: (batchNo) => get().batteryFlows.filter((f) => f.batchNo === batchNo),

    addRecallNotice: (notice) => set((state) => {
      const next = {
        ...state,
        recallNotices: [...state.recallNotices, { ...notice, id: 'n' + Date.now(), createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss') }]
      };
      savePersisted(next);
      return next;
    }),

    sendRecallNotice: (id) => set((state) => {
      const next = {
        ...state,
        recallNotices: state.recallNotices.map((n) => (n.id === id ? { ...n, status: 'sent' as const, sentAt: dayjs().format('YYYY-MM-DD HH:mm:ss') } : n))
      };
      savePersisted(next);
      return next;
    }),

    completeRecallNotice: (id) => set((state) => {
      const next = {
        ...state,
        recallNotices: state.recallNotices.map((n) => (n.id === id ? { ...n, status: 'completed' as const } : n))
      };
      savePersisted(next);
      return next;
    }),

    createRecallTaskFromBatch: (batchNo) => {
      const { batteryFlows, stations, owners, batteryBatches } = get();
      const batch = batteryBatches.find((b) => b.batchNo === batchNo);
      const flows = batteryFlows.filter((f) => f.batchNo === batchNo);
      const stationMap: Record<string, StationRecallItem> = {};
      flows.filter((f) => f.type === 'station').forEach((f) => {
        const st = stations.find((s) => s.id === f.targetId);
        if (!stationMap[f.targetId]) {
          stationMap[f.targetId] = {
            stationId: f.targetId,
            stationName: f.targetName,
            address: st?.address || '',
            phone: st?.phone || '',
            quantity: 0,
            status: 'pending'
          };
        }
        stationMap[f.targetId].quantity += f.quantity;
      });
      const ownerItems: OwnerRecallItem[] = flows.filter((f) => f.type === 'owner').map((f) => {
        const ow = owners.find((o) => o.id === f.targetId);
        return {
          ownerId: f.targetId,
          ownerName: f.targetName,
          phone: ow?.phone || f.targetPhone || '',
          flowDate: f.flowDate,
          flowId: f.id,
          status: 'pending'
        };
      });
      const task: RecallTask = {
        id: 'task_' + Date.now(),
        batchNo,
        manufacturer: batch?.manufacturer || '',
        remark: batch?.remark,
        createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
        stations: Object.values(stationMap),
        owners: ownerItems,
        overallStatus: 'pending'
      };
      set((state) => {
        const next = { ...state, recallTasks: [...state.recallTasks, task] };
        savePersisted(next);
        return next;
      });
      return task;
    },

    notifyRecallItem: (taskId, target) => set((state) => {
      const next = {
        ...state,
        recallTasks: state.recallTasks.map((t) => {
          if (t.id !== taskId) return t;
          const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
          if (target.type === 'station') {
            const stations = t.stations.map((s, i) => i === target.index ? { ...s, status: 'notified' as const, notifiedAt: now } : s);
            return { ...t, stations, overallStatus: 'processing' as const };
          } else {
            const owners = t.owners.map((o, i) => i === target.index ? { ...o, status: 'notified' as const, notifiedAt: now } : o);
            return { ...t, owners, overallStatus: 'processing' as const };
          }
        })
      };
      savePersisted(next);
      return next;
    }),

    recycleStationItem: (taskId, stationIndex) => set((state) => {
      const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
      const next = {
        ...state,
        recallTasks: state.recallTasks.map((t) => {
          if (t.id !== taskId) return t;
          const stations = t.stations.map((s, i) => i === stationIndex ? { ...s, status: 'recycled' as const, recycledAt: now } : s);
          const allStationDone = stations.every((s) => s.status === 'recycled');
          const allOwnerDone = t.owners.every((o) => o.status === 'processed');
          const overallStatus = (allStationDone && allOwnerDone) ? 'completed' as const : 'processing' as const;
          return { ...t, stations, overallStatus, completedAt: overallStatus === 'completed' ? now : t.completedAt };
        })
      };
      savePersisted(next);
      return next;
    }),

    processOwnerItem: (taskId, ownerIndex) => set((state) => {
      const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
      const next = {
        ...state,
        recallTasks: state.recallTasks.map((t) => {
          if (t.id !== taskId) return t;
          const owners = t.owners.map((o, i) => i === ownerIndex ? { ...o, status: 'processed' as const, processedAt: now } : o);
          const allStationDone = t.stations.every((s) => s.status === 'recycled');
          const allOwnerDone = owners.every((o) => o.status === 'processed');
          const overallStatus = (allStationDone && allOwnerDone) ? 'completed' as const : 'processing' as const;
          return { ...t, owners, overallStatus, completedAt: overallStatus === 'completed' ? now : t.completedAt };
        })
      };
      savePersisted(next);
      return next;
    }),

    markRecallTaskCompleted: (taskId) => set((state) => {
      const next = {
        ...state,
        recallTasks: state.recallTasks.map((t) => t.id === taskId ? { ...t, overallStatus: 'completed' as const, completedAt: t.completedAt || dayjs().format('YYYY-MM-DD HH:mm:ss') } : t)
      };
      savePersisted(next);
      return next;
    }),

    validatePricingTiers: (tiers, excludeId) => {
      const errors: TierValidationError[] = [];
      const filtered = tiers.filter((t) => !excludeId || t.id !== excludeId);
      const sorted = [...filtered].sort((a, b) => a.minTimes - b.minTimes);
      if (sorted.length === 0) return errors;

      if (sorted[0].minTimes !== 1) {
        errors.push({ type: 'notStartFromOne', message: `首个档位应从第 1 次开始（当前是 ${sorted[0].minTimes}）`, ids: [sorted[0].id] });
      }

      for (let i = 0; i < sorted.length; i++) {
        const cur = sorted[i];
        if (!cur.isUnlimited && cur.maxTimes !== null && cur.maxTimes < cur.minTimes) {
          errors.push({ type: 'overlap', message: `档位「${cur.tierName}」最大次数小于最小次数`, ids: [cur.id] });
        }
      }

      for (let i = 0; i < sorted.length - 1; i++) {
        const cur = sorted[i];
        const next = sorted[i + 1];
        const curMax = cur.maxTimes ?? Infinity;
        if (next.minTimes <= curMax) {
          errors.push({ type: 'overlap', message: `档位区间重叠：「${cur.tierName}」与「${next.tierName}」`, ids: [cur.id, next.id] });
        } else if (next.minTimes !== curMax + 1) {
          errors.push({ type: 'gap', message: `档位区间断档：「${cur.tierName}」到「${next.tierName}」之间缺少 ${curMax + 1} ~ ${next.minTimes - 1}`, ids: [cur.id, next.id] });
        }
      }

      for (let i = 0; i < sorted.length - 1; i++) {
        const cur = sorted[i];
        const next = sorted[i + 1];
        if (next.unitPrice > cur.unitPrice) {
          errors.push({ type: 'priceIncrease', message: `价格应随次数增加而降低：「${cur.tierName}」¥${cur.unitPrice} → 「${next.tierName}」¥${next.unitPrice}`, ids: [cur.id, next.id] });
        }
      }

      const unlimited = sorted.filter((t) => t.isUnlimited || t.maxTimes === null);
      if (unlimited.length > 1) {
        errors.push({ type: 'unlimitedNotLast', message: '只能有一个不限次档位', ids: unlimited.map((u) => u.id) });
      }
      if (unlimited.length === 1 && sorted[sorted.length - 1].id !== unlimited[0].id) {
        errors.push({ type: 'unlimitedNotLast', message: '不限次档位必须放在最后', ids: [unlimited[0].id] });
      }

      return errors;
    },

    updatePricingTier: (id, tier) => {
      const state = get();
      const proposed = state.pricingTiers.map((t) => t.id === id ? { ...t, ...tier } : t);
      const errors = state.validatePricingTiers(proposed);
      if (errors.length > 0) return { ok: false, errors };
      set((s) => {
        const next = { ...s, pricingTiers: s.pricingTiers.map((t) => t.id === id ? { ...t, ...tier } : t).sort((a, b) => a.minTimes - b.minTimes) };
        const monthKeys = [...new Set(next.swapRecords.map((r) => r.monthKey))];
        const bills: Bill[] = [];
        const calc = (times: number) => {
          const sortedT = [...next.pricingTiers].sort((a, b) => a.minTimes - b.minTimes);
          const res: Bill['tierDetails'] = [];
          let rem = times, tot = 0;
          for (const tl of sortedT) {
            if (rem <= 0) break;
            const tm = tl.maxTimes ?? Infinity;
            const cap = tm - tl.minTimes + 1;
            const tt = Math.min(rem, cap);
            const sub = tt * tl.unitPrice;
            res.push({ tierName: tl.tierName, times: tt, unitPrice: tl.unitPrice, subtotal: sub });
            tot += sub; rem -= tt;
          }
          return { total: tot, tiers: res };
        };
        for (const owner of next.owners) {
          for (const monthKey of monthKeys) {
            const records = next.swapRecords.filter((r) => r.ownerId === owner.id && r.monthKey === monthKey);
            if (records.length === 0) continue;
            const existing = s.bills.find((b) => b.ownerId === owner.id && b.monthKey === monthKey);
            const { total, tiers } = calc(records.length);
            bills.push({
              id: existing?.id || ('b' + owner.id + monthKey),
              ownerId: owner.id, ownerName: owner.name, ownerPhone: owner.phone,
              monthKey, totalTimes: records.length, tierDetails: tiers, totalAmount: total,
              status: existing?.status || 'unpaid',
              createdAt: existing?.createdAt || dayjs(monthKey + '-28').format('YYYY-MM-DD HH:mm:ss'),
              paidAt: existing?.paidAt
            });
          }
        }
        const finalNext = { ...next, bills };
        savePersisted(finalNext);
        return finalNext;
      });
      return { ok: true };
    },

    addPricingTier: (tier) => {
      const state = get();
      const withNew: PricingTier[] = [...state.pricingTiers, { ...tier, id: 't_tmp_' + Date.now() }];
      const errors = state.validatePricingTiers(withNew);
      if (errors.length > 0) return { ok: false, errors };
      set((s) => {
        const next = { ...s, pricingTiers: [...s.pricingTiers, { ...tier, id: 't' + Date.now() }].sort((a, b) => a.minTimes - b.minTimes) };
        const monthKeys = [...new Set(next.swapRecords.map((r) => r.monthKey))];
        const bills: Bill[] = [];
        const calc = (times: number) => {
          const sortedT = [...next.pricingTiers].sort((a, b) => a.minTimes - b.minTimes);
          const res: Bill['tierDetails'] = [];
          let rem = times, tot = 0;
          for (const tl of sortedT) {
            if (rem <= 0) break;
            const tm = tl.maxTimes ?? Infinity;
            const cap = tm - tl.minTimes + 1;
            const tt = Math.min(rem, cap);
            const sub = tt * tl.unitPrice;
            res.push({ tierName: tl.tierName, times: tt, unitPrice: tl.unitPrice, subtotal: sub });
            tot += sub; rem -= tt;
          }
          return { total: tot, tiers: res };
        };
        for (const owner of next.owners) {
          for (const monthKey of monthKeys) {
            const records = next.swapRecords.filter((r) => r.ownerId === owner.id && r.monthKey === monthKey);
            if (records.length === 0) continue;
            const existing = s.bills.find((b) => b.ownerId === owner.id && b.monthKey === monthKey);
            const { total, tiers } = calc(records.length);
            bills.push({
              id: existing?.id || ('b' + owner.id + monthKey),
              ownerId: owner.id, ownerName: owner.name, ownerPhone: owner.phone,
              monthKey, totalTimes: records.length, tierDetails: tiers, totalAmount: total,
              status: existing?.status || 'unpaid',
              createdAt: existing?.createdAt || dayjs(monthKey + '-28').format('YYYY-MM-DD HH:mm:ss'),
              paidAt: existing?.paidAt
            });
          }
        }
        const finalNext = { ...next, bills };
        savePersisted(finalNext);
        return finalNext;
      });
      return { ok: true };
    },

    deletePricingTier: (id) => {
      const state = get();
      const afterDelete = state.pricingTiers.filter((t) => t.id !== id);
      const errors = state.validatePricingTiers(afterDelete);
      if (errors.length > 0) return { ok: false, errors };
      set((s) => {
        const next = { ...s, pricingTiers: s.pricingTiers.filter((t) => t.id !== id) };
        const monthKeys = [...new Set(next.swapRecords.map((r) => r.monthKey))];
        const bills: Bill[] = [];
        const calc = (times: number) => {
          const sortedT = [...next.pricingTiers].sort((a, b) => a.minTimes - b.minTimes);
          const res: Bill['tierDetails'] = [];
          let rem = times, tot = 0;
          for (const tl of sortedT) {
            if (rem <= 0) break;
            const tm = tl.maxTimes ?? Infinity;
            const cap = tm - tl.minTimes + 1;
            const tt = Math.min(rem, cap);
            const sub = tt * tl.unitPrice;
            res.push({ tierName: tl.tierName, times: tt, unitPrice: tl.unitPrice, subtotal: sub });
            tot += sub; rem -= tt;
          }
          return { total: tot, tiers: res };
        };
        for (const owner of next.owners) {
          for (const monthKey of monthKeys) {
            const records = next.swapRecords.filter((r) => r.ownerId === owner.id && r.monthKey === monthKey);
            if (records.length === 0) continue;
            const existing = s.bills.find((b) => b.ownerId === owner.id && b.monthKey === monthKey);
            const { total, tiers } = calc(records.length);
            bills.push({
              id: existing?.id || ('b' + owner.id + monthKey),
              ownerId: owner.id, ownerName: owner.name, ownerPhone: owner.phone,
              monthKey, totalTimes: records.length, tierDetails: tiers, totalAmount: total,
              status: existing?.status || 'unpaid',
              createdAt: existing?.createdAt || dayjs(monthKey + '-28').format('YYYY-MM-DD HH:mm:ss'),
              paidAt: existing?.paidAt
            });
          }
        }
        const finalNext = { ...next, bills };
        savePersisted(finalNext);
        return finalNext;
      });
      return { ok: true };
    },

    addSwapRecord: (record) => set((state) => {
      const newRecord: SwapRecord = { ...record, id: 'r' + Date.now(), monthKey: dayjs(record.swapDate).format('YYYY-MM') };
      const next = { ...state, swapRecords: [...state.swapRecords, newRecord] };
      savePersisted(next);
      return next;
    }),

    getMonthlySwapCount: (ownerId, monthKey) =>
      get().swapRecords.filter((r) => r.ownerId === ownerId && r.monthKey === monthKey).length,

    getSwapRecordsByOwnerAndMonth: (ownerId, monthKey) =>
      get().swapRecords.filter((r) => r.ownerId === ownerId && r.monthKey === monthKey),

    generateBill: (ownerId, monthKey) => {
      const { owners, swapRecords, calculateTieredPrice, bills: curBills } = get();
      const owner = owners.find((o) => o.id === ownerId);
      if (!owner) throw new Error('车主不存在');
      const monthlyRecords = swapRecords.filter((r) => r.ownerId === ownerId && r.monthKey === monthKey);
      const totalTimes = monthlyRecords.length;
      const { total, tiers } = calculateTieredPrice(totalTimes);
      const existing = curBills.find((b) => b.ownerId === ownerId && b.monthKey === monthKey);
      const bill: Bill = {
        id: existing?.id || ('b' + Date.now()),
        ownerId, ownerName: owner.name, ownerPhone: owner.phone,
        monthKey, totalTimes, tierDetails: tiers, totalAmount: total,
        status: existing?.status || 'unpaid',
        createdAt: existing?.createdAt || dayjs().format('YYYY-MM-DD HH:mm:ss'),
        paidAt: existing?.paidAt
      };
      set((state) => {
        const filtered = state.bills.filter((b) => !(b.ownerId === ownerId && b.monthKey === monthKey));
        const next = { ...state, bills: [...filtered, bill] };
        savePersisted(next);
        return next;
      });
      return bill;
    },

    regenerateAllBills: () => {
      const { owners, swapRecords, calculateTieredPrice, bills: curBills } = get();
      const monthKeys = [...new Set(swapRecords.map((r) => r.monthKey))];
      const bills: Bill[] = [];
      for (const owner of owners) {
        for (const monthKey of monthKeys) {
          const records = swapRecords.filter((r) => r.ownerId === owner.id && r.monthKey === monthKey);
          if (records.length === 0) continue;
          const existing = curBills.find((b) => b.ownerId === owner.id && b.monthKey === monthKey);
          const { total, tiers } = calculateTieredPrice(records.length);
          bills.push({
            id: existing?.id || ('b' + owner.id + monthKey),
            ownerId: owner.id, ownerName: owner.name, ownerPhone: owner.phone,
            monthKey, totalTimes: records.length, tierDetails: tiers, totalAmount: total,
            status: existing?.status || 'unpaid',
            createdAt: existing?.createdAt || dayjs(monthKey + '-28').format('YYYY-MM-DD HH:mm:ss'),
            paidAt: existing?.paidAt
          });
        }
      }
      set((state) => { const next = { ...state, bills }; savePersisted(next); return next; });
    },

    payBill: (id) => set((state) => {
      const next = { ...state, bills: state.bills.map((b) => (b.id === id ? { ...b, status: 'paid' as const, paidAt: dayjs().format('YYYY-MM-DD HH:mm:ss') } : b)) };
      savePersisted(next);
      return next;
    }),

    calculateTieredPrice: (times) => {
      const tiers = get().pricingTiers.sort((a, b) => a.minTimes - b.minTimes);
      const result: { tierName: string; times: number; unitPrice: number; subtotal: number }[] = [];
      let remaining = times; let total = 0;
      for (const tier of tiers) {
        if (remaining <= 0) break;
        const tierMax = tier.maxTimes ?? Infinity;
        const tierCapacity = tierMax - tier.minTimes + 1;
        const timesInTier = Math.min(remaining, tierCapacity);
        const subtotal = timesInTier * tier.unitPrice;
        result.push({ tierName: tier.tierName, times: timesInTier, unitPrice: tier.unitPrice, subtotal });
        total += subtotal; remaining -= timesInTier;
      }
      return { total, tiers: result };
    },

    getNextTierInfo: (currentTimes) => {
      const tiers = get().pricingTiers.sort((a, b) => a.minTimes - b.minTimes);
      if (tiers.length === 0) return null;
      let currentTier: PricingTier | null = null;
      for (const tier of tiers) {
        const tierMax = tier.maxTimes ?? Infinity;
        if (currentTimes >= tier.minTimes && currentTimes <= tierMax) { currentTier = tier; break; }
      }
      if (!currentTier && currentTimes === 0) currentTier = tiers[0];
      const currentIndex = tiers.findIndex((t) => t.id === currentTier?.id);
      const nextTier = currentIndex >= 0 && currentIndex < tiers.length - 1 ? tiers[currentIndex + 1] : null;
      let remainingToNext = 0;
      if (nextTier && currentTier) remainingToNext = nextTier.minTimes - currentTimes;
      return { currentTier, nextTier, remainingToNext };
    },

    resetToMockData: () => {
      const mock = getInitialMockState();
      const monthKeys = [...new Set(mock.swapRecords.map((r) => r.monthKey))];
      const bills: Bill[] = [];
      for (const owner of mock.owners) {
        for (const monthKey of monthKeys) {
          const records = mock.swapRecords.filter((r) => r.ownerId === owner.id && r.monthKey === monthKey);
          if (records.length === 0) continue;
          const sorted = [...mock.pricingTiers].sort((a, b) => a.minTimes - b.minTimes);
          const res: Bill['tierDetails'] = [];
          let rem = records.length, tot = 0;
          for (const tl of sorted) {
            if (rem <= 0) break;
            const tm = tl.maxTimes ?? Infinity;
            const cap = tm - tl.minTimes + 1;
            const tt = Math.min(rem, cap);
            const sub = tt * tl.unitPrice;
            res.push({ tierName: tl.tierName, times: tt, unitPrice: tl.unitPrice, subtotal: sub });
            tot += sub; rem -= tt;
          }
          bills.push({
            id: 'b' + owner.id + monthKey,
            ownerId: owner.id, ownerName: owner.name, ownerPhone: owner.phone,
            monthKey, totalTimes: records.length, tierDetails: res, totalAmount: tot,
            status: 'unpaid', createdAt: dayjs(monthKey + '-28').format('YYYY-MM-DD HH:mm:ss')
          });
        }
      }
      const next: PersistedState = { ...mock, recallNotices: [], recallTasks: [], bills };
      if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
      set(next as AppState);
      savePersisted(next);
    }
  };
});
