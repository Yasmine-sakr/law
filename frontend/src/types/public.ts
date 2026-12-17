export interface BilingualText {
  ar?: string;
  en?: string;
}

export interface FileMeta {
  storageKey: string;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PublicService {
  _id: string;
  title: BilingualText;
  description: BilingualText;
  image?: FileMeta;
  isFeatured: boolean;
  displayOrder: number;
}

export interface PublicLawyer {
  _id: string;
  name: BilingualText;
  professionalTitle: BilingualText;
  bio: BilingualText;
  specialization: BilingualText;
  experienceYears?: number;
  qualifications?: {
    ar: string[];
    en: string[];
  };
  profileImage?: FileMeta;
  isFeatured: boolean;
  displayOrder: number;
}

export interface CourseInstructorSummary {
  _id: string;
  name: BilingualText;
  professionalTitle: BilingualText;
  bio?: BilingualText;
  specialization?: BilingualText;
  experienceYears?: number;
  profileImage?: FileMeta;
}

export interface PublicCourse {
  _id: string;
  title: BilingualText;
  slug: string;
  description: BilingualText;
  thumbnail?: FileMeta;
  instructorId?: CourseInstructorSummary | null;
  instructorName?: BilingualText;
  duration?: BilingualText;
  pricingType: 'free' | 'paid';
  price?: number;
  currency: string;
  isFeatured: boolean;
}

export interface CurriculumLessonPreview {
  _id: string;
  title: BilingualText;
  description?: BilingualText;
  order: number;
}

export interface PublicHomeData {
  services: PublicService[];
  lawyers: PublicLawyer[];
  courses: PublicCourse[];
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ConsultationBookingPayload {
  fullName: string;
  phone: string;
  email: string;
  consultationType: string;
  preferredDate: string;
  preferredTime: string;
  description: string;
}

export interface ConsultationBookingRecord extends ConsultationBookingPayload {
  _id: string;
  status: 'pending' | 'reviewed' | 'contacted' | 'closed';
  createdAt: string;
}
