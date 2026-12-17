import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middlewares/auth';
import * as dashboardController from './dashboard.controller';

export const adminDashboardRouter = Router();

adminDashboardRouter.use(requireAuth, requireAdmin);
adminDashboardRouter.get('/summary', dashboardController.getSummary);
