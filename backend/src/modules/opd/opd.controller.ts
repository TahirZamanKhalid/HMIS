import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { opdService } from './opd.service';
import { sendSuccess, sendCreated } from '../../utils/response';

const createAppointmentSchema = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().uuid(),
  facilityId: z.string().uuid(),
  departmentId: z.string().uuid().optional(),
  appointmentDate: z.string().refine((d) => !isNaN(Date.parse(d)), 'Invalid date'),
  appointmentTime: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be HH:MM format'),
  type: z.enum(['NEW', 'FOLLOW_UP', 'REFERRAL', 'EMERGENCY']).optional(),
  chiefComplaint: z.string().optional(),
  notes: z.string().optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW']),
  notes: z.string().optional(),
});

const createConsultationSchema = z.object({
  appointmentId: z.string().uuid().optional(),
  patientId: z.string().min(1),
  doctorId: z.string().uuid(),
  facilityId: z.string().uuid(),
  subjective: z.string().optional(),
  objective: z.string().optional(),
  assessment: z.string().optional(),
  plan: z.string().optional(),
  referredToId: z.string().uuid().optional(),
  referralReason: z.string().optional(),
  followUpDate: z.string().optional(),
});

const recordVitalsSchema = z.object({
  temperature: z.number().min(30).max(45).optional(),
  pulse: z.number().int().min(20).max(300).optional(),
  bloodPressureSystolic: z.number().int().min(50).max(300).optional(),
  bloodPressureDiastolic: z.number().int().min(20).max(200).optional(),
  respiratoryRate: z.number().int().min(5).max(60).optional(),
  oxygenSaturation: z.number().min(50).max(100).optional(),
  weight: z.number().min(0.5).max(500).optional(),
  height: z.number().min(20).max(250).optional(),
  bloodGlucose: z.number().min(0).max(2000).optional(),
});

const addDiagnosisSchema = z.object({
  icdCode: z.string().min(1),
  icdDescription: z.string().min(1),
  type: z.enum(['PRIMARY', 'SECONDARY', 'DIFFERENTIAL']),
  notes: z.string().optional(),
});

const createPrescriptionSchema = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().uuid(),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        drugId: z.string().uuid(),
        quantity: z.number().int().positive(),
        dosage: z.string().min(1),
        frequency: z.string().min(1),
        duration: z.string().min(1),
        instructions: z.string().optional(),
      })
    )
    .min(1, 'At least one item required'),
});

export class OpdController {
  async createAppointment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createAppointmentSchema.parse(req.body);
      const appointment = await opdService.createAppointment(dto);
      sendCreated(res, appointment, 'Appointment booked successfully');
    } catch (err) { next(err); }
  }

  async listAppointments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await opdService.listAppointments(req.query as any);
      sendSuccess(res, result, 'Appointments retrieved');
    } catch (err) { next(err); }
  }

  async updateAppointmentStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status, notes } = updateStatusSchema.parse(req.body);
      const appointment = await opdService.updateAppointmentStatus(req.params.id, status, notes);
      sendSuccess(res, appointment, 'Appointment status updated');
    } catch (err) { next(err); }
  }

  async getTodayQueue(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await opdService.getTodayQueue(
        req.query.facilityId as string,
        req.query.doctorId as string
      );
      sendSuccess(res, result, "Today's OPD queue retrieved");
    } catch (err) { next(err); }
  }

  async createConsultation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createConsultationSchema.parse(req.body);
      const consultation = await opdService.createConsultation(dto);
      sendCreated(res, consultation, 'Consultation created successfully');
    } catch (err) { next(err); }
  }

  async getConsultation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const consultation = await opdService.getConsultation(req.params.id);
      sendSuccess(res, consultation, 'Consultation retrieved');
    } catch (err) { next(err); }
  }

  async updateConsultation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createConsultationSchema.partial().parse(req.body);
      const consultation = await opdService.updateConsultation(req.params.id, dto);
      sendSuccess(res, consultation, 'Consultation updated');
    } catch (err) { next(err); }
  }

  async completeConsultation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const consultation = await opdService.completeConsultation(req.params.id);
      sendSuccess(res, consultation, 'Consultation completed');
    } catch (err) { next(err); }
  }

  async recordVitals(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = recordVitalsSchema.parse(req.body);
      const { patientId } = z.object({ patientId: z.string().min(1) }).parse(req.body);

      const vital = await opdService.recordVitals(req.params.id, {
        ...data,
        patientId,
        recordedBy: req.user!.userId,
      });
      sendCreated(res, vital, 'Vitals recorded successfully');
    } catch (err) { next(err); }
  }

  async addDiagnosis(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = addDiagnosisSchema.parse(req.body);
      const diagnosis = await opdService.addDiagnosis(req.params.id, dto);
      sendCreated(res, diagnosis, 'Diagnosis added');
    } catch (err) { next(err); }
  }

  async createPrescription(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = createPrescriptionSchema.parse(req.body);
      const prescription = await opdService.createPrescription(req.params.id, dto);
      sendCreated(res, prescription, 'Prescription created');
    } catch (err) { next(err); }
  }
}

export const opdController = new OpdController();
