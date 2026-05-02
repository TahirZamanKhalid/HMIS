import { Router } from 'express';
import { insuranceController } from './insurance.controller';
import { authenticate } from '../../middleware/auth';
import { allowRoles } from '../../middleware/rbac';

const router = Router();
router.use(authenticate);

router.post('/schemes', allowRoles('INSURANCE_OFFICER', 'ADMIN'), insuranceController.createScheme.bind(insuranceController));
router.get('/schemes', insuranceController.listSchemes.bind(insuranceController));
router.put('/schemes/:id', allowRoles('INSURANCE_OFFICER', 'ADMIN'), insuranceController.updateScheme.bind(insuranceController));

router.post('/claims', allowRoles('INSURANCE_OFFICER', 'ADMIN', 'RECEPTIONIST'), insuranceController.submitClaim.bind(insuranceController));
router.get('/claims', insuranceController.listClaims.bind(insuranceController));
router.get('/claims/:id', insuranceController.getClaim.bind(insuranceController));
router.patch('/claims/:id/status', allowRoles('INSURANCE_OFFICER', 'ADMIN'), insuranceController.updateClaimStatus.bind(insuranceController));

export default router;
