import { API_BASE_URL, apiFetch } from './api';
import type {
  AdminConsultation,
  AdminConsultationsResult,
  AdminCourse,
  AdminCourseOption,
  AdminDashboardSummary,
  AdminEnrollment,
  AdminLawyer,
  AdminLesson,
  AdminService,
  AdminStudent,
  AdminStudentEnrollmentItem,
  ConsultationStatus,
} from '@/types/admin';

export async function fetchAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  const res = await apiFetch<{ summary: AdminDashboardSummary }>('/admin/dashboard/summary');
  return res.data.summary;
}

export async function fetchAdminStudents(params?: {
  approvalStatus?: 'pending' | 'approved' | 'rejected';
  isActive?: 'true' | 'false';
  search?: string;
}): Promise<AdminStudent[]> {
  const search = new URLSearchParams();
  if (params?.approvalStatus) search.set('approvalStatus', params.approvalStatus);
  if (params?.isActive) search.set('isActive', params.isActive);
  if (params?.search?.trim()) search.set('search', params.search.trim());
  const qs = search.toString();
  const res = await apiFetch<{ students: AdminStudent[] }>(
    `/admin/students${qs ? `?${qs}` : ''}`,
  );
  return res.data.students;
}

export async function fetchAdminStudentById(id: string): Promise<AdminStudent> {
  const res = await apiFetch<{ student: AdminStudent }>(
    `/admin/students/${encodeURIComponent(id)}`,
  );
  return res.data.student;
}

export async function updateAdminStudentApproval(
  id: string,
  approvalStatus: 'approved' | 'rejected',
): Promise<AdminStudent> {
  const res = await apiFetch<{ student: AdminStudent }>(
    `/admin/students/${encodeURIComponent(id)}/approval`,
    {
      method: 'PATCH',
      body: JSON.stringify({ approvalStatus }),
    },
  );
  return res.data.student;
}

export async function updateAdminStudentActivation(
  id: string,
  isActive: boolean,
): Promise<AdminStudent> {
  const res = await apiFetch<{ student: AdminStudent }>(
    `/admin/students/${encodeURIComponent(id)}/activation`,
    {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    },
  );
  return res.data.student;
}

export async function fetchAdminStudentEnrollments(
  studentId: string,
): Promise<AdminStudentEnrollmentItem[]> {
  const res = await apiFetch<{ enrollments: AdminStudentEnrollmentItem[] }>(
    `/admin/students/${encodeURIComponent(studentId)}/enrollments`,
  );
  return res.data.enrollments;
}

export async function fetchAdminCoursesOptions(): Promise<AdminCourseOption[]> {
  const res = await apiFetch<{ courses: AdminCourseOption[] }>('/admin/courses');
  return res.data.courses;
}

export async function fetchAdminEnrollments(params?: {
  status?: 'active' | 'revoked';
  courseId?: string;
  studentId?: string;
  search?: string;
}): Promise<AdminEnrollment[]> {
  const search = new URLSearchParams();
  if (params?.status) search.set('status', params.status);
  if (params?.courseId) search.set('courseId', params.courseId);
  if (params?.studentId) search.set('studentId', params.studentId);
  if (params?.search?.trim()) search.set('search', params.search.trim());
  const qs = search.toString();
  const res = await apiFetch<{ enrollments: AdminEnrollment[] }>(
    `/admin/enrollments${qs ? `?${qs}` : ''}`,
  );
  return res.data.enrollments;
}

