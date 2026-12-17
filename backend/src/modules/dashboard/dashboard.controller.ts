import type { Request, Response } from 'express';
import * as dashboardService from './dashboard.service';

export async function getSummary(_req: Request, res: Response): Promise<void> {
  const summary = await dashboardService.getAdminDashboardSummary();
  res.status(200).json({
    success: true,
    message: 'Dashboard summary fetched successfully.',
    data: { summary },
  });
}
