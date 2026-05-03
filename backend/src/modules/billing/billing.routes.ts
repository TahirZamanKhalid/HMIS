import { Router } from 'express';
import { billingController } from './billing.controller';
import { authenticate } from '../../middleware/auth';
import { allowRoles } from '../../middleware/rbac';

const router = Router();
router.use(authenticate);

router.post('/invoices', allowRoles('RECEPTIONIST', 'ACCOUNTANT', 'ADMIN'), billingController.createInvoice.bind(billingController));
router.get('/invoices', billingController.listInvoices.bind(billingController));
router.get('/invoices/:id', billingController.getInvoice.bind(billingController));
router.post('/invoices/:id/payments', allowRoles('RECEPTIONIST', 'ACCOUNTANT', 'ADMIN'), billingController.recordPayment.bind(billingController));
router.patch('/invoices/:id/cancel', allowRoles('RECEPTIONIST', 'ACCOUNTANT', 'ADMIN'), billingController.cancelInvoice.bind(billingController));
router.get('/dashboard', allowRoles('ACCOUNTANT', 'ADMIN', 'SUPER_ADMIN'), billingController.getDashboardStats.bind(billingController));

export default router;
