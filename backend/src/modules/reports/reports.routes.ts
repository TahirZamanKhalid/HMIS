import { Router } from 'express';
import { reportsController } from './reports.controller';
import { authenticate } from '../../middleware/auth';
import { allowRoles } from '../../middleware/rbac';

const router = Router();
router.use(authenticate);
router.use(allowRoles('ADMIN', 'SUPER_ADMIN', 'ACCOUNTANT', 'DOCTOR'));

router.get('/opd', reportsController.getOPDReport.bind(reportsController));
router.get('/ipd', reportsController.getIPDReport.bind(reportsController));
router.get('/financial', reportsController.getFinancialReport.bind(reportsController));
router.get('/morbidity', reportsController.getMorbidityReport.bind(reportsController));
router.get('/inventory', reportsController.getInventoryReport.bind(reportsController));

export default router;
