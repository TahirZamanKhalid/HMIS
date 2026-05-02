import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { insuranceService } from './insurance.service';
import { sendSuccess, sendCreated } from '../../utils/response';

const createSchemeSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  type: z.enum(['NHIF', 'PRIVATE', 'GOVERNMENT', 'DONOR']),
  coveragePercentage: z.number().min(0).max(100),
  maxAnnualCover: z.number().positive().optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  notes: z.string().optional(),
});

const submitClaimSchema = z.object({
  invoiceId: z.string().uuid(),
  patientId: z.string().uuid(),
  schemeId: z.string().uuid(),
  diagnosisCodes: z.array(z.string()).optional(),
  procedureCodes: z.array(z.string()).optional(),
  notes: z.string().optional(),
});

const updateClaimStatusSchema = z.object({
  status: z.enum(['PENDING', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PAID']),
  approvedAmount: z.number().positive().optional(),
  rejectionReason: z.string().optional(),
});

export class InsuranceController {
  async createScheme(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createSchemeSchema.parse(req.body);
      const scheme = await insuranceService.createScheme(dto);
      sendCreated(res, scheme, 'Insurance scheme created');
    } catch (err) { next(err); }
  }

  async listSchemes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await insuranceService.listSchemes(req.query as any);
      sendSuccess(res, result, 'Insurance schemes retrieved');
    } catch (err) { next(err); }
  }

  async updateScheme(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createSchemeSchema.partial().parse(req.body);
      const scheme = await insuranceService.updateScheme(req.params.id, dto);
      sendSuccess(res, scheme, 'Insurance scheme updated');
    } catch (err) { next(err); }
  }

  async submitClaim(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = submitClaimSchema.parse(req.body);
      const claim = await insuranceService.submitClaim({ ...dto, submittedBy: req.user!.userId });
      sendCreated(res, claim, 'Claim submitted successfully');
    } catch (err) { next(err); }
  }

  async listClaims(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await insuranceService.listClaims(req.query as any);
      sendSuccess(res, result, 'Claims retrieved');
    } catch (err) { next(err); }
  }

  async getClaim(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const claim = await insuranceService.getClaim(req.params.id);
      sendSuccess(res, claim, 'Claim retrieved');
    } catch (err) { next(err); }
  }

  async updateClaimStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = updateClaimStatusSchema.parse(req.body);
      const claim = await insuranceService.updateClaimStatus(req.params.id, dto.status, dto.approvedAmount, dto.rejectionReason);
      sendSuccess(res, claim, 'Claim status updated');
    } catch (err) { next(err); }
  }
}

export const insuranceController = new InsuranceController();
