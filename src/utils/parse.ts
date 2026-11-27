import type {
  Address,
  Brand,
  CartLine,
  Category,
  LegalDocument,
  Order,
  OrderItem,
  PaymentInfo,
  ProductDetail,
  ProductImage,
  ProductListItem,
  ProductPage,
  ProductVariant,
  Profile,
  ReviewPage,
} from '@/types/models';

export function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function num(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function text(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function flag(value: unknown): boolean {
  return value === true || value === 'true' || value === 1;
}

export function listFrom(value: unknown, keys: string[]): unknown[] {
  if (Array.isArray(value)) return value;
  const record = asRecord(value);
  if (!record) return [];
  for (const key of keys) {
    if (Array.isArray(record[key])) return record[key] as unknown[];
  }
  return [];
}

function firstText(record: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = text(record[key]);
    if (value) return value;
  }
  return null;
}

function firstNum(record: Record<string, unknown>, keys: string[]): number {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null && record[key] !== '') {
      return num(record[key], 0);
    }
  }
  return 0;
}

export function parseBrand(value: unknown): Brand | null {
  const record = asRecord(value);
  if (!record) return null;
  const brandId = firstNum(record, ['brandId', 'brandID', 'id']);
  const brandName = firstText(record, ['brandName', 'name']);
  if (!brandId || !brandName) return null;
  return { brandId, brandName };
}

export function parseCategory(value: unknown): Category | null {
  const record = asRecord(value);
  if (!record) return null;
  const categoryId = firstNum(record, ['categoryId', 'categoryID', 'id']);
  const categoryName = firstText(record, ['categoryName', 'name']);
  if (!categoryId || !categoryName) return null;
  const parent = firstNum(record, ['parentCategoryID', 'parentCategoryId']);
  return { categoryId, categoryName, parentCategoryID: parent || null };
}

export function parseImage(value: unknown): ProductImage | null {
  const record = asRecord(value);
  if (!record) return null;
  const imageUrl = firstText(record, ['imageUrl', 'url', 'path']);
  if (!imageUrl) return null;
  return {
    productImageID: firstNum(record, ['productImageID', 'productImageId', 'imageId', 'id']),
    imageUrl,
    isMain: flag(record.isMain ?? record.main),
  };
}

export function parseVariant(value: unknown): ProductVariant | null {
  const record = asRecord(value);
  if (!record) return null;
  const productVariantID = firstNum(record, ['productVariantID', 'productVariantId', 'variantId', 'id']);
  if (!productVariantID) return null;
  return {
    productVariantID,
    size: firstText(record, ['size']),
    color: firstText(record, ['color']),
    price: firstNum(record, ['price']),
    stockQuantity: firstNum(record, ['stockQuantity', 'stock']),
  };
}

export function parseProduct(value: unknown): ProductListItem | null {
  const record = asRecord(value);
  if (!record) return null;
  const productId = firstNum(record, ['productId', 'productID', 'id']);
  const productName = firstText(record, ['productName', 'name']);
  if (!productId || !productName) return null;
  const images = listFrom(record, ['images', 'productImages']).map(parseImage).filter((item): item is ProductImage => !!item);
  const main = images.find((image) => image.isMain) ?? images[0];
  return {
    productId,
    productName,
    model: firstText(record, ['model']),
    price: firstNum(record, ['price']),
    stockQuantity: firstNum(record, ['stockQuantity', 'stock']),
    processor: firstText(record, ['processor']),
    ram: firstText(record, ['ram']),
    storage: firstText(record, ['storage']),
    graphicsCard: firstText(record, ['graphicsCard', 'gpu']),
    brandId: firstNum(record, ['brandId', 'brandID']),
    categoryId: firstNum(record, ['categoryId', 'categoryID']),
    averageRating: firstNum(record, ['averageRating', 'rating']),
    mainImage: firstText(record, ['mainImage', 'imageUrl']) ?? main?.imageUrl ?? null,
  };
}

