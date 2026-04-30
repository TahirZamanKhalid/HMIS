import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { patientsService } from './patients.service';
import { sendSuccess, sendCreated } from '../../utils/response';

const createPatientSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  dateOfBirth: z.string().refine((d) => !isNaN(Date.parse(d)), 'Invalid date of birth'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  bloodGroup: z
    .enum(['A_POSITIVE', 'A_NEGATIVE', 'B_POSITIVE', 'B_NEGATIVE', 'AB_POSITIVE', 'AB_NEGATIVE', 'O_POSITIVE', 'O_NEGATIVE', 'UNKNOWN'])
    .optional(),
  maritalStatus: z.enum(['SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED', 'SEPARATED']).optional(),
  nationalId: z.string().optional(),
  phone: z.string().min(7, 'Valid phone number required'),
  email: z.string().email().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  emergencyContactRelation: z.string().optional(),
});

const addInsuranceSchema = z.object({
  insuranceSchemeId: z.string().uuid(),
  membershipNumber: z.string().min(1),
  startDate: z.string().refine((d) => !isNaN(Date.parse(d)), 'Invalid start date'),
  endDate: z.string().optional(),
  isPrimary: z.boolean().optional(),
});

export class PatientsController {
  async createPatient(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createPatientSchema.parse(req.body);
      const patient = await patientsService.createPatient(dto);
      sendCreated(res, patient, 'Patient registered successfully');
    } catch (err) { next(err); }
  }

  async listPatients(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await patientsService.listPatients(req.query as any);
      sendSuccess(res, result, 'Patients retrieved');
    } catch (err) { next(err); }
  }

  async getPatient(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const patient = await patientsService.getPatient(req.params.id);
      sendSuccess(res, patient, 'Patient retrieved');
    } catch (err) { next(err); }
  }

  async updatePatient(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createPatientSchema.partial().parse(req.body);
      const patient = await patientsService.updatePatient(req.params.id, dto);
      sendSuccess(res, patient, 'Patient updated successfully');
    } catch (err) { next(err); }
  }

  async getPatientVisits(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await patientsService.getPatientVisits(req.params.id, req.query as any);
      sendSuccess(res, result, 'Patient visits retrieved');
    } catch (err) { next(err); }
  }

  async getPatientAdmissions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await patientsService.getPatientAdmissions(req.params.id, req.query as any);
      sendSuccess(res, result, 'Patient admissions retrieved');
    } catch (err) { next(err); }
  }

  async getPatientInvoices(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await patientsService.getPatientInvoices(req.params.id, req.query as any);
      sendSuccess(res, result, 'Patient invoices retrieved');
    } catch (err) { next(err); }
  }

  async addPatientInsurance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = addInsuranceSchema.parse(req.body);
      const insurance = await patientsService.addPatientInsurance(req.params.id, dto);
      sendCreated(res, insurance, 'Insurance added to patient');
    } catch (err) { next(err); }
  }
}

export const patientsController = new PatientsController();
