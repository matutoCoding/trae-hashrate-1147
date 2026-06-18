export interface BatteryBatch {
  id: string;
  batchNo: string;
  manufacturer: string;
  productionDate: string;
  expiryDate: string;
  quantity: number;
  status: 'normal' | 'warning' | 'recalled';
  remark?: string;
  createdAt: string;
}

export interface BatteryFlow {
  id: string;
  batchNo: string;
  type: 'station' | 'owner';
  targetId: string;
  targetName: string;
  targetPhone?: string;
  quantity: number;
  flowDate: string;
  operator: string;
  remark?: string;
}

export interface RecallNotice {
  id: string;
  batchNo: string;
  title: string;
  content: string;
  targets: string[];
  status: 'draft' | 'sent' | 'completed';
  createdAt: string;
  sentAt?: string;
  recallTaskId?: string;
}

export type StationRecallStatus = 'pending' | 'notified' | 'recycled';
export type OwnerRecallStatus = 'pending' | 'notified' | 'processed';

export interface StationRecallItem {
  stationId: string;
  stationName: string;
  address: string;
  phone: string;
  quantity: number;
  status: StationRecallStatus;
  notifiedAt?: string;
  recycledAt?: string;
}

export interface OwnerRecallItem {
  ownerId: string;
  ownerName: string;
  phone: string;
  flowDate: string;
  flowId: string;
  status: OwnerRecallStatus;
  notifiedAt?: string;
  processedAt?: string;
}

export interface RecallTask {
  id: string;
  batchNo: string;
  manufacturer: string;
  remark?: string;
  createdAt: string;
  stations: StationRecallItem[];
  owners: OwnerRecallItem[];
  overallStatus: 'pending' | 'processing' | 'completed';
  completedAt?: string;
}

export interface PricingTier {
  id: string;
  tierName: string;
  minTimes: number;
  maxTimes: number | null;
  unitPrice: number;
  isUnlimited?: boolean;
}

export interface SwapRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  stationId: string;
  stationName: string;
  batteryBatchNo: string;
  swapDate: string;
  monthKey: string;
}

export interface Bill {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  monthKey: string;
  totalTimes: number;
  tierDetails: { tierName: string; times: number; unitPrice: number; subtotal: number }[];
  totalAmount: number;
  status: 'unpaid' | 'paid' | 'pending';
  createdAt: string;
  paidAt?: string;
}

export interface Station {
  id: string;
  name: string;
  address: string;
  phone: string;
}

export interface Owner {
  id: string;
  name: string;
  phone: string;
  carPlate: string;
}

export interface TierValidationError {
  type: 'overlap' | 'gap' | 'notStartFromOne' | 'priceIncrease' | 'unlimitedNotLast';
  message: string;
  ids?: string[];
}