export function parseProductPage(value: unknown): ProductPage {
  const record = asRecord(value);
  const products = (Array.isArray(value) ? value : listFrom(value, ['products', 'items', 'data']))
    .map(parseProduct)
    .filter((item): item is ProductListItem => !!item);
  return {
    totalCount: record ? firstNum(record, ['totalCount', 'total']) || products.length : products.length,
    page: record ? firstNum(record, ['page', 'pageNumber']) || 1 : 1,
    pageSize: record ? firstNum(record, ['pageSize']) || products.length || 1 : products.length || 1,
    totalPages: record ? firstNum(record, ['totalPages']) || 1 : 1,
    products,
  };
}

export function parseProductDetail(value: unknown): ProductDetail | null {
  const base = parseProduct(value);
  const record = asRecord(value);
  if (!base || !record) return null;
  const images = listFrom(record, ['images', 'productImages']).map(parseImage).filter((item): item is ProductImage => !!item);
  const variants = listFrom(record, ['variants', 'productVariants']).map(parseVariant).filter((item): item is ProductVariant => !!item);
  return {
    ...base,
    mainImage: base.mainImage ?? images.find((image) => image.isMain)?.imageUrl ?? images[0]?.imageUrl ?? null,
    images,
    variants,
    reviewCount: firstNum(record, ['reviewCount', 'totalReviews']),
    averageRating: firstNum(record, ['averageRating']) || base.averageRating,
  };
}

export function parseReviews(value: unknown): ReviewPage {
  const record = asRecord(value);
  const reviews = listFrom(value, ['reviews', 'items']).map((item) => {
    const row = asRecord(item);
    if (!row) return null;
    const reviewId = firstNum(row, ['reviewId', 'id']);
    if (!reviewId) return null;
    const customer = asRecord(row.customer);
    return {
      reviewId,
      customerName: firstText(row, ['customerName', 'fullName', 'name'])
        ?? (customer ? firstText(customer, ['fullName', 'name']) : null)
        ?? 'Customer',
      rating: firstNum(row, ['rating']),
      reviewText: firstText(row, ['reviewText', 'comment', 'text']),
      reviewDate: firstText(row, ['reviewDate', 'createdAt']),
    };
  }).filter((item): item is ReviewPage['reviews'][number] => !!item);
  return {
    averageRating: record ? firstNum(record, ['averageRating']) : 0,
    totalReviews: record ? firstNum(record, ['totalReviews', 'count']) || reviews.length : reviews.length,
    reviews,
  };
}

export function parseProfile(value: unknown): Profile | null {
  const record = asRecord(value);
  if (!record) return null;
  const nested = asRecord(record.customer) ?? asRecord(record.profile) ?? record;
  const fullName = firstText(nested, ['fullName', 'name']);
  if (!fullName && !firstText(nested, ['email'])) return null;
  return {
    customerId: firstNum(nested, ['customerId', 'customerID', 'id']) || null,
    fullName: fullName ?? '',
    email: firstText(nested, ['email']) ?? '',
    phone: firstText(nested, ['phone']),
    address: firstText(nested, ['address']),
    role: firstText(nested, ['role']),
  };
}

export function parseAddress(value: unknown): Address | null {
  const record = asRecord(value);
  if (!record) return null;
  const recipientName = firstText(record, ['recipientName', 'fullName', 'name']);
  const addressLine = firstText(record, ['addressLine', 'address', 'street']);
  const city = firstText(record, ['city']);
  if (!recipientName || !addressLine || !city) return null;
  return {
    id: firstNum(record, ['addressId', 'addressID', 'customerAddressId', 'customerAddressID', 'id']),
    recipientName,
    phone: firstText(record, ['phone']) ?? '',
    addressLine,
    city,
    isDefault: flag(record.isDefault ?? record.default),
  };
}

