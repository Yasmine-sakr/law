import { ConsultationBooking } from '../../models/ConsultationBooking';
import { Course } from '../../models/Course';
import { Enrollment } from '../../models/Enrollment';
import { Lawyer } from '../../models/Lawyer';
import { Service } from '../../models/Service';
import { User } from '../../models/User';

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

export async function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  const [
    totalStudents,
    pendingStudents,
    approvedStudents,
    rejectedStudents,
    activeStudents,
    totalCourses,
    publishedCourses,
    totalServices,
    publishedServices,
    totalLawyers,
    publishedLawyers,
    totalEnrollments,
    activeEnrollments,
    revokedEnrollments,
    totalConsultations,
    pendingConsultations,
    reviewedConsultations,
    contactedConsultations,
    closedConsultations,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'student', approvalStatus: 'pending' }),
    User.countDocuments({ role: 'student', approvalStatus: 'approved' }),
    User.countDocuments({ role: 'student', approvalStatus: 'rejected' }),
    User.countDocuments({ role: 'student', isActive: true }),
    Course.countDocuments(),
    Course.countDocuments({ isPublished: true }),
    Service.countDocuments(),
    Service.countDocuments({ isPublished: true }),
    Lawyer.countDocuments(),
    Lawyer.countDocuments({ isPublished: true }),
    Enrollment.countDocuments(),
    Enrollment.countDocuments({ status: 'active' }),
    Enrollment.countDocuments({ status: 'revoked' }),
    ConsultationBooking.countDocuments(),
    ConsultationBooking.countDocuments({ status: 'pending' }),
    ConsultationBooking.countDocuments({ status: 'reviewed' }),
    ConsultationBooking.countDocuments({ status: 'contacted' }),
    ConsultationBooking.countDocuments({ status: 'closed' }),
  ]);

  return {
    students: {
      total: totalStudents,
      pending: pendingStudents,
      approved: approvedStudents,
      rejected: rejectedStudents,
      active: activeStudents,
    },
    courses: {
      total: totalCourses,
      published: publishedCourses,
    },
    services: {
      total: totalServices,
      published: publishedServices,
    },
    lawyers: {
      total: totalLawyers,
      published: publishedLawyers,
    },
    enrollments: {
      total: totalEnrollments,
      active: activeEnrollments,
      revoked: revokedEnrollments,
    },
    consultations: {
      total: totalConsultations,
      pending: pendingConsultations,
      reviewed: reviewedConsultations,
      contacted: contactedConsultations,
      closed: closedConsultations,
    },
  };
}
