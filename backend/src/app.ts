import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { getDbStatus } from './config/db';
import { notFoundHandler } from './middlewares/notFound';
import { errorHandler } from './middlewares/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { mediaRouter } from './modules/media/media.routes';
import { adminServicesRouter } from './modules/services/services.routes';
import { adminLawyersRouter } from './modules/lawyers/lawyers.routes';
import { adminCoursesRouter } from './modules/courses/courses.routes';
import {
  adminCourseLessonsRouter,
  adminLessonsRouter,
  studentLessonMediaRouter,
} from './modules/lessons/lessons.routes';
import { adminStudentsRouter } from './modules/students/students.routes';
import { adminEnrollmentsRouter } from './modules/enrollments/enrollments.routes';
import {
  adminConsultationsRouter,
  publicConsultationsRouter,
} from './modules/consultations/consultations.routes';
import { adminDashboardRouter } from './modules/dashboard/dashboard.routes';
import { publicRouter } from './modules/public/public.routes';
import { studentRouter } from './modules/student/student.routes';

export const app = express();

// Security headers & CORS
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  }),
);

// Body & cookie parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check endpoint
app.get('/api/v1/health', (_req, res) => {
  const dbStatus = getDbStatus();
  res.status(200).json({
    success: true,
    message: 'API is running',
    data: {
      status: 'ok',
      environment: env.NODE_ENV,
      database: dbStatus,
      timestamp: new Date().toISOString(),
    },
  });
});

// API Routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/media', mediaRouter);
app.use('/api/v1/admin/services', adminServicesRouter);
app.use('/api/v1/admin/lawyers', adminLawyersRouter);
app.use('/api/v1/admin/courses', adminCoursesRouter);
app.use('/api/v1/admin/courses/:courseId/lessons', adminCourseLessonsRouter);
app.use('/api/v1/admin/lessons', adminLessonsRouter);
app.use('/api/v1/admin/students', adminStudentsRouter);
app.use('/api/v1/admin/enrollments', adminEnrollmentsRouter);
app.use('/api/v1/public/consultations', publicConsultationsRouter);
app.use('/api/v1/public', publicRouter);
app.use('/api/v1/admin/consultations', adminConsultationsRouter);
app.use('/api/v1/admin/dashboard', adminDashboardRouter);
app.use('/api/v1/student/lessons', studentLessonMediaRouter);
app.use('/api/v1/student', studentRouter);

// 404 & centralized error handlers
app.use(notFoundHandler);
app.use(errorHandler);