export function parseAddresses(value: unknown): Address[] {
  return listFrom(value, ['addresses', 'items', 'data']).map(parseAddress).filter((item): item is Address => !!item);
}

function variantLabel(record: Record<string, unknown>): string | null {
  const variant = asRecord(record.productVariant) ?? asRecord(record.variant);
  if (!variant) return null;
  const parts = [text(variant.color), text(variant.size)].filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}

export function parseCartLine(value: unknown, local = false): CartLine | null {
  const record = asRecord(value);
  if (!record) return null;
  const product = asRecord(record.product);
  const variant = asRecord(record.productVariant) ?? asRecord(record.variant);
  const productId = firstNum(record, ['productId', 'productID']) || (product ? firstNum(product, ['productId', 'productID', 'id']) : 0);
  if (!productId) return null;
  const parsedProduct = product ? parseProduct(product) : null;
  const unitPrice = variant ? firstNum(variant, ['price']) || parsedProduct?.price || firstNum(record, ['unitPrice', 'price']) : parsedProduct?.price || firstNum(record, ['unitPrice', 'price']);
  const cartItemId = firstNum(record, ['cartItemId', 'cartItemID', 'id']);
  const variantId = firstNum(record, ['productVariantID', 'productVariantId']) || (variant ? firstNum(variant, ['productVariantID', 'productVariantId', 'id']) : 0);
  const hasVariantStock = variant && (
    (variant.stockQuantity !== undefined && variant.stockQuantity !== null)
    || (variant.stock !== undefined && variant.stock !== null)
  );
  const stock = hasVariantStock
    ? firstNum(variant, ['stockQuantity', 'stock'])
    : (parsedProduct ? parsedProduct.stockQuantity : null);
  return {
    key: local ? `local-${productId}-${variantId || 0}` : `server-${cartItemId || productId}`,
    cartItemId: cartItemId || null,
    productId,
    productVariantId: variantId || null,
    quantity: Math.max(1, firstNum(record, ['quantity']) || 1),
    name: parsedProduct?.productName ?? firstText(record, ['productName', 'name']) ?? 'Laptop',
    model: parsedProduct?.model ?? null,
    specs: [parsedProduct?.processor, parsedProduct?.ram, parsedProduct?.storage, variantLabel(record)].filter(Boolean).join(' · '),
    unitPrice,
    image: parsedProduct?.mainImage ?? null,
    stock,
    local,
  };
}

export function parseCart(value: unknown): CartLine[] {
  return listFrom(value, ['cartItems', 'items', 'products']).map((item) => parseCartLine(item, false)).filter((item): item is CartLine => !!item);
}

function parseOrderItem(value: unknown): OrderItem | null {
  const record = asRecord(value);
  if (!record) return null;
  const product = asRecord(record.product);
  const parsed = product ? parseProduct(product) : null;
  return {
    orderItemId: firstNum(record, ['orderItemId', 'orderItemID', 'id']) || null,
    productId: firstNum(record, ['productId', 'productID']) || parsed?.productId || null,
    productName: parsed?.productName ?? firstText(record, ['productName', 'name']) ?? 'Item',
    quantity: firstNum(record, ['quantity']) || 1,
    unitPrice: firstNum(record, ['unitPrice', 'price']) || parsed?.price || 0,
    variantLabel: variantLabel(record),
  };
}

export function parsePayment(value: unknown): PaymentInfo | null {
  const record = asRecord(value);
  if (!record) return null;
  if (!firstText(record, ['paymentStatus', 'status']) && !firstText(record, ['paymentMethod', 'method']) && !firstNum(record, ['paymentId', 'id'])) {
    return null;
  }
  return {
    paymentId: firstNum(record, ['paymentId', 'paymentID', 'id']) || null,
    orderId: firstNum(record, ['orderId', 'orderID']) || null,
    paymentMethod: firstText(record, ['paymentMethod', 'method']),
    paymentAmount: record.paymentAmount === undefined && record.amount === undefined ? null : firstNum(record, ['paymentAmount', 'amount']),
    paymentStatus: firstText(record, ['paymentStatus', 'status']),
    paymentDate: firstText(record, ['paymentDate', 'date']),
    transactionID: firstText(record, ['transactionID', 'transactionId']),
  };
}

