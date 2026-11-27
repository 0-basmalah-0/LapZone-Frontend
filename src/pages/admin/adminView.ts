import { formatMoney, humanize } from '@/utils/format';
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

const STAT_LABELS: Record<string, string> = {
  totalrevenue: 'Total revenue',
  revenue: 'Revenue',
  monthlyrevenue: 'Monthly revenue',
  revenuethismonth: 'Revenue this month',
  dailyrevenue: 'Daily revenue',
  todayrevenue: "Today's revenue",
  totalsales: 'Total sales',
  salesamount: 'Sales amount',
  averageordervalue: 'Average order value',
  avgordervalue: 'Average order value',
  aov: 'Average order value',
  totalorders: 'Total orders',
  orderscount: 'Total orders',
  ordercount: 'Total orders',
  pendingorders: 'Pending orders',
  pendingorderscount: 'Pending orders',
  confirmedorders: 'Confirmed orders',
  packedorders: 'Packed orders',
  shippedorders: 'Shipped orders',
  deliveredorders: 'Delivered orders',
  cancelledorders: 'Cancelled orders',
  canceledorders: 'Cancelled orders',
  totalproducts: 'Total products',
  productscount: 'Total products',
  productcount: 'Total products',
  lowstockcount: 'Low-stock products',
  lowstockproducts: 'Low-stock products',
  lowstockproductscount: 'Low-stock products',
  outofstockcount: 'Out-of-stock products',
  outofstockproducts: 'Out-of-stock products',
  totalcustomers: 'Total customers',
  customerscount: 'Total customers',
  customercount: 'Total customers',
  totalusers: 'Total customers',
  totalbrands: 'Total brands',
  brandscount: 'Total brands',
  totalcategories: 'Total categories',
  categoriescount: 'Total categories',
  activecoupons: 'Active coupons',
  totalcoupons: 'Total coupons',
};

function isCurrencyStat(key: string): boolean {
  const lower = key.toLowerCase();
  if (/(count|qty|quantity|orders|products|customers|users|items|stock|brands|categories|coupons|reviews|rate|percent|percentage|ratio)/.test(lower)
    && !/(revenue|amount|value|income|profit|earnings|spend|refund)/.test(lower)) {
    return false;
  }
  return /(revenue|amount|income|profit|earnings|avgordervalue|averageordervalue|ordervalue|aov|subtotal|totalspend|refundedamount)/.test(lower)
    || (lower.includes('sales') && !lower.includes('count'));
}

function formatStatLabel(key: string): string {
  const normalized = key.replace(/[^a-z0-9]/gi, '').toLowerCase();
  return STAT_LABELS[normalized] ?? humanize(key);
}

function formatStatValue(key: string, value: number | string | boolean): string {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '—';
    if (isCurrencyStat(key)) return formatMoney(value);
    return value.toLocaleString('en-EG');
  }
  return value;
}

export function statCards(data: unknown): { label: string; value: string }[] {
  const record = asRecord(data);
  if (!record) return [];
  return Object.entries(record).flatMap(([key, value]) => {
    if (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean') {
      return [{ label: formatStatLabel(key), value: formatStatValue(key, value) }];
    }
    return [];
  });
}
