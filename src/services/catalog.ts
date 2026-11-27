import type { Brand, Category, LegalDocument, ProductDetail, ProductPage, ProductQuery, ReviewPage } from '@/types/models';
import { parseBrand, parseCategory, parseLegal, parseProductDetail, parseProductPage, parseReviews } from '@/utils/parse';
import { api } from './http';

export async function getProducts(query: ProductQuery = {}): Promise<ProductPage> {
  const data = await api<unknown>('/api/Products', {
    query: {
      search: query.search,
      categoryId: query.categoryId,
      brandId: query.brandId,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      inStock: query.inStock,
      sortBy: query.sortBy,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 12,
    },
  });
  return parseProductPage(data);
}

export async function getProduct(id: number): Promise<ProductDetail> {
  const data = await api<unknown>(`/api/Products/${id}`);
  const product = parseProductDetail(data);
  if (!product) throw new Error('The product response did not match the expected shape.');
  return product;
}

export async function getProductImages(productId: number) {
  const data = await api<unknown>(`/api/products/${productId}/images`);
  const detail = parseProductDetail({ productId, productName: 'x', images: data });
  return detail?.images ?? [];
}

export async function getCategories(): Promise<Category[]> {
  const data = await api<unknown>('/api/Categories');
  const list = Array.isArray(data) ? data : [];
  return list.map(parseCategory).filter((item): item is Category => !!item);
}

export async function getBrands(): Promise<Brand[]> {
  const data = await api<unknown>('/api/Brands');
  const list = Array.isArray(data) ? data : [];
  return list.map(parseBrand).filter((item): item is Brand => !!item);
}

export async function getReviews(productId: number): Promise<ReviewPage> {
  const data = await api<unknown>(`/api/products/${productId}/reviews`);
  return parseReviews(data);
}

export async function createReview(productId: number, rating: number, reviewText: string): Promise<void> {
  await api(`/api/products/${productId}/reviews`, {
    method: 'POST',
    auth: true,
    body: { rating, reviewText: reviewText || null },
  });
}

export async function getLegalDocuments(): Promise<LegalDocument[]> {
  const data = await api<unknown>('/api/legal');
  const list = Array.isArray(data) ? data : [];
  return list.map(parseLegal).filter((item): item is LegalDocument => !!item);
}

export async function getLegalDocument(slug: string): Promise<LegalDocument> {
  const data = await api<unknown>(`/api/legal/${encodeURIComponent(slug)}`);
  const doc = parseLegal(data);
  if (!doc) throw new Error('The legal document response did not match the expected shape.');
  return doc;
}

let metaCache: Promise<{ categories: Category[]; brands: Brand[] }> | null = null;

export function invalidateCatalogMeta(): void {
  metaCache = null;
}

export function loadCatalogMeta(force = false): Promise<{ categories: Category[]; brands: Brand[] }> {
  if (force) metaCache = null;
  if (!metaCache) {
    const request = Promise.all([getCategories(), getBrands()])
      .then(([categories, brands]) => ({ categories, brands }))
      .catch((error) => {
        if (metaCache === request) metaCache = null;
        throw error;
      });
    metaCache = request;
  }
  return metaCache;
}
