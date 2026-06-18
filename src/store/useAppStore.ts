import { create } from 'zustand';
import dayjs from 'dayjs';
import type {
  BatteryBatch,
  BatteryFlow,
  RecallNotice,
  PricingTier,
  SwapRecord,
  Bill,
  Station,
  Owner
} from '../types';

interface AppState {
  batteryBatches: BatteryBatch[];
  batteryFlows: BatteryFlow[];
  recallNotices: RecallNotice[];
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

  updatePricingTier: (id: string, tier: Partial<PricingTier>) => void;
  addPricingTier: (tier: Omit<PricingTier, 'id'>) => void;
  deletePricingTier: (id: string) => void;

  addSwapRecord: (record: Omit<SwapRecord, 'id' | 'monthKey'>) => void;
  getMonthlySwapCount: (ownerId: string, monthKey: string) => number;

  generateBill: (ownerId: string, monthKey: string) => Bill;
  regenerateAllBills: () => void;
  payBill: (id: string) => void;

  calculateTieredPrice: (times: number) => { total: number; tiers: { tierName: string; times: number; unitPrice: number; subtotal: number }[] };
  getNextTierInfo: (currentTimes: number) => { currentTier: PricingTier | null; nextTier: PricingTier | null; remainingToNext: number } | null;
}

