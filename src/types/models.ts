export interface Brand {
  brandId: number;
  brandName: string;
}

export interface Category {
  categoryId: number;
  categoryName: string;
  parentCategoryID: number | null;
}

export interface ProductListItem {
  productId: number;
  productName: string;
  model: string | null;
  price: number;
  stockQuantity: number;
  processor: string | null;
  ram: string | null;
  storage: string | null;
  graphicsCard: string | null;
  brandId: number;
  categoryId: number;
  averageRating: number;
  mainImage: string | null;
}

export interface ProductPage {
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  products: ProductListItem[];
}

export interface ProductImage {
  productImageID: number;
  imageUrl: string;
  isMain: boolean;
}

export interface ProductVariant {
  productVariantID: number;
  size: string | null;
  color: string | null;
  price: number;
  stockQuantity: number;
}

export interface ProductDetail extends ProductListItem {
  variants: ProductVariant[];
  images: ProductImage[];
  reviewCount: number;
}

export interface ReviewItem {
  reviewId: number;
  customerName: string;
  rating: number;
  reviewText: string | null;
  reviewDate: string | null;
}

export interface ReviewPage {
  averageRating: number;
  totalReviews: number;
  reviews: ReviewItem[];
}

export interface Address {
  id: number;
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  isDefault: boolean;
}

export interface Profile {
  customerId: number | null;
  fullName: string;
  email: string;
  phone: string | null;
  address: string | null;
  role: string | null;
}

export interface CartLine {
  key: string;
  cartItemId: number | null;
  productId: number;
  productVariantId: number | null;
  quantity: number;
  name: string;
  model: string | null;
  specs: string;
  unitPrice: number;
  image: string | null;
  stock: number | null;
  local: boolean;
}

export interface OrderItem {
  orderItemId: number | null;
  productId: number | null;
  productName: string;
  quantity: number;
  unitPrice: number;
  variantLabel: string | null;
}

export interface PaymentInfo {
  paymentId: number | null;
  orderId: number | null;
  paymentMethod: string | null;
  paymentAmount: number | null;
  paymentStatus: string | null;
  paymentDate: string | null;
  transactionID: string | null;
}

export interface Order {
  orderId: number;
  orderDate: string | null;
  orderStatus: string | null;
  totalAmount: number;
  subtotal: number | null;
  taxAmount: number | null;
  shippingCost: number | null;
  discountAmount: number | null;
  shippingAddress: string | null;
  shippingMethod: string | null;
  couponCode: string | null;
  items: OrderItem[];
  payment: PaymentInfo | null;
}

export interface LegalDocument {
  slug: string;
  title: string;
  version: string | null;
  content: string;
}

export interface ProductQuery {
  search?: string;
  categoryId?: number;
  brandId?: number;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sortBy?: string;
  page?: number;
  pageSize?: number;
}

export interface SessionUser {
  token: string;
  fullName: string;
  email: string;
  role: string;
  remember: boolean;
}

export type ShippingMethod = 'Standard' | 'Express';
export type PaymentMethod = 'COD' | 'MockOnline';
