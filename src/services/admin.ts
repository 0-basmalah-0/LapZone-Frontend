import { api } from './http';

export async function getDashboard(): Promise<unknown> {
  return api('/api/admin/dashboard', { auth: true });
}

export async function getAdminProducts(search: string, page: number, pageSize = 10): Promise<unknown> {
  return api('/api/admin/products', { auth: true, query: { search: search || undefined, page, pageSize } });
}

export async function getAdminProduct(id: number): Promise<unknown> {
  return api(`/api/admin/products/${id}`, { auth: true });
}

export interface ProductInput {
  productName: string;
  model?: string | null;
  price: number;
  stockQuantity: number;
  processor?: string | null;
  ram?: string | null;
  storage?: string | null;
  graphicsCard?: string | null;
  brandId: number;
  categoryId: number;
}

export async function createProduct(body: ProductInput): Promise<unknown> {
  return api('/api/admin/products', { method: 'POST', auth: true, body });
}

export async function updateProduct(id: number, body: ProductInput): Promise<unknown> {
  return api(`/api/admin/products/${id}`, { method: 'PUT', auth: true, body });
}

export async function deleteProduct(id: number): Promise<void> {
  await api(`/api/admin/products/${id}`, { method: 'DELETE', auth: true });
}

export async function uploadProductImage(productId: number, file: File, isMain: boolean): Promise<unknown> {
  const form = new FormData();
  form.append('file', file);
  return api(`/api/admin/products/${productId}/images`, {
    method: 'POST',
    auth: true,
    query: { isMain },
    formData: form,
  });
}

export async function uploadProductImages(productId: number, files: File[], setFirstAsMain: boolean): Promise<unknown> {
  const form = new FormData();
  for (const file of files) form.append('files', file);
  return api(`/api/admin/products/${productId}/images/multiple`, {
    method: 'POST',
    auth: true,
    query: { setFirstAsMain },
    formData: form,
  });
}

export async function setMainImage(productId: number, imageId: number): Promise<void> {
  await api(`/api/admin/products/${productId}/images/${imageId}/main`, { method: 'PUT', auth: true });
}

export interface VariantInput {
  size?: string | null;
  color?: string | null;
  price: number;
  stockQuantity: number;
}

export async function getProductVariants(productId: number): Promise<unknown> {
  return api(`/api/admin/products/${productId}/variants`, { auth: true });
}

export async function createVariant(productId: number, body: VariantInput): Promise<unknown> {
  return api(`/api/admin/products/${productId}/variants`, { method: 'POST', auth: true, body });
}

export async function updateVariant(productId: number, variantId: number, body: VariantInput): Promise<unknown> {
  return api(`/api/admin/products/${productId}/variants/${variantId}`, { method: 'PUT', auth: true, body });
}

export async function deleteVariant(productId: number, variantId: number): Promise<void> {
  await api(`/api/admin/products/${productId}/variants/${variantId}`, { method: 'DELETE', auth: true });
}

export async function getVariantStockHistory(variantId: number): Promise<unknown> {
  return api(`/api/admin/variants/${variantId}/stock-history`, { auth: true });
}

export async function adjustVariantStock(variantId: number, quantityChange: number, reason: string): Promise<void> {
  await api(`/api/admin/variants/${variantId}/adjust-stock`, {
    method: 'POST',
    auth: true,
    body: { quantityChange, reason },
  });
}

export async function getAdminOrders(status: string, page: number, pageSize = 10): Promise<unknown> {
  return api('/api/admin/orders', { auth: true, query: { status: status || undefined, page, pageSize } });
}

export async function updateOrderStatus(id: number, status: string): Promise<void> {
  await api(`/api/admin/orders/${id}/status`, { method: 'PUT', auth: true, body: status });
}

export async function getOrderHistory(id: number): Promise<unknown> {
  return api(`/api/admin/orders/${id}/history`, { auth: true });
}

export async function confirmRefund(orderId: number, externalRefundReference: string, reason: string): Promise<void> {
  await api(`/api/admin/orders/${orderId}/confirm-refund`, {
    method: 'POST',
    auth: true,
    body: { externalRefundReference, reason },
  });
}

export async function getAdminBrands(): Promise<unknown> {
  return api('/api/admin/brands', { auth: true });
}

export async function createBrand(brandName: string): Promise<unknown> {
  return api('/api/admin/brands', { method: 'POST', auth: true, body: { brandName } });
}

export async function updateBrand(id: number, brandName: string): Promise<unknown> {
  return api(`/api/admin/brands/${id}`, { method: 'PUT', auth: true, body: { brandId: id, brandName } });
}

export async function deleteBrand(id: number): Promise<void> {
  await api(`/api/admin/brands/${id}`, { method: 'DELETE', auth: true });
}

export async function getAdminCategories(): Promise<unknown> {
  return api('/api/admin/categories', { auth: true });
}

export async function createCategory(categoryName: string, parentCategoryID?: number | null): Promise<unknown> {
  return api('/api/admin/categories', {
    method: 'POST',
    auth: true,
    body: { categoryName, parentCategoryID: parentCategoryID || null },
  });
}

export async function createSubcategory(parentId: number, categoryName: string): Promise<unknown> {
  return api(`/api/admin/categories/${parentId}/subcategories`, {
    method: 'POST',
    auth: true,
    body: categoryName,
  });
}

export async function updateCategory(id: number, categoryName: string, parentCategoryID?: number | null): Promise<unknown> {
  return api(`/api/admin/categories/${id}`, {
    method: 'PUT',
    auth: true,
    body: { categoryId: id, categoryName, parentCategoryID: parentCategoryID || null },
  });
}

export async function deleteCategory(id: number): Promise<void> {
  await api(`/api/admin/categories/${id}`, { method: 'DELETE', auth: true });
}

export interface CouponInput {
  code: string;
  discountType: 'Percentage' | 'Fixed';
  discountValue: number;
  minimumOrderAmount?: number;
  startDate?: string;
  expiryDate?: string;
  usageLimit?: number | null;
  isActive?: boolean;
}

export async function getCoupons(): Promise<unknown> {
  return api('/api/admin/coupons', { auth: true });
}

export async function createCoupon(body: CouponInput): Promise<unknown> {
  return api('/api/admin/coupons', { method: 'POST', auth: true, body });
}

export async function updateCoupon(id: number, body: CouponInput): Promise<unknown> {
  return api(`/api/admin/coupons/${id}`, { method: 'PUT', auth: true, body });
}

export async function deleteCoupon(id: number): Promise<void> {
  await api(`/api/admin/coupons/${id}`, { method: 'DELETE', auth: true });
}

export async function getLowStock(): Promise<unknown> {
  return api('/api/admin/stock/low-stock', { auth: true });
}

export async function getStockHistory(productId: number): Promise<unknown> {
  return api(`/api/admin/stock/${productId}/history`, { auth: true });
}

export async function adjustStock(productId: number, quantityChange: number, reason: string): Promise<void> {
  await api(`/api/admin/stock/${productId}/adjust`, {
    method: 'POST',
    auth: true,
    body: { quantityChange, reason },
  });
}

export async function setLowStockThreshold(productId: number, lowStockThreshold: number): Promise<void> {
  await api(`/api/admin/stock/${productId}/threshold`, {
    method: 'PUT',
    auth: true,
    body: { lowStockThreshold },
  });
}
