import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { billingService } from './billing.service';
import { sendSuccess, sendCreated } from '../../utils/response';

const createInvoiceSchema = z.object({
  patientId: z.string().min(1),
  facilityId: z.string().uuid(),
  visitType: z.enum(['OPD', 'IPD', 'EMERGENCY']),
  consultationId: z.string().uuid().optional(),
  admissionId: z.string().uuid().optional(),
  dueDate: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(z.object({
    itemType: z.enum(['CONSULTATION', 'PROCEDURE', 'MEDICATION', 'LAB_TEST', 'BED_CHARGE', 'NURSING_CHARGE', 'OTHER']),
    description: z.string().min(1),
    quantity: z.number().int().positive(),
    unitPrice: z.number().positive(),
    discount: z.number().min(0).optional(),
  })).min(1),
  discount: z.number().min(0).optional(),
  taxAmount: z.number().min(0).optional(),
});

const recordPaymentSchema = z.object({
  patientId: z.string().uuid(),
  amount: z.number().positive(),
  paymentMethod: z.enum(['CASH', 'CARD', 'MOBILE_MONEY', 'INSURANCE', 'CHEQUE', 'BANK_TRANSFER']),
  referenceNumber: z.string().optional(),
  notes: z.string().optional(),
});

export class BillingController {
  async createInvoice(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createInvoiceSchema.parse(req.body);
      const invoice = await billingService.createInvoice({ ...dto, createdBy: req.user!.userId });
      sendCreated(res, invoice, 'Invoice created successfully');
    } catch (err) { next(err); }
  }

  async listInvoices(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await billingService.listInvoices(req.query as any);
      sendSuccess(res, result, 'Invoices retrieved');
    } catch (err) { next(err); }
  }

  async getInvoice(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const invoice = await billingService.getInvoice(req.params.id);
      sendSuccess(res, invoice, 'Invoice retrieved');
    } catch (err) { next(err); }
  }

  async cancelInvoice(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const invoice = await billingService.cancelInvoice(req.params.id);
      sendSuccess(res, invoice, 'Invoice cancelled');
    } catch (err) { next(err); }
  }

  async recordPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = recordPaymentSchema.parse(req.body);
      const payment = await billingService.recordPayment(req.params.id, { ...dto, receivedBy: req.user!.userId });
      sendCreated(res, payment, 'Payment recorded successfully');
    } catch (err) { next(err); }
  }

  async getDashboardStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const stats = await billingService.getDashboardStats(req.query.facilityId as string);
      sendSuccess(res, stats, 'Billing stats retrieved');
    } catch (err) { next(err); }
  }
}

export const billingController = new BillingController();