export function parseOrder(value: unknown): Order | null {
  const record = asRecord(value);
  if (!record) return null;
  const nested = asRecord(record.order) ?? record;
  const orderId = firstNum(nested, ['orderId', 'orderID', 'id']);
  if (!orderId) return null;
  return {
    orderId,
    orderDate: firstText(nested, ['orderDate', 'createdAt', 'date']),
    orderStatus: firstText(nested, ['orderStatus', 'status']),
    totalAmount: firstNum(nested, ['totalAmount', 'total']),
    subtotal: nested.subtotal === undefined ? null : firstNum(nested, ['subtotal']),
    taxAmount: nested.taxAmount === undefined ? null : firstNum(nested, ['taxAmount', 'tax']),
    shippingCost: nested.shippingCost === undefined ? null : firstNum(nested, ['shippingCost', 'shipping']),
    discountAmount: nested.discountAmount === undefined ? null : firstNum(nested, ['discountAmount', 'discount']),
    shippingAddress: firstText(nested, ['shippingAddress', 'address']),
    shippingMethod: firstText(nested, ['shippingMethod']),
    couponCode: firstText(nested, ['couponCode', 'coupon']),
    items: listFrom(nested, ['orderItems', 'items']).map(parseOrderItem).filter((item): item is OrderItem => !!item),
    payment: parsePayment(nested.payment),
  };
}

export function parseOrders(value: unknown): Order[] {
  return listFrom(value, ['orders', 'items', 'data']).map(parseOrder).filter((item): item is Order => !!item);
}

export function parseLegal(value: unknown): LegalDocument | null {
  const record = asRecord(value);
  if (!record) return null;
  const slug = firstText(record, ['slug']);
  const title = firstText(record, ['title']);
  const content = firstText(record, ['content', 'body']);
  if (!slug || !title || !content) return null;
  return { slug, title, version: firstText(record, ['version']), content };
}

export function findOrderId(value: unknown): number | null {
  const order = parseOrder(value);
  if (order) return order.orderId;
  const record = asRecord(value);
  if (!record) return null;
  const direct = firstNum(record, ['orderId', 'orderID', 'id']);
  return direct || null;
}

export function errorMessage(value: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (typeof value === 'string' && value.trim()) return value;
  const record = asRecord(value);
  if (!record) return fallback;
  const errors = asRecord(record.errors);
  if (errors) {
    const messages = Object.entries(errors).flatMap(([key, entry]) => {
      const textValue = Array.isArray(entry) ? entry.map(String).join(' ') : String(entry ?? '');
      return textValue ? [`${key === '$' ? 'Request' : key}: ${textValue}`] : [];
    });
    if (messages.length) return messages.join(' ');
  }
  return text(record.detail) ?? text(record.message) ?? text(record.title) ?? fallback;
}

export function fieldErrorMap(value: unknown): Record<string, string> {
  const record = asRecord(value);
  const errors = record ? asRecord(record.errors) : null;
  if (!errors) return {};
  const map: Record<string, string> = {};
  for (const [key, entry] of Object.entries(errors)) {
    const message = Array.isArray(entry) ? entry.map(String).join(' ') : String(entry ?? '');
    const normalized = key.replace(/^\$\./, '').replace(/^dto\./i, '').toLowerCase();
    if (message) map[normalized] = message;
  }
  return map;
}

export function isPaidStatus(status: string | null | undefined): boolean {
  return (status ?? '').trim().toLowerCase() === 'paid';
}

export function isAdminRole(role: string | null | undefined): boolean {
  return (role ?? '').toLowerCase().includes('admin');
}
