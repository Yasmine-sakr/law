import type { ApprovalStatus, UserRole } from './auth';
import type { BilingualText, PublicCourse } from './public';

export interface StudentProfile {
  _id: string;
  fullName: string;
  username: string;
  email: string;
  role: UserRole;
  approvalStatus: ApprovalStatus;
  isActive: boolean;
  createdAt: string;
}

export interface EnrolledCourseItem {
  enrollmentId: string;
  status: 'active' | 'revoked';
  enrolledAt: string;
  course: PublicCourse;
}

export interface StudentLessonSummary {
  _id: string;
  title: BilingualText;
  description?: BilingualText;
  order: number;
  hasVideo: boolean;
  attachmentsCount: number;
}

export interface StudentCourseDetails {
  course: PublicCourse;
  enrollment: {
    status: 'active' | 'revoked';
    enrolledAt: string;
  };
  lessons: StudentLessonSummary[];
}

export interface StudentLessonAttachment {
  _id: string;
  title?: BilingualText;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface StudentLessonDetails {
  _id: string;
  courseId: string;
  title: BilingualText;
  description?: BilingualText;
  order: number;
  hasVideo: boolean;
  sampleVideo?: {
    originalName: string;
    mimeType: string;
    size: number;
  };
  attachments: StudentLessonAttachment[];
}