const mockBatches: BatteryBatch[] = [
  {
    id: '1',
    batchNo: 'BAT-2026-0601-A',
    manufacturer: '宁德时代',
    productionDate: '2026-06-01',
    expiryDate: '2031-06-01',
    quantity: 500,
    status: 'normal',
    createdAt: '2026-06-02 09:00:00'
  },
  {
    id: '2',
    batchNo: 'BAT-2026-0605-B',
    manufacturer: '比亚迪',
    productionDate: '2026-06-05',
    expiryDate: '2031-06-05',
    quantity: 300,
    status: 'warning',
    remark: '质检发现少量电池内阻偏高',
    createdAt: '2026-06-06 10:30:00'
  },
  {
    id: '3',
    batchNo: 'BAT-2026-0610-C',
    manufacturer: '宁德时代',
    productionDate: '2026-06-10',
    expiryDate: '2031-06-10',
    quantity: 400,
    status: 'normal',
    createdAt: '2026-06-11 08:15:00'
  },
  {
    id: '4',
    batchNo: 'BAT-2026-0615-D',
    manufacturer: '国轩高科',
    productionDate: '2026-06-15',
    expiryDate: '2031-06-15',
    quantity: 200,
    status: 'normal',
    createdAt: '2026-06-16 14:00:00'
  }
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

export const useAppStore = create<AppState>((set, get) => ({
  batteryBatches: mockBatches,
  batteryFlows: mockFlows,
  recallNotices: [],
  pricingTiers: mockPricingTiers,
  swapRecords: mockSwapRecords,
  bills: [],
  stations: mockStations,
  owners: mockOwners,

  addBatteryBatch: (batch) => set((state) => ({
    batteryBatches: [...state.batteryBatches, { ...batch, id: Date.now().toString(), createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss') }]
  })),

  updateBatteryBatch: (id, batch) => set((state) => ({
    batteryBatches: state.batteryBatches.map((b) => (b.id === id ? { ...b, ...batch } : b))
  })),

  deleteBatteryBatch: (id) => set((state) => ({
    batteryBatches: state.batteryBatches.filter((b) => b.id !== id)
  })),

  addBatteryFlow: (flow) => set((state) => ({
    batteryFlows: [...state.batteryFlows, { ...flow, id: 'f' + Date.now() }]
  })),

  getFlowsByBatchNo: (batchNo) => get().batteryFlows.filter((f) => f.batchNo === batchNo),

  addRecallNotice: (notice) => set((state) => ({
    recallNotices: [...state.recallNotices, { ...notice, id: 'n' + Date.now(), createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss') }]
  })),

  sendRecallNotice: (id) => set((state) => ({
    recallNotices: state.recallNotices.map((n) => (n.id === id ? { ...n, status: 'sent', sentAt: dayjs().format('YYYY-MM-DD HH:mm:ss') } : n))
  })),

  completeRecallNotice: (id) => set((state) => ({
    recallNotices: state.recallNotices.map((n) => (n.id === id ? { ...n, status: 'completed' } : n))
  })),

  updatePricingTier: (id, tier) => set((state) => ({
    pricingTiers: state.pricingTiers.map((t) => (t.id === id ? { ...t, ...tier } : t))
  })),

  addPricingTier: (tier) => set((state) => ({
    pricingTiers: [...state.pricingTiers, { ...tier, id: 't' + Date.now() }].sort((a, b) => a.minTimes - b.minTimes)
  })),

  deletePricingTier: (id) => set((state) => ({
    pricingTiers: state.pricingTiers.filter((t) => t.id !== id)
  })),

  addSwapRecord: (record) => set((state) => {
    const newRecord: SwapRecord = {
      ...record,
      id: 'r' + Date.now(),
      monthKey: dayjs(record.swapDate).format('YYYY-MM')
    };
    return { swapRecords: [...state.swapRecords, newRecord] };
  }),

  getMonthlySwapCount: (ownerId, monthKey) =>
    get().swapRecords.filter((r) => r.ownerId === ownerId && r.monthKey === monthKey).length,

  calculateTieredPrice: (times) => {
    const tiers = get().pricingTiers.sort((a, b) => a.minTimes - b.minTimes);
    const result: { tierName: string; times: number; unitPrice: number; subtotal: number }[] = [];
    let remaining = times;
    let total = 0;

    for (const tier of tiers) {
      if (remaining <= 0) break;
      const tierMax = tier.maxTimes ?? Infinity;
      const tierCapacity = tierMax - tier.minTimes + 1;
      const timesInTier = Math.min(remaining, tierCapacity);
      const subtotal = timesInTier * tier.unitPrice;
      result.push({ tierName: tier.tierName, times: timesInTier, unitPrice: tier.unitPrice, subtotal });
      total += subtotal;
      remaining -= timesInTier;
    }

    return { total, tiers: result };
  },

  getNextTierInfo: (currentTimes) => {
    const tiers = get().pricingTiers.sort((a, b) => a.minTimes - b.minTimes);
    if (tiers.length === 0) return null;

    let currentTier: PricingTier | null = null;
    for (const tier of tiers) {
      const tierMax = tier.maxTimes ?? Infinity;
      if (currentTimes >= tier.minTimes && currentTimes <= tierMax) {
        currentTier = tier;
        break;
      }
    }

    if (!currentTier && currentTimes === 0) {
      currentTier = tiers[0];
    }

    const currentIndex = tiers.findIndex((t) => t.id === currentTier?.id);
    const nextTier = currentIndex >= 0 && currentIndex < tiers.length - 1 ? tiers[currentIndex + 1] : null;

    let remainingToNext = 0;
    if (nextTier && currentTier) {
      remainingToNext = nextTier.minTimes - currentTimes;
    }

    return { currentTier, nextTier, remainingToNext };
  },

  generateBill: (ownerId, monthKey) => {
    const { owners, swapRecords, calculateTieredPrice } = get();
    const owner = owners.find((o) => o.id === ownerId);
    if (!owner) throw new Error('车主不存在');

    const monthlyRecords = swapRecords.filter((r) => r.ownerId === ownerId && r.monthKey === monthKey);
    const totalTimes = monthlyRecords.length;
    const { total, tiers } = calculateTieredPrice(totalTimes);

    const bill: Bill = {
      id: 'b' + Date.now(),
      ownerId,
      ownerName: owner.name,
      ownerPhone: owner.phone,
      monthKey,
      totalTimes,
      tierDetails: tiers,
      totalAmount: total,
      status: 'unpaid',
      createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss')
    };

    set((state) => {
      const filtered = state.bills.filter((b) => !(b.ownerId === ownerId && b.monthKey === monthKey));
      return { bills: [...filtered, bill] };
    });

    return bill;
  },

  regenerateAllBills: () => {
    const { owners, swapRecords } = get();
    const monthKeys = [...new Set(swapRecords.map((r) => r.monthKey))];
    const bills: Bill[] = [];

    for (const owner of owners) {
      for (const monthKey of monthKeys) {
        const records = swapRecords.filter((r) => r.ownerId === owner.id && r.monthKey === monthKey);
        if (records.length === 0) continue;
        const { total, tiers } = get().calculateTieredPrice(records.length);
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

    set({ bills });
  },

  payBill: (id) => set((state) => ({
    bills: state.bills.map((b) => (b.id === id ? { ...b, status: 'paid', paidAt: dayjs().format('YYYY-MM-DD HH:mm:ss') } : b))
  }))
}));
