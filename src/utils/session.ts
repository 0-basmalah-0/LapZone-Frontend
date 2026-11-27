import type { SessionUser } from '@/types/models';

const KEY = 'lapzone.auth';

export function readSession(): SessionUser | null {
  const raw = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SessionUser;
    if (!parsed?.token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeSession(session: SessionUser): void {
  const raw = JSON.stringify(session);
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
  if (session.remember) localStorage.setItem(KEY, raw);
  else sessionStorage.setItem(KEY, raw);
}

export function clearSession(): void {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
}

export function getToken(): string | null {
  return readSession()?.token ?? null;
}

export function decodeJwt(token: string): Record<string, unknown> {
  try {
    const part = token.split('.')[1];
    if (!part) return {};
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const parsed = JSON.parse(json) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function claim(payload: Record<string, unknown>, names: string[]): string {
  for (const name of names) {
    const value = payload[name];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  for (const [key, value] of Object.entries(payload)) {
    if (typeof value !== 'string' || !value.trim()) continue;
    const lower = key.toLowerCase();
    if (names.some((name) => lower.endsWith(name.toLowerCase()))) return value.trim();
  }
  return '';
}

export function userFromToken(token: string, fallback?: Partial<SessionUser>): SessionUser {
  const payload = decodeJwt(token);
  const role = claim(payload, ['role', 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role']);
  const email = claim(payload, ['email', 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress']);
  const fullName = claim(payload, [
    'fullName',
    'name',
    'unique_name',
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name',
  ]);
  return {
    token,
    remember: fallback?.remember ?? false,
    fullName: fallback?.fullName || fullName || 'Customer',
    email: fallback?.email || email,
    role: fallback?.role || role || 'Customer',
  };
}

const GUEST_CART = 'lapzone.guestCart';

export interface GuestCartItem {
  productId: number;
  productVariantId: number | null;
  quantity: number;
  name: string;
  model: string | null;
  specs: string;
  unitPrice: number;
  image: string | null;
}

export function readGuestCart(): GuestCartItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART);
    const parsed = raw ? (JSON.parse(raw) as GuestCartItem[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeGuestCart(items: GuestCartItem[]): void {
  localStorage.setItem(GUEST_CART, JSON.stringify(items));
}

const WISHLIST = 'lapzone.wishlist';
const COMPARE = 'lapzone.compare';

export function readIdList(key: 'wishlist' | 'compare'): number[] {
  try {
    const raw = localStorage.getItem(key === 'wishlist' ? WISHLIST : COMPARE);
    const parsed = raw ? (JSON.parse(raw) as number[]) : [];
    return Array.isArray(parsed) ? parsed.filter((id) => Number.isFinite(id)) : [];
  } catch {
    return [];
  }
}

export function writeIdList(key: 'wishlist' | 'compare', ids: number[]): void {
  localStorage.setItem(key === 'wishlist' ? WISHLIST : COMPARE, JSON.stringify(ids));
}
