import { Router } from 'express';
import { laboratoryController } from './laboratory.controller';
import { authenticate } from '../../middleware/auth';
import { allowRoles } from '../../middleware/rbac';

const router = Router();
router.use(authenticate);

// Test catalog
router.post('/tests', allowRoles('LAB_TECHNICIAN', 'ADMIN'), laboratoryController.createTest.bind(laboratoryController));
router.get('/tests', laboratoryController.listTests.bind(laboratoryController));
router.put('/tests/:id', allowRoles('LAB_TECHNICIAN', 'ADMIN'), laboratoryController.updateTest.bind(laboratoryController));

// Lab orders
router.post('/orders', allowRoles('DOCTOR', 'ADMIN'), laboratoryController.createOrder.bind(laboratoryController));
router.get('/orders', laboratoryController.listOrders.bind(laboratoryController));
router.post('/orders/:id/collect', allowRoles('LAB_TECHNICIAN', 'ADMIN'), laboratoryController.markSampleCollected.bind(laboratoryController));
router.post('/orders/:id/results', allowRoles('LAB_TECHNICIAN', 'ADMIN'), laboratoryController.enterResults.bind(laboratoryController));
router.get('/orders/:id/results', laboratoryController.getResults.bind(laboratoryController));

// Patient history
router.get('/patients/:patientId/history', laboratoryController.getPatientLabHistory.bind(laboratoryController));

export default router;
