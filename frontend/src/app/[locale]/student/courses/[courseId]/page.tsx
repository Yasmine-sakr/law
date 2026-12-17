import { isValidLocale, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { StudentCourseView } from '@/components/features/student/StudentCourseView';

export default async function StudentCoursePage({
  params,
}: {
  params: Promise<{ locale: string; courseId: string }>;
}) {
  const { locale: rawLocale, courseId } = await params;
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : 'ar';
  const dict = getDictionary(locale);

  return (
    <AuthGuard locale={locale} dict={dict} requiredRole="student">
      <StudentCourseView courseId={courseId} locale={locale} dict={dict} />
    </AuthGuard>
  );
}
