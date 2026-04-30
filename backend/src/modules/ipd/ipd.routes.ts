import { Router } from 'express';
import { ipdController } from './ipd.controller';
import { authenticate } from '../../middleware/auth';
import { allowRoles } from '../../middleware/rbac';

const router = Router();

router.use(authenticate);

// ─── Admissions ───────────────────────────────────────────────────────────────
router.post(
  '/admissions',
  allowRoles('DOCTOR', 'ADMIN', 'RECEPTIONIST'),
  ipdController.admitPatient.bind(ipdController)
);

router.get('/admissions', ipdController.listAdmissions.bind(ipdController));

router.get('/admissions/:id', ipdController.getAdmission.bind(ipdController));

router.put(
  '/admissions/:id',
  allowRoles('DOCTOR', 'ADMIN', 'NURSE'),
  ipdController.updateAdmission.bind(ipdController)
);

router.post(
  '/admissions/:id/nursing-notes',
  allowRoles('NURSE', 'DOCTOR', 'ADMIN'),
  ipdController.addNursingNote.bind(ipdController)
);

router.get(
  '/admissions/:id/nursing-notes',
  ipdController.getNursingNotes.bind(ipdController)
);

router.post(
  '/admissions/:id/discharge',
  allowRoles('DOCTOR', 'ADMIN'),
  ipdController.dischargePatient.bind(ipdController)
);

// ─── Wards ─────────────────────────────────────────────────────────────────────
router.get('/wards', ipdController.getWards.bind(ipdController));

// ─── Beds ──────────────────────────────────────────────────────────────────────
router.get('/beds', ipdController.getBeds.bind(ipdController));

router.put(
  '/beds/:id/status',
  allowRoles('ADMIN', 'NURSE', 'DOCTOR'),
  ipdController.updateBedStatus.bind(ipdController)
);

export default router;
