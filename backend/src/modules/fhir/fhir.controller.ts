import { Request, Response, NextFunction } from 'express';
import { prisma } from '../../config/database';
import { mapPatientToFHIR, mapEncounterToFHIR, mapObservationsToFHIR, mapMedicationRequestToFHIR, mapDiagnosticReportToFHIR, buildCapabilityStatement } from '../../utils/fhirMapper';
import { NotFoundError } from '../../middleware/errorHandler';

export class FhirController {
  async getCapabilityStatement(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      res.json(buildCapabilityStatement());
    } catch (err) { next(err); }
  }

  async getPatient(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const patient = await prisma.patient.findUnique({ where: { id: req.params.id } });
      if (!patient) throw new NotFoundError('Patient not found');
      res.json(mapPatientToFHIR(patient));
    } catch (err) { next(err); }
  }

  async getEncounter(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const appt = await prisma.appointment.findUnique({
        where: { id: req.params.id },
        include: { patient: true, doctor: true },
      });
      if (!appt) throw new NotFoundError('Encounter not found');
      res.json(mapEncounterToFHIR(appt));
    } catch (err) { next(err); }
  }

  async getObservation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const vitals = await prisma.vital.findMany({
        where: { consultationId: req.params.id },
        include: { consultation: { include: { patient: true } } },
      });
      if (!vitals.length) throw new NotFoundError('Observations not found');
      res.json(mapObservationsToFHIR(vitals));
    } catch (err) { next(err); }
  }

  async getMedicationRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const prescription = await prisma.prescription.findUnique({
        where: { id: req.params.id },
        include: {
          patient: true,
          doctor: true,
          items: { include: { drug: true } },
        },
      });
      if (!prescription) throw new NotFoundError('Medication request not found');
      res.json(mapMedicationRequestToFHIR(prescription));
    } catch (err) { next(err); }
  }

  async getDiagnosticReport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const order = await prisma.labOrder.findUnique({
        where: { id: req.params.id },
        include: {
          patient: true,
          doctor: true,
          items: { include: { test: true, results: true } },
        },
      });
      if (!order) throw new NotFoundError('Diagnostic report not found');
      res.json(mapDiagnosticReportToFHIR(order));
    } catch (err) { next(err); }
  }
}

export const fhirController = new FhirController();
