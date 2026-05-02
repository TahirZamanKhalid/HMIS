import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { laboratoryService } from './laboratory.service';
import { sendSuccess, sendCreated } from '../../utils/response';

const createTestSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  category: z.string().min(1),
  sampleType: z.string().min(1),
  normalRange: z.string().optional(),
  unit: z.string().optional(),
  price: z.number().positive(),
  turnaroundHours: z.number().int().positive().optional(),
  facilityId: z.string().uuid().optional(),
});

const createOrderSchema = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().uuid(),
  facilityId: z.string().uuid(),
  consultationId: z.string().uuid().optional(),
  admissionId: z.string().uuid().optional(),
  priority: z.enum(['ROUTINE', 'URGENT', 'STAT']).optional(),
  notes: z.string().optional(),
  tests: z.array(z.string().uuid()).min(1),
});

const enterResultsSchema = z.object({
  results: z.array(z.object({
    labOrderItemId: z.string().uuid(),
    result: z.string().min(1),
    referenceRange: z.string().optional(),
    unit: z.string().optional(),
    isAbnormal: z.boolean().optional(),
    remarks: z.string().optional(),
  })).min(1),
});

export class LaboratoryController {
  async createTest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createTestSchema.parse(req.body);
      const test = await laboratoryService.createTest(dto);
      sendCreated(res, test, 'Lab test created');
    } catch (err) { next(err); }
  }

  async listTests(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await laboratoryService.listTests(req.query as any);
      sendSuccess(res, result, 'Lab tests retrieved');
    } catch (err) { next(err); }
  }

  async updateTest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createTestSchema.partial().parse(req.body);
      const test = await laboratoryService.updateTest(req.params.id, dto);
      sendSuccess(res, test, 'Lab test updated');
    } catch (err) { next(err); }
  }

  async createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createOrderSchema.parse(req.body);
      const order = await laboratoryService.createOrder(dto);
      sendCreated(res, order, 'Lab order created');
    } catch (err) { next(err); }
  }

  async listOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await laboratoryService.listOrders(req.query as any);
      sendSuccess(res, result, 'Lab orders retrieved');
    } catch (err) { next(err); }
  }

  async markSampleCollected(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const order = await laboratoryService.markSampleCollected(req.params.id);
      sendSuccess(res, order, 'Sample marked as collected');
    } catch (err) { next(err); }
  }

  async enterResults(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = enterResultsSchema.parse(req.body);
      const order = await laboratoryService.enterResults(req.params.id, {
        ...dto,
        completedBy: req.user!.userId,
      });
      sendSuccess(res, order, 'Results entered successfully');
    } catch (err) { next(err); }
  }

  async getResults(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const order = await laboratoryService.getResults(req.params.id);
      sendSuccess(res, order, 'Lab results retrieved');
    } catch (err) { next(err); }
  }

  async getPatientLabHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await laboratoryService.getPatientLabHistory(req.params.patientId, req.query as any);
      sendSuccess(res, result, 'Patient lab history retrieved');
    } catch (err) { next(err); }
  }
}

export const laboratoryController = new LaboratoryController();
