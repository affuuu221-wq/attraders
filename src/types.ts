export interface Product {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  imageUrl?: string;
  artVariant: string;
  featured: boolean;
  featuredOrder?: number;
  featuredBgTone?: 'sage' | 'ivory' | 'burgundy' | 'gold' | 'linen' | 'forest';
  varieties: string[];
  packagingOptions: string[];
  origin?: string;
  originVerified: boolean;
  isNilgirisSpecial?: boolean;
  inStock: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type DoorStyle =
  | 'sage-gold'
  | 'burgundy-gold'
  | 'ivory-sage'
  | 'gold-burgundy'
  | 'forest-ivory'
  | 'sage-burgundy'
  | 'ivory-gold'
  | 'burgundy-ivory'
  | 'olive-gold'
  | 'plum-gold';

export interface Category {
  id: string;
  name: string;
  shortName: string;
  description: string;
  doorStyle: DoorStyle;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface SiteSettings {
  businessName: string;
  tagline: string;
  whatsappNumber: string;
  whatsappNumber2?: string;
  whatsappNote: string;
  phone: string;
  phone2?: string;
  email: string;
  address: string;
  mapUrl: string;
  heroHeadline: string;
  heroQuote: string;
  heroImageUrl: string;
  aboutStory: string;
  aboutCommitment: string;
  aboutProducts: string;
  aboutQuality: string;
  aboutVision: string;
  updatedAt?: unknown;
}

export interface CartItem {
  key: string; // productId::variety::packaging
  productId: string;
  productName: string;
  categoryId: string;
  variety: string;
  packaging: string;
  quantity: number;
  imageUrl?: string;
  artVariant: string;
}

export interface EnquiryRecord {
  id: string;
  type: 'contact' | 'cart' | 'product';
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  message: string;
  items?: Array<{
    productId: string;
    productName: string;
    variety: string;
    packaging: string;
    quantity: number;
  }>;
  status: 'new' | 'contacted' | 'closed';
  createdAt?: { seconds?: number; toDate?: () => Date } | string | null;
}

export type RouteView =
  | { page: 'home' }
  | { page: 'catalog'; categoryId?: string; searchQuery?: string }
  | { page: 'product'; productId: string }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'wishlist' }
  | { page: 'admin' };
