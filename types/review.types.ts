import type { PaginationMeta } from "@/types/pagination.types";

export interface ReviewItem {
  id: string;
  rating: number;
  comment: string | null;
  customerName: string | null;
  isVerified: boolean;
  isVisible?: boolean;
  ownerReply: string | null;
  repliedAt: string | null;
  createdAt: string;
  menuItem?: {
    id: string;
    name: string;
    imageUrl: string | null;
  } | null;
  table?: { id: string; name: string } | null;
  order?: { id: string; invoiceNumber: string } | null;
}

export interface ReviewSummary {
  overallRating: number;
  totalReviews: number;
  lowRatingCount: number;
  verifiedCount: number;
  ratingBreakdown: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface PublicReviewPayload {
  orderId?: string;
  customerName?: string;
  overall?: {
    rating: number;
    comment?: string;
  };
  items?: Array<{
    menuItemId: string;
    rating: number;
    comment?: string;
  }>;
}

export interface PublicItemReviewsResponse {
  meta: PaginationMeta;
  summary?: {
    averageRating: number;
    reviewCount: number;
  };
  reviews?: ReviewItem[];
  items?: ReviewItem[];
}
