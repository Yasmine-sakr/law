import type { ApprovalStatus, UserRole } from './auth';
import type { BilingualText, FileMeta, PaginationMeta } from './public';

export interface AdminDashboardSummary {
  students: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    active: number;
  };
  courses: {
    total: number;
    published: number;
  };
  services: {
    total: number;
    published: number;
  };
  lawyers: {
    total: number;
    published: number;
  };
  enrollments: {
    total: number;
    active: number;
    revoked: number;
  };
  consultations: {
    total: number;
    pending: number;
    reviewed: number;
    contacted: number;
    closed: number;
  };
}

export interface AdminStudent {
  _id: string;
  fullName: string;
  username: string;
  email: string;
  role: UserRole;
  approvalStatus: ApprovalStatus;
  isActive: boolean;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCourseOption {
  _id: string;
  title: BilingualText;
  slug: string;
  pricingType: 'free' | 'paid';
  isPublished: boolean;
}

export interface AdminEnrollment {
  _id: string;
  studentId: {
    _id: string;
    fullName: string;
    username: string;
    email: string;
    approvalStatus: ApprovalStatus;
    isActive: boolean;
  };
  courseId: {
    _id: string;
    title: BilingualText;
    slug: string;
    pricingType: 'free' | 'paid';
    isPublished: boolean;
  };
  status: 'active' | 'revoked';
  enrolledBy?: {
    _id: string;
    fullName: string;
    username: string;
  };
  notes?: string;
  enrolledAt: string;
}

export interface AdminStudentEnrollmentItem {
  _id: string;
  status: 'active' | 'revoked';
  notes?: string;
  enrolledAt: string;
  courseId: {
    _id: string;
    title: BilingualText;
    slug: string;
    pricingType: 'free' | 'paid';
    isPublished: boolean;
  };
}

export type ConsultationStatus = 'pending' | 'reviewed' | 'contacted' | 'closed';

export interface AdminConsultation {
  _id: string;
  fullName: string;
  phone: string;
  email: string;
  consultationType: string;
  preferredDate: string;
  preferredTime: string;
  description: string;
  status: ConsultationStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminConsultationsResult {
  consultations: AdminConsultation[];
  meta?: PaginationMeta;
}

export interface AdminService {
  _id: string;
  title: BilingualText;
  description: BilingualText;
  image?: FileMeta;
  isFeatured: boolean;
  displayOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminLawyer {
  _id: string;
  name: BilingualText;
  professionalTitle: BilingualText;
  bio: BilingualText;
  specialization: BilingualText;
  experienceYears?: number;
  qualifications: {
    ar: string[];
    en: string[];
  };
  profileImage?: FileMeta;
  isFeatured: boolean;
  displayOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCourse {
  _id: string;
  title: BilingualText;
  slug: string;
  description: BilingualText;
  thumbnail?: FileMeta;
  instructorId?:
    | string
    | {
        _id: string;
        name: BilingualText;
        professionalTitle: BilingualText;
      }
    | null;
  instructorName?: BilingualText;
  duration?: BilingualText;
  pricingType: 'free' | 'paid';
  price?: number;
  currency: string;
  isPublished: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminLessonAttachment {
  _id: string;
  title?: BilingualText;
  storageKey: string;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface AdminLesson {
  _id: string;
  courseId: string;
  title: BilingualText;
  description?: BilingualText;
  order: number;
  sampleVideo?: FileMeta;
  attachments: AdminLessonAttachment[];
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}
