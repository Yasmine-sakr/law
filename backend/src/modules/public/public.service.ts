import { Course, type ICourse } from '../../models/Course';
import { Lawyer, type ILawyer } from '../../models/Lawyer';
import { Lesson } from '../../models/Lesson';
import { Service, type IService } from '../../models/Service';
import { AppError } from '../../utils/AppError';
import { assertValidObjectId } from '../../utils/validation';
import type { ListPublicCoursesQuery, ListPublicQuery } from './public.validation';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function getPublicHome(): Promise<{
  services: IService[];
  lawyers: ILawyer[];
  courses: ICourse[];
}> {
  const [services, lawyers, courses] = await Promise.all([
    Service.find({ isPublished: true, isFeatured: true })
      .select('title description image isFeatured displayOrder')
      .sort({ displayOrder: 1, createdAt: -1 })
      .limit(6),
    Lawyer.find({ isPublished: true, isFeatured: true })
      .select('name professionalTitle specialization experienceYears profileImage isFeatured displayOrder')
      .sort({ displayOrder: 1, createdAt: -1 })
      .limit(6),
    Course.find({ isPublished: true, isFeatured: true })
      .select('title slug description thumbnail instructorId instructorName duration pricingType price currency isFeatured')
      .populate({
        path: 'instructorId',
        match: { isPublished: true },
        select: 'name professionalTitle profileImage',
      })
      .sort({ createdAt: -1 })
      .limit(6),
  ]);

  return { services, lawyers, courses };
}

export async function listPublicServices(query: ListPublicQuery): Promise<{
  services: IService[];
  meta: PaginationMeta;
}> {
  const filter: Record<string, unknown> = { isPublished: true };
  if (query.featured !== undefined) {
    filter.isFeatured = query.featured === 'true';
  }

  const skip = (query.page - 1) * query.limit;

  const [services, total] = await Promise.all([
    Service.find(filter)
      .select('title description image isFeatured displayOrder')
      .sort({ displayOrder: 1, createdAt: -1 })
      .skip(skip)
      .limit(query.limit),
    Service.countDocuments(filter),
  ]);

  return {
    services,
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getPublicServiceById(id: string): Promise<IService> {
  assertValidObjectId(id, 'service');

  const service = await Service.findOne({ _id: id, isPublished: true }).select(
    'title description image isFeatured displayOrder',
  );
  if (!service) {
    throw new AppError('Service not found.', 404, 'NOT_FOUND');
  }

  return service;
}

export async function listPublicLawyers(query: ListPublicQuery): Promise<{
  lawyers: ILawyer[];
  meta: PaginationMeta;
}> {
  const filter: Record<string, unknown> = { isPublished: true };
  if (query.featured !== undefined) {
    filter.isFeatured = query.featured === 'true';
  }

  const skip = (query.page - 1) * query.limit;

  const [lawyers, total] = await Promise.all([
    Lawyer.find(filter)
      .select(
        'name professionalTitle bio specialization experienceYears qualifications profileImage isFeatured displayOrder',
      )
      .sort({ displayOrder: 1, createdAt: -1 })
      .skip(skip)
      .limit(query.limit),
    Lawyer.countDocuments(filter),
  ]);

  return {
    lawyers,
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getPublicLawyerById(id: string): Promise<ILawyer> {
  assertValidObjectId(id, 'lawyer');

  const lawyer = await Lawyer.findOne({ _id: id, isPublished: true }).select(
    'name professionalTitle bio specialization experienceYears qualifications profileImage isFeatured displayOrder',
  );
  if (!lawyer) {
    throw new AppError('Lawyer profile not found.', 404, 'NOT_FOUND');
  }

  return lawyer;
}

export async function listPublicCourses(query: ListPublicCoursesQuery): Promise<{
  courses: ICourse[];
  meta: PaginationMeta;
}> {
  const filter: Record<string, unknown> = { isPublished: true };

  if (query.pricingType) {
    filter.pricingType = query.pricingType;
  }

  if (query.featured !== undefined) {
    filter.isFeatured = query.featured === 'true';
  }

  if (query.search && query.search.length > 0) {
    const pattern = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { 'title.ar': pattern },
      { 'title.en': pattern },
      { 'description.ar': pattern },
      { 'description.en': pattern },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .select(
        'title slug description thumbnail instructorId instructorName duration pricingType price currency isFeatured',
      )
      .populate({
        path: 'instructorId',
        match: { isPublished: true },
        select: 'name professionalTitle specialization profileImage',
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit),
    Course.countDocuments(filter),
  ]);

  return {
    courses,
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getPublicCourseBySlug(slug: string): Promise<{
  course: ICourse;
  curriculumPreview: Array<{ _id: unknown; title: unknown; description?: unknown; order: number }>;
}> {
  const normalizedSlug = slug.trim().toLowerCase();

  const course = await Course.findOne({ slug: normalizedSlug, isPublished: true })
    .select(
      'title slug description thumbnail instructorId instructorName duration pricingType price currency isFeatured',
    )
    .populate({
      path: 'instructorId',
      match: { isPublished: true },
      select: 'name professionalTitle bio specialization experienceYears profileImage',
    });

  if (!course) {
    throw new AppError('Course not found.', 404, 'NOT_FOUND');
  }

  // Curriculum preview only: never expose sampleVideo or attachments on public routes
  const curriculumPreview = await Lesson.find({
    courseId: course._id,
    isPublished: true,
  })
    .select('title description order')
    .sort({ order: 1, createdAt: 1 });

  return { course, curriculumPreview };
}
