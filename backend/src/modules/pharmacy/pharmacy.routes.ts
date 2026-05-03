import { Router } from 'express';
import { pharmacyController } from './pharmacy.controller';
import { authenticate } from '../../middleware/auth';
import { allowRoles } from '../../middleware/rbac';

const router = Router();

router.use(authenticate);

router.get('/dashboard', pharmacyController.getDashboardStats.bind(pharmacyController));

// ─── Drug Categories ───────────────────────────────────────────────────────────
router.post(
  '/categories',
  allowRoles('PHARMACIST', 'ADMIN'),
  pharmacyController.createCategory.bind(pharmacyController)
);
router.get('/categories', pharmacyController.listCategories.bind(pharmacyController));

// ─── Drugs ─────────────────────────────────────────────────────────────────────
router.post(
  '/drugs',
  allowRoles('PHARMACIST', 'ADMIN'),
  pharmacyController.createDrug.bind(pharmacyController)
);
router.get('/drugs', pharmacyController.listDrugs.bind(pharmacyController));
router.get('/drugs/:id', pharmacyController.getDrug.bind(pharmacyController));
router.put(
  '/drugs/:id',
  allowRoles('PHARMACIST', 'ADMIN'),
  pharmacyController.updateDrug.bind(pharmacyController)
);

// ─── Inventory ─────────────────────────────────────────────────────────────────
router.post(
  '/inventory',
  allowRoles('PHARMACIST', 'ADMIN'),
  pharmacyController.addInventory.bind(pharmacyController)
);
router.get('/inventory', pharmacyController.listInventory.bind(pharmacyController));
router.get(
  '/inventory/expiring',
  pharmacyController.getExpiringDrugs.bind(pharmacyController)
);

// ─── Dispensing ────────────────────────────────────────────────────────────────
router.post(
  '/dispensing',
  allowRoles('PHARMACIST', 'ADMIN'),
  pharmacyController.dispensePrescription.bind(pharmacyController)
);
router.get('/dispensing', pharmacyController.listDispensing.bind(pharmacyController));

// ─── Pending Prescriptions ────────────────────────────────────────────────────
router.get(
  '/prescriptions/pending',
  pharmacyController.getPendingPrescriptions.bind(pharmacyController)
);

export default router;
