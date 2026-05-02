import { Router } from 'express';
import { fhirController } from './fhir.controller';
import { optionalAuth } from '../../middleware/auth';

const router = Router();

router.get('/metadata', fhirController.getCapabilityStatement.bind(fhirController));
router.get('/Patient/:id', optionalAuth, fhirController.getPatient.bind(fhirController));
router.get('/Encounter/:id', optionalAuth, fhirController.getEncounter.bind(fhirController));
router.get('/Observation/:id', optionalAuth, fhirController.getObservation.bind(fhirController));
router.get('/MedicationRequest/:id', optionalAuth, fhirController.getMedicationRequest.bind(fhirController));
router.get('/DiagnosticReport/:id', optionalAuth, fhirController.getDiagnosticReport.bind(fhirController));

export default router;
