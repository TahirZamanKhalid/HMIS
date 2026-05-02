import { Request, Response, NextFunction } from 'express';
import { reportsService } from './reports.service';
import { sendSuccess } from '../../utils/response';

export class ReportsController {
  async getOPDReport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const report = await reportsService.getOPDReport(req.query as any);
      sendSuccess(res, report, 'OPD report generated');
    } catch (err) { next(err); }
  }

  async getIPDReport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const report = await reportsService.getIPDReport(req.query as any);
      sendSuccess(res, report, 'IPD report generated');
    } catch (err) { next(err); }
  }

  async getFinancialReport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const report = await reportsService.getFinancialReport(req.query as any);
      sendSuccess(res, report, 'Financial report generated');
    } catch (err) { next(err); }
  }

  async getMorbidityReport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const report = await reportsService.getMorbidityReport(req.query as any);
      sendSuccess(res, report, 'Morbidity report generated');
    } catch (err) { next(err); }
  }

  async getInventoryReport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const report = await reportsService.getInventoryReport(req.query as any);
      sendSuccess(res, report, 'Inventory report generated');
    } catch (err) { next(err); }
  }
}

export const reportsController = new ReportsController();
