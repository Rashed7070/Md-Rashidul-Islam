export type LicenseType = 'personal' | 'commercial' | 'exclusive';

export interface MusicCategory {
  id: string;
  name: string;
  slug: string;
  color: string;
  icon: string;
  description?: string;
  sortOrder: number;
}

export interface MusicProduct {
  id: string;
  title: string;
  slug: string;
  artistName: string;
  artistSlug: string;
  description: string;
  categoryId: string;
  categoryName: string;
  coverUrl?: string;
  coverTheme?: string;
  durationSec: number;
  bpm?: number;
  musicalKey?: string;
  price: number;
  compareAtPrice?: number;
  rating?: number;
  reviewCount?: number;
  licenseType: LicenseType;
  licenseSummary?: string;
  previewSeed: number;
  isFeatured?: boolean;
  isTrending?: boolean;
  isNewRelease?: boolean;
  isBestSeller?: boolean;
  onSale?: boolean;
  active: boolean;
}

export interface LicenseTier {
  id: string;
  name: string;
  slug: LicenseType;
  priceMultiplier: number;
  summary: string;
  commercialUse: boolean;
  streamingLimit: string;
  broadcastAllowed: boolean;
  sortOrder: number;
}

export interface CouponRecord {
  id: string;
  code: string;
  discountPercent: number;
  minOrderAmount: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  description?: string;
}

export interface CartItem {
  product: MusicProduct;
  licenseType: LicenseType;
  price: number;
}

export interface OrderRecord {
  id: string;
  userId: string;
  customerEmail: string;
  orderNumber: string;
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';
  currency: string;
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  totalAmount: number;
  paymentProvider: 'stripe' | 'paypal' | 'local_gateway' | 'admin_grant';
  paymentReference?: string;
  itemsCount: number;
  createdAt?: { seconds: number; nanoseconds: number } | null;
}

export interface LibraryEntry {
  id: string;
  userId: string;
  productId: string;
  orderId: string;
  title: string;
  artistName: string;
  categoryName?: string;
  coverUrl?: string;
  coverTheme?: string;
  licenseType: LicenseType;
  durationSec: number;
  bpm?: number;
  previewSeed: number;
  downloadCount: number;
  maxDownloads: number;
  purchasedAt?: { seconds: number; nanoseconds: number } | null;
}

export interface DownloadLogRecord {
  id: string;
  userId: string;
  productId: string;
  orderId: string;
  title: string;
  format: 'WAV' | 'MP3';
  downloadedAt?: { seconds: number; nanoseconds: number } | null;
}

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  bio?: string;
  country?: string;
}

export interface WishlistItemRecord {
  id: string;
  userId: string;
  productId: string;
  title: string;
  artistName: string;
  coverUrl?: string;
  price: number;
}

export interface ContactInquiryRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'replied' | 'closed';
  createdAt?: { seconds: number; nanoseconds: number } | null;
}

export interface GatewayStatus {
  stripe: { configured: boolean; label: string };
  paypal: { configured: boolean; mode: string; label: string };
  local_gateway: { configured: boolean; label: string };
}
