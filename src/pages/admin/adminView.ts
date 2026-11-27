import { asRecord, listFrom, num, parseProduct, text } from '@/utils/parse';

export function createdProductId(data: unknown): number | null {
  const direct = parseProduct(data);
  if (direct) return direct.productId;
  const record = asRecord(data);
  if (!record) return null;
  const nested = parseProduct(record.product) ?? parseProduct(record.data);
  if (nested) return nested.productId;
  const id = num(record.productId) || num(record.id);
  return id || null;
}

export function historyEntries(data: unknown): { id: string; title: string; detail: string }[] {
  const list = Array.isArray(data) ? data : listFrom(data, ['history', 'items', 'data', 'stockHistories']);
  return list.map((item, index) => {
    const record = asRecord(item);
    if (!record) return { id: String(index), title: `Entry ${index + 1}`, detail: String(item) };
    const title = text(record.status) ?? text(record.orderStatus) ?? text(record.newStatus) ?? text(record.action) ?? `Entry ${index + 1}`;
    const when = text(record.changedAt) ?? text(record.createdAt) ?? text(record.date) ?? text(record.adjustedAt);
    const extra = text(record.note) ?? text(record.reason) ?? text(record.comment);
    const change = record.quantityChange ?? record.change;
    const changeText = change === undefined || change === null ? null : `Change ${String(change)}`;
    return {
      id: String(record.id ?? record.historyId ?? index),
      title,
      detail: [when, extra, changeText].filter(Boolean).join(' · '),
    };
  });
}

export interface CouponRow {
  couponId: number;
  code: string;
  discountType: 'Percentage' | 'Fixed';
  discountValue: number;
  minimumOrderAmount: number;
  startDate: string | null;
  expiryDate: string | null;
  usageLimit: number | null;
  isActive: boolean;
}

export function parseCoupons(data: unknown): CouponRow[] {
  const list = Array.isArray(data) ? data : listFrom(data, ['coupons', 'items', 'data']);
  return list.flatMap((item) => {
    const record = asRecord(item);
    if (!record) return [];
    const couponId = num(record.couponId) || num(record.couponID) || num(record.id);
    const code = text(record.code);
    if (!couponId || !code) return [];
    return [{
      couponId,
      code,
      discountType: text(record.discountType) === 'Fixed' ? 'Fixed' : 'Percentage',
      discountValue: num(record.discountValue),
      minimumOrderAmount: num(record.minimumOrderAmount),
      startDate: text(record.startDate),
      expiryDate: text(record.expiryDate),
      usageLimit: record.usageLimit === undefined || record.usageLimit === null || record.usageLimit === '' ? null : num(record.usageLimit),
      isActive: record.isActive !== false,
    }];
  });
}

export function pageCount(data: unknown, itemCount: number, pageSize: number): number {
  const record = asRecord(data);
  if (!record) return Math.max(1, Math.ceil(itemCount / pageSize));
  const totalPages = num(record.totalPages);
  if (totalPages > 0) return totalPages;
  const total = num(record.totalCount) || num(record.total) || itemCount;
  return Math.max(1, Math.ceil(total / pageSize));
}

export const ORDER_STATUSES = ['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'] as const;

export function statCards(data: unknown): { label: string; value: string }[] {
  const record = asRecord(data);
  if (!record) return [];
  return Object.entries(record).flatMap(([key, value]) => {
    if (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean') {
      return [{ label: key.replace(/([a-z])([A-Z])/g, '$1 $2'), value: String(value) }];
    }
    return [];
  });
}
