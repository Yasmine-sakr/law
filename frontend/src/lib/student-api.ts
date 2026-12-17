import { API_BASE_URL, apiFetch } from './api';
import type {
  EnrolledCourseItem,
  StudentCourseDetails,
  StudentLessonDetails,
  StudentProfile,
} from '@/types/student';

export async function fetchStudentProfile(): Promise<StudentProfile> {
  const res = await apiFetch<{ student: StudentProfile }>('/student/profile');
  return res.data.student;
}

export async function fetchStudentCourses(): Promise<EnrolledCourseItem[]> {
  const res = await apiFetch<{ courses: EnrolledCourseItem[] }>('/student/courses');
  return res.data.courses;
}

export async function fetchStudentCourseDetails(
  courseId: string,
): Promise<StudentCourseDetails> {
  const res = await apiFetch<StudentCourseDetails>(
    `/student/courses/${encodeURIComponent(courseId)}`,
  );
  return res.data;
}

export async function fetchStudentLessonDetails(
  lessonId: string,
): Promise<StudentLessonDetails> {
  const res = await apiFetch<{ lesson: StudentLessonDetails }>(
    `/student/lessons/${encodeURIComponent(lessonId)}`,
  );
  return res.data.lesson;
}

export function getStudentLessonVideoUrl(lessonId: string): string {
  return `${API_BASE_URL}/student/lessons/${encodeURIComponent(lessonId)}/video`;
}

export function getStudentLessonFileUrl(lessonId: string, fileId: string): string {
  return `${API_BASE_URL}/student/lessons/${encodeURIComponent(lessonId)}/files/${encodeURIComponent(fileId)}`;
}
