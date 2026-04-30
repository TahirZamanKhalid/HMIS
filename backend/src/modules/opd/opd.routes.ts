import { Router } from 'express';
import { opdController } from './opd.controller';
import { authenticate } from '../../middleware/auth';
import { allowRoles } from '../../middleware/rbac';

const router = Router();

router.use(authenticate);

// ─── Appointments ──────────────────────────────────────────────────────────────
router.post(
  '/appointments',
  allowRoles('RECEPTIONIST', 'ADMIN', 'DOCTOR', 'NURSE'),
  opdController.createAppointment.bind(opdController)
);

router.get('/appointments', opdController.listAppointments.bind(opdController));

router.put(
  '/appointments/:id/status',
  allowRoles('RECEPTIONIST', 'ADMIN', 'DOCTOR', 'NURSE'),
  opdController.updateAppointmentStatus.bind(opdController)
);

// GET /api/opd/queue - today's OPD queue
router.get('/queue', opdController.getTodayQueue.bind(opdController));

// ─── Consultations ─────────────────────────────────────────────────────────────
router.post(
  '/consultations',
  allowRoles('DOCTOR', 'ADMIN'),
  opdController.createConsultation.bind(opdController)
);

router.get('/consultations/:id', opdController.getConsultation.bind(opdController));

router.put(
  '/consultations/:id',
  allowRoles('DOCTOR', 'ADMIN'),
  opdController.updateConsultation.bind(opdController)
);

router.post(
  '/consultations/:id/complete',
  allowRoles('DOCTOR', 'ADMIN'),
  opdController.completeConsultation.bind(opdController)
);

// POST /api/opd/consultations/:id/vitals
router.post(
  '/consultations/:id/vitals',
  allowRoles('DOCTOR', 'NURSE', 'ADMIN'),
  opdController.recordVitals.bind(opdController)
);

// POST /api/opd/consultations/:id/diagnoses
router.post(
  '/consultations/:id/diagnoses',
  allowRoles('DOCTOR', 'ADMIN'),
  opdController.addDiagnosis.bind(opdController)
);

// POST /api/opd/consultations/:id/prescriptions
router.post(
  '/consultations/:id/prescriptions',
  allowRoles('DOCTOR', 'ADMIN'),
  opdController.createPrescription.bind(opdController)
);

export default router;
