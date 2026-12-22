export interface PublicMenuResponse {
  hotel: {
    id: string;
    name: string;
    slogan: string | null;
    logoUrl: string | null;
    currency: string;
    vatPercentage: number;
    address?: string | null;
    phone?: string | null;
  };
  table: {
    id: string;
    name: string;
  };
  canOrder: boolean;
  requireTableUnlock: boolean;
  categories: PublicCategory[];
}

export interface PublicCategory {
  id: string;
  name: string;
  sortOrder: number;
  items: PublicMenuItem[];
}

export interface PublicMenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  preparationTime: number | null;
  isAvailable: boolean;
  averageRating?: number;
  reviewCount?: number;
}

export type PublicOrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "SERVED"
  | "COMPLETED"
  | "CANCELLED";

export interface PublicOrderItem {
  id: string;
  menuItemId?: string;
  name: string;
  price: number;
  quantity: number;
}

export interface PublicOrder {
  id: string;
  invoiceNumber: string;
  status: PublicOrderStatus;
  paymentStatus: string;
  subTotal: number;
  vatAmount: number;
  discount: number;
  grandTotal: number;
  customerNote: string | null;
  hasOverallReview?: boolean;
  reviewedMenuItemIds?: string[];
  items: PublicOrderItem[];
  createdAt: string;
}

export type PublicServiceRequestType =
  | "CALL_WAITER"
  | "REQUEST_BILL"
  | "NEED_WATER"
  | "CLEAN_TABLE"
  | "NEED_TISSUE";
