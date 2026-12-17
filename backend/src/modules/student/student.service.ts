import { Course } from '../../models/Course';
import { Enrollment } from '../../models/Enrollment';
import { Lesson } from '../../models/Lesson';
import { User } from '../../models/User';
import { AppError } from '../../utils/AppError';
import { assertValidObjectId } from '../../utils/validation';
import { getAuthorizedStudentLesson } from '../lessons/lessons.service';

export async function getStudentProfile(studentId: string) {
  const student = await User.findOne({ _id: studentId, role: 'student' }).select(
    'fullName username email role approvalStatus isActive createdAt',
  );
  if (!student) {
    throw new AppError('Student profile not found.', 404, 'NOT_FOUND');
  }
  return student;
}

export async function listStudentEnrolledCourses(studentId: string) {
  const enrollments = await Enrollment.find({
    studentId,
    status: 'active',
  })
    .populate({
      path: 'courseId',
      match: { isPublished: true },
      select:
        'title slug description thumbnail instructorId instructorName duration pricingType price currency isPublished',
      populate: {
        path: 'instructorId',
        match: { isPublished: true },
        select: 'name professionalTitle profileImage',
      },
    })
    .sort({ enrolledAt: -1, createdAt: -1 });

  return enrollments
    .filter((enrollment) => enrollment.courseId !== null && enrollment.courseId !== undefined)
    .map((enrollment) => ({
      enrollmentId: enrollment._id,
      status: enrollment.status,
      enrolledAt: enrollment.enrolledAt,
      course: enrollment.courseId,
    }));
}

export async function getStudentEnrolledCourseDetails(studentId: string, courseId: string) {
  assertValidObjectId(courseId, 'course');

  const course = await Course.findOne({ _id: courseId, isPublished: true })
    .select(
      'title slug description thumbnail instructorId instructorName duration pricingType price currency isPublished',
    )
    .populate({
      path: 'instructorId',
      match: { isPublished: true },
      select: 'name professionalTitle bio specialization experienceYears profileImage',
    });

  if (!course) {
    throw new AppError('Course not found.', 404, 'NOT_FOUND');
  }

  const enrollment = await Enrollment.findOne({
    studentId,
    courseId,
    status: 'active',
  }).select('status enrolledAt');

  if (!enrollment) {
    throw new AppError('You are not enrolled in this course.', 403, 'NOT_ENROLLED');
  }

  const lessons = await Lesson.find({
    courseId,
    isPublished: true,
  })
    .select('title description order sampleVideo attachments')
    .sort({ order: 1, createdAt: 1 });

  const formattedLessons = lessons.map((lesson) => ({
    _id: lesson._id,
    title: lesson.title,
    description: lesson.description,
    order: lesson.order,
    hasVideo: Boolean(lesson.sampleVideo?.storageKey),
    attachmentsCount: lesson.attachments?.length ?? 0,
  }));

  return {
    course,
    enrollment: {
      status: enrollment.status,
      enrolledAt: enrollment.enrolledAt,
    },
    lessons: formattedLessons,
  };
}

export async function getStudentLessonDetails(studentId: string, lessonId: string) {
  const lesson = await getAuthorizedStudentLesson(studentId, lessonId);

  return {
    _id: lesson._id,
    courseId: lesson.courseId,
    title: lesson.title,
    description: lesson.description,
    order: lesson.order,
    hasVideo: Boolean(lesson.sampleVideo?.storageKey),
    sampleVideo: lesson.sampleVideo
      ? {
          originalName: lesson.sampleVideo.originalName,
          mimeType: lesson.sampleVideo.mimeType,
          size: lesson.sampleVideo.size,
        }
      : undefined,
    attachments: (lesson.attachments ?? []).map((att) => ({
      _id: att._id,
      title: att.title,
      originalName: att.originalName,
      mimeType: att.mimeType,
      size: att.size,
    })),
  };
}
