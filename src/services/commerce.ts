import type { Address, Order, PaymentInfo, PaymentMethod, Profile, ShippingMethod } from '@/types/models';
import {
  findOrderId,
  parseAddresses,
  parseCart,
  parseOrder,
  parseOrders,
  parsePayment,
  parseProfile,
} from '@/utils/parse';
import { api } from './http';

export async function login(email: string, password: string): Promise<unknown> {
  return api('/api/Auth/login', { method: 'POST', body: { email, password } });
}

export async function register(body: {
  fullName: string;
  email: string;
  password: string;
  phone?: string | null;
  address?: string | null;
}): Promise<unknown> {
  return api('/api/Auth/register', { method: 'POST', body });
}

export async function logout(): Promise<void> {
  await api('/api/Auth/logout', { method: 'POST', auth: true });
}

export async function forgotPassword(email: string): Promise<unknown> {
  return api('/api/Auth/forgot-password', { method: 'POST', body: { email } });
}

export async function resetPassword(email: string, token: string, newPassword: string): Promise<unknown> {
  return api('/api/Auth/reset-password', { method: 'POST', body: { email, token, newPassword } });
}

export function tokenFromAuthResponse(data: unknown): string | null {
  if (typeof data === 'string' && data.split('.').length >= 3) return data;
  if (!data || typeof data !== 'object') return null;
  const record = data as Record<string, unknown>;
  for (const key of ['token', 'accessToken', 'jwt', 'access_token']) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}

export async function getCart() {
  const data = await api<unknown>('/api/Carts', { auth: true });
  return parseCart(data);
}

export async function addCartItem(productId: number, quantity: number, productVariantId?: number | null): Promise<void> {
  await api('/api/Carts/items', {
    method: 'POST',
    auth: true,
    query: { productId, quantity, productVariantId: productVariantId || undefined },
  });
}

export async function updateCartItem(cartItemId: number, quantity: number): Promise<void> {
  await api(`/api/Carts/items/${cartItemId}`, {
    method: 'PUT',
    auth: true,
    query: { quantity },
  });
}

export async function removeCartItem(cartItemId: number): Promise<void> {
  await api(`/api/Carts/items/${cartItemId}`, { method: 'DELETE', auth: true });
}

export async function clearCart(): Promise<void> {
  await api('/api/Carts/clear', { method: 'DELETE', auth: true });
}

export async function getProfile(): Promise<Profile> {
  const data = await api<unknown>('/api/Account/profile', { auth: true });
  const profile = parseProfile(data);
  if (!profile) throw new Error('The profile response did not match the expected shape.');
  return profile;
}

export async function updateProfile(body: { fullName: string; phone?: string | null; address?: string | null }): Promise<void> {
  await api('/api/Account/profile', { method: 'PUT', auth: true, body });
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await api('/api/Account/change-password', {
    method: 'PUT',
    auth: true,
    body: { currentPassword, newPassword },
  });
}

export async function getAddresses(): Promise<Address[]> {
  const data = await api<unknown>('/api/Account/addresses', { auth: true });
  return parseAddresses(data);
}

export async function createAddress(body: Omit<Address, 'id'>): Promise<void> {
  await api('/api/Account/addresses', { method: 'POST', auth: true, body: toAddressBody(body) });
}

export async function updateAddress(id: number, body: Omit<Address, 'id'>): Promise<void> {
  await api(`/api/Account/addresses/${id}`, { method: 'PUT', auth: true, body: toAddressBody(body) });
}

export async function deleteAddress(id: number): Promise<void> {
  await api(`/api/Account/addresses/${id}`, { method: 'DELETE', auth: true });
}

export async function setDefaultAddress(id: number): Promise<void> {
  await api(`/api/Account/addresses/${id}/default`, { method: 'PUT', auth: true });
}

function toAddressBody(body: Omit<Address, 'id'>) {
  return {
    recipientName: body.recipientName,
    phone: body.phone,
    addressLine: body.addressLine,
    city: body.city,
    isDefault: body.isDefault,
  };
}

export async function checkout(body: {
  addressID: number;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  couponCode?: string | null;
}): Promise<{ orderId: number | null; raw: unknown }> {
  const raw = await api<unknown>('/api/Orders/checkout', {
    method: 'POST',
    auth: true,
    body: {
      addressID: body.addressID,
      shippingMethod: body.shippingMethod,
      paymentMethod: body.paymentMethod,
      couponCode: body.couponCode || null,
    },
  });
  return { orderId: findOrderId(raw), raw };
}

export async function getMyOrders(): Promise<Order[]> {
  const data = await api<unknown>('/api/Orders/my-orders', { auth: true });
  return parseOrders(data);
}

export async function getOrder(id: number): Promise<Order> {
  const data = await api<unknown>(`/api/Orders/${id}`, { auth: true });
  const order = parseOrder(data);
  if (!order) throw new Error('The order response did not match the expected shape.');
  return order;
}

export async function cancelOrder(id: number): Promise<void> {
  await api(`/api/orders/${id}/cancel`, { method: 'POST', auth: true });
}

export async function getInvoiceDetails(id: number): Promise<unknown> {
  return api(`/api/orders/${id}/invoice/details`, { auth: true });
}

export async function downloadInvoicePdf(id: number): Promise<Blob> {
  const token = (await import('@/utils/session')).getToken();
  const response = await fetch(`${(await import('./http')).API_BASE_URL}/api/orders/${id}/invoice/pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Invoice download failed (${response.status}).`);
  }
  return response.blob();
}

export async function getPayment(orderId: number): Promise<PaymentInfo | null> {
  const data = await api<unknown>(`/api/Payments/order/${orderId}`, { auth: true });
  return parsePayment(data);
}

export async function confirmMockPayment(orderId: number, transactionID: string, status: 'Paid' | 'Failed'): Promise<unknown> {
  return api('/api/Payments/mock-confirm', {
    method: 'POST',
    auth: true,
    body: { orderId, transactionID, status },
  });
}
