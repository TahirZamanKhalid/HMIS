import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ipdService } from './ipd.service';
import { sendSuccess, sendCreated } from '../../utils/response';

const createAdmissionSchema = z.object({
  patientId: z.string().min(1),
  facilityId: z.string().uuid(),
  doctorId: z.string().uuid(),
  wardId: z.string().uuid(),
  bedId: z.string().uuid(),
  admissionType: z.enum(['EMERGENCY', 'ELECTIVE', 'TRANSFER']),
  chiefComplaint: z.string().min(1),
  admissionDiagnosis: z.string().min(1),
  expectedDischargeDate: z.string().optional(),
});

const nursingNoteSchema = z.object({
  noteType: z.enum(['GENERAL', 'MEDICATION', 'OBSERVATION', 'PROCEDURE']),
  content: z.string().min(1),
});

const dischargeSchema = z.object({
  doctorId: z.string().uuid(),
  dischargeType: z.enum([
    'RECOVERED',
    'REFERRED',
    'ABSCONDED',
    'DECEASED',
    'AGAINST_MEDICAL_ADVICE',
  ]),
  finalDiagnosis: z.string().min(1),
  treatmentSummary: z.string().min(1),
  dischargeInstructions: z.string().optional(),
  followUpDate: z.string().optional(),
});

export class IpdController {
  async admitPatient(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createAdmissionSchema.parse(req.body);
      const admission = await ipdService.admitPatient(dto);
      sendCreated(res, admission, 'Patient admitted successfully');
    } catch (err) { next(err); }
  }

  async listAdmissions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await ipdService.listAdmissions(req.query as any);
      sendSuccess(res, result, 'Admissions retrieved');
    } catch (err) { next(err); }
  }

  async getAdmission(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const admission = await ipdService.getAdmission(req.params.id);
      sendSuccess(res, admission, 'Admission details retrieved');
    } catch (err) { next(err); }
  }

  async updateAdmission(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createAdmissionSchema.partial().parse(req.body);
      const admission = await ipdService.updateAdmission(req.params.id, dto);
      sendSuccess(res, admission, 'Admission updated');
    } catch (err) { next(err); }
  }

  async addNursingNote(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = nursingNoteSchema.parse(req.body);
      const note = await ipdService.addNursingNote(req.params.id, {
        ...dto,
        nurseId: req.user!.userId,
      });
      sendCreated(res, note, 'Nursing note added');
    } catch (err) { next(err); }
  }

  async getNursingNotes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await ipdService.getNursingNotes(req.params.id, req.query as any);
      sendSuccess(res, result, 'Nursing notes retrieved');
    } catch (err) { next(err); }
  }

  async dischargePatient(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = dischargeSchema.parse(req.body);
      const summary = await ipdService.dischargePatient(req.params.id, dto);
      sendCreated(res, summary, 'Patient discharged successfully');
    } catch (err) { next(err); }
  }

  async getWards(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const wards = await ipdService.getWards(req.query.facilityId as string);
      sendSuccess(res, wards, 'Wards retrieved');
    } catch (err) { next(err); }
  }

  async getBeds(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const beds = await ipdService.getBeds(
        req.query.wardId as string,
        req.query.facilityId as string,
        req.query.status as string
      );
      sendSuccess(res, beds, 'Beds retrieved');
    } catch (err) { next(err); }
  }

  async updateBedStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = z
        .object({ status: z.enum(['AVAILABLE', 'OCCUPIED', 'MAINTENANCE']) })
        .parse(req.body);
      const bed = await ipdService.updateBedStatus(req.params.id, status);
      sendSuccess(res, bed, 'Bed status updated');
    } catch (err) { next(err); }
  }
}

export const ipdController = new IpdController();
