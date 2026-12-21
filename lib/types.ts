export type AvailabilityStatus =
  | "available"
  | "sold"
  | "reserved"
  | "not_for_sale";

export interface PaintingDimensions {
  width: number;
  height: number;
  unit: "in" | "cm";
}

export interface Painting {
  id: string;
  slug: string;
  title: string;
  year: number;
  medium: string;
  series: string;
  dimensions: PaintingDimensions;
  price: number | null;
  currency: string;
  availability: AvailabilityStatus;
  description: string;
  imageUrl: string;
  imagePathname: string;
  imageWidth: number;
  imageHeight: number;
  featured: boolean;
  published: boolean;
  sortOrder: number;
  likes: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PaintingInput {
  title: string;
  year: number;
  medium: string;
  series: string;
  dimensions: PaintingDimensions;
  price: number | null;
  currency: string;
  availability: AvailabilityStatus;
  description: string;
  imageUrl: string;
  imagePathname?: string;
  imageWidth?: number;
  imageHeight?: number;
  featured: boolean;
  published: boolean;
  sortOrder?: number;
  tags?: string[];
}

export interface ArtistProfile {
  artistName: string;
  tagline: string;
  location: string;
  statement: string;
  biography: string;
  exhibitions: string[];
  commissionsOpen: boolean;
  contactEmail: string;
  instagramHandle: string;
  updatedAt: string;
}

export type InquiryStatus = "unread" | "read" | "replied" | "archived";

export interface CollectorInquiry {
  id: string;
  name: string;
  email: string;
  paintingId: string | null;
  paintingTitle: string | null;
  subject: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}

export type AppEnvironment = "development" | "preview" | "production";

export interface BackendStatus {
  environment: AppEnvironment;
  mongoDbName: string;
  supabaseConfigured: boolean;
  mongodbConfigured: boolean;
  blobConfigured: boolean;
  adminRestricted: boolean;
}
