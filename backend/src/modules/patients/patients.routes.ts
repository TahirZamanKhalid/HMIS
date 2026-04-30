import { Router } from 'express';
import { patientsController } from './patients.controller';
import { authenticate } from '../../middleware/auth';
import { allowRoles } from '../../middleware/rbac';

const router = Router();

router.use(authenticate);

// POST /api/patients - register new patient
router.post(
  '/',
  allowRoles('RECEPTIONIST', 'ADMIN', 'DOCTOR', 'NURSE'),
  patientsController.createPatient.bind(patientsController)
);

// GET /api/patients - list patients
router.get('/', patientsController.listPatients.bind(patientsController));

// GET /api/patients/:id - patient profile
router.get('/:id', patientsController.getPatient.bind(patientsController));

// PUT /api/patients/:id - update patient
router.put(
  '/:id',
  allowRoles('RECEPTIONIST', 'ADMIN', 'DOCTOR'),
  patientsController.updatePatient.bind(patientsController)
);

// GET /api/patients/:id/visits - OPD visit history
router.get('/:id/visits', patientsController.getPatientVisits.bind(patientsController));

// GET /api/patients/:id/admissions - IPD admissions
router.get('/:id/admissions', patientsController.getPatientAdmissions.bind(patientsController));

// GET /api/patients/:id/invoices - billing history
router.get('/:id/invoices', patientsController.getPatientInvoices.bind(patientsController));

// POST /api/patients/:id/insurance - add insurance
router.post(
  '/:id/insurance',
  allowRoles('RECEPTIONIST', 'ADMIN', 'INSURANCE_OFFICER'),
  patientsController.addPatientInsurance.bind(patientsController)
);

export default router;
