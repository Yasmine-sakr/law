import { apiFetch } from './api';
import type {
  ConsultationBookingPayload,
  ConsultationBookingRecord,
  CurriculumLessonPreview,
  PaginationMeta,
  PublicCourse,
  PublicHomeData,
  PublicLawyer,
  PublicService,
} from '@/types/public';

export async function fetchPublicHome(): Promise<PublicHomeData> {
  const res = await apiFetch<PublicHomeData>('/public/home');
  return res.data;
}

export async function fetchPublicServices(params?: {
  page?: number;
  limit?: number;
  featured?: boolean;
}): Promise<{ services: PublicService[]; meta?: PaginationMeta }> {
  const search = new URLSearchParams();
  if (params?.page) search.set('page', String(params.page));
  if (params?.limit) search.set('limit', String(params.limit));
  if (params?.featured !== undefined) search.set('featured', String(params.featured));
  const qs = search.toString();
  const res = await apiFetch<{ services: PublicService[] }>(
    `/public/services${qs ? `?${qs}` : ''}`,
  );
  return { services: res.data.services, meta: res.meta };
}

export async function fetchPublicServiceById(id: string): Promise<PublicService> {
  const res = await apiFetch<{ service: PublicService }>(
    `/public/services/${encodeURIComponent(id)}`,
  );
  return res.data.service;
}

export async function fetchPublicLawyers(params?: {
  page?: number;
  limit?: number;
  featured?: boolean;
}): Promise<{ lawyers: PublicLawyer[]; meta?: PaginationMeta }> {
  const search = new URLSearchParams();
  if (params?.page) search.set('page', String(params.page));
  if (params?.limit) search.set('limit', String(params.limit));
  if (params?.featured !== undefined) search.set('featured', String(params.featured));
  const qs = search.toString();
  const res = await apiFetch<{ lawyers: PublicLawyer[] }>(
    `/public/lawyers${qs ? `?${qs}` : ''}`,
  );
  return { lawyers: res.data.lawyers, meta: res.meta };
}

export async function fetchPublicLawyerById(id: string): Promise<PublicLawyer> {
  const res = await apiFetch<{ lawyer: PublicLawyer }>(
    `/public/lawyers/${encodeURIComponent(id)}`,
  );
  return res.data.lawyer;
}

export async function fetchPublicCourses(params?: {
  page?: number;
  limit?: number;
  pricingType?: 'free' | 'paid';
  search?: string;
}): Promise<{ courses: PublicCourse[]; meta?: PaginationMeta }> {
  const search = new URLSearchParams();
  if (params?.page) search.set('page', String(params.page));
  if (params?.limit) search.set('limit', String(params.limit));
  if (params?.pricingType) search.set('pricingType', params.pricingType);
  if (params?.search?.trim()) search.set('search', params.search.trim());
  const qs = search.toString();
  const res = await apiFetch<{ courses: PublicCourse[] }>(
    `/public/courses${qs ? `?${qs}` : ''}`,
  );
  return { courses: res.data.courses, meta: res.meta };
}

export async function fetchPublicCourseBySlug(slug: string): Promise<{
  course: PublicCourse;
  curriculumPreview: CurriculumLessonPreview[];
}> {
  const res = await apiFetch<{
    course: PublicCourse;
    curriculumPreview: CurriculumLessonPreview[];
  }>(`/public/courses/${encodeURIComponent(slug)}`);
  return res.data;
}

export async function submitConsultationBooking(
  payload: ConsultationBookingPayload,
): Promise<ConsultationBookingRecord> {
  const res = await apiFetch<{ consultation: ConsultationBookingRecord }>(
    '/public/consultations',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  return res.data.consultation;
}