export async function createAdminEnrollment(payload: {
  studentId: string;
  courseId: string;
  notes?: string;
}): Promise<AdminEnrollment> {
  const res = await apiFetch<{ enrollment: AdminEnrollment }>('/admin/enrollments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data.enrollment;
}

export async function updateAdminEnrollment(
  id: string,
  payload: { status?: 'active' | 'revoked'; notes?: string },
): Promise<AdminEnrollment> {
  const res = await apiFetch<{ enrollment: AdminEnrollment }>(
    `/admin/enrollments/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return res.data.enrollment;
}

export async function fetchAdminConsultations(params?: {
  status?: ConsultationStatus;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<AdminConsultationsResult> {
  const search = new URLSearchParams();
  if (params?.status) search.set('status', params.status);
  if (params?.search?.trim()) search.set('search', params.search.trim());
  if (params?.page) search.set('page', String(params.page));
  if (params?.limit) search.set('limit', String(params.limit));
  const qs = search.toString();
  const res = await apiFetch<{ consultations: AdminConsultation[] }>(
    `/admin/consultations${qs ? `?${qs}` : ''}`,
  );
  return { consultations: res.data.consultations, meta: res.meta };
}

export async function fetchAdminConsultationById(
  id: string,
): Promise<AdminConsultation> {
  const res = await apiFetch<{ consultation: AdminConsultation }>(
    `/admin/consultations/${encodeURIComponent(id)}`,
  );
  return res.data.consultation;
}

export async function updateAdminConsultation(
  id: string,
  payload: { status?: ConsultationStatus; adminNotes?: string },
): Promise<AdminConsultation> {
  const res = await apiFetch<{ consultation: AdminConsultation }>(
    `/admin/consultations/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return res.data.consultation;
}

// --- Phase 7D: Services ---
export async function fetchAdminServices(): Promise<AdminService[]> {
  const res = await apiFetch<{ services: AdminService[] }>('/admin/services');
  return res.data.services;
}

export async function createAdminService(formData: FormData): Promise<AdminService> {
  const res = await apiFetch<{ service: AdminService }>('/admin/services', {
    method: 'POST',
    body: formData,
  });
  return res.data.service;
}

export async function updateAdminService(
  id: string,
  formData: FormData,
): Promise<AdminService> {
  const res = await apiFetch<{ service: AdminService }>(
    `/admin/services/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: formData,
    },
  );
  return res.data.service;
}

export async function deleteAdminService(id: string): Promise<void> {
  await apiFetch<null>(`/admin/services/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// --- Phase 7D: Lawyers ---
export async function fetchAdminLawyers(): Promise<AdminLawyer[]> {
  const res = await apiFetch<{ lawyers: AdminLawyer[] }>('/admin/lawyers');
  return res.data.lawyers;
}

export async function createAdminLawyer(formData: FormData): Promise<AdminLawyer> {
  const res = await apiFetch<{ lawyer: AdminLawyer }>('/admin/lawyers', {
    method: 'POST',
    body: formData,
  });
  return res.data.lawyer;
}

export async function updateAdminLawyer(
  id: string,
  formData: FormData,
): Promise<AdminLawyer> {
  const res = await apiFetch<{ lawyer: AdminLawyer }>(
    `/admin/lawyers/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: formData,
    },
  );
  return res.data.lawyer;
}

export async function deleteAdminLawyer(id: string): Promise<void> {
  await apiFetch<null>(`/admin/lawyers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// --- Phase 7D: Courses ---
export async function fetchAdminCourses(): Promise<AdminCourse[]> {
  const res = await apiFetch<{ courses: AdminCourse[] }>('/admin/courses');
  return res.data.courses;
}

export async function createAdminCourse(formData: FormData): Promise<AdminCourse> {
  const res = await apiFetch<{ course: AdminCourse }>('/admin/courses', {
    method: 'POST',
    body: formData,
  });
  return res.data.course;
}

export async function updateAdminCourse(
  id: string,
  formData: FormData,
): Promise<AdminCourse> {
  const res = await apiFetch<{ course: AdminCourse }>(
    `/admin/courses/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: formData,
    },
  );
  return res.data.course;
}

export async function deleteAdminCourse(id: string): Promise<void> {
  await apiFetch<null>(`/admin/courses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// --- Phase 7D: Lessons & Protected Admin Media ---
export async function fetchAdminCourseLessons(courseId: string): Promise<AdminLesson[]> {
  const res = await apiFetch<{ lessons: AdminLesson[] }>(
    `/admin/courses/${encodeURIComponent(courseId)}/lessons`,
  );
  return res.data.lessons;
}

export async function createAdminLesson(
  courseId: string,
  payload: {
    title: { ar?: string; en?: string };
    description?: { ar?: string; en?: string };
    order: number;
    isPublished: boolean;
  },
): Promise<AdminLesson> {
  const res = await apiFetch<{ lesson: AdminLesson }>(
    `/admin/courses/${encodeURIComponent(courseId)}/lessons`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  return res.data.lesson;
}

export async function updateAdminLesson(
  id: string,
  payload: {
    title?: { ar?: string; en?: string };
    description?: { ar?: string; en?: string };
    order?: number;
    isPublished?: boolean;
  },
): Promise<AdminLesson> {
  const res = await apiFetch<{ lesson: AdminLesson }>(
    `/admin/lessons/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return res.data.lesson;
}

export async function deleteAdminLesson(id: string): Promise<void> {
  await apiFetch<null>(`/admin/lessons/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function uploadAdminLessonVideo(
  lessonId: string,
  formData: FormData,
): Promise<AdminLesson> {
  const res = await apiFetch<{ lesson: AdminLesson }>(
    `/admin/lessons/${encodeURIComponent(lessonId)}/video`,
    {
      method: 'POST',
      body: formData,
    },
  );
  return res.data.lesson;
}

export async function deleteAdminLessonVideo(lessonId: string): Promise<AdminLesson> {
  const res = await apiFetch<{ lesson: AdminLesson }>(
    `/admin/lessons/${encodeURIComponent(lessonId)}/video`,
    {
      method: 'DELETE',
    },
  );
  return res.data.lesson;
}

export async function uploadAdminLessonFile(
  lessonId: string,
  formData: FormData,
): Promise<AdminLesson> {
  const res = await apiFetch<{ lesson: AdminLesson }>(
    `/admin/lessons/${encodeURIComponent(lessonId)}/files`,
    {
      method: 'POST',
      body: formData,
    },
  );
  return res.data.lesson;
}

export async function deleteAdminLessonFile(
  lessonId: string,
  fileId: string,
): Promise<AdminLesson> {
  const res = await apiFetch<{ lesson: AdminLesson }>(
    `/admin/lessons/${encodeURIComponent(lessonId)}/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
    },
  );
  return res.data.lesson;
}

export function getAdminLessonVideoPreviewUrl(lessonId: string): string {
  return `${API_BASE_URL}/admin/lessons/${encodeURIComponent(lessonId)}/video`;
}

export function getAdminLessonFilePreviewUrl(lessonId: string, fileId: string): string {
  return `${API_BASE_URL}/admin/lessons/${encodeURIComponent(lessonId)}/files/${encodeURIComponent(fileId)}`;
}
