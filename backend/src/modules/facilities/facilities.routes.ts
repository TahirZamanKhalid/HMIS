import { Router } from 'express';
import { facilitiesController } from './facilities.controller';
import { authenticate } from '../../middleware/auth';
import { allowRoles } from '../../middleware/rbac';

const router = Router();

// All routes require authentication
router.use(authenticate);

// ─── Facilities ────────────────────────────────────────────────────────────────
router.post('/', allowRoles('ADMIN'), facilitiesController.createFacility.bind(facilitiesController));
router.get('/', facilitiesController.listFacilities.bind(facilitiesController));
router.get('/:id', facilitiesController.getFacility.bind(facilitiesController));
router.put('/:id', allowRoles('ADMIN'), facilitiesController.updateFacility.bind(facilitiesController));
router.delete('/:id', allowRoles('ADMIN'), facilitiesController.deactivateFacility.bind(facilitiesController));

// ─── Departments ───────────────────────────────────────────────────────────────
router.post('/departments', allowRoles('ADMIN'), facilitiesController.createDepartment.bind(facilitiesController));
router.get('/departments', facilitiesController.listDepartments.bind(facilitiesController));
router.put('/departments/:id', allowRoles('ADMIN'), facilitiesController.updateDepartment.bind(facilitiesController));

// ─── Wards ─────────────────────────────────────────────────────────────────────
router.post('/wards', allowRoles('ADMIN'), facilitiesController.createWard.bind(facilitiesController));
router.get('/wards', facilitiesController.listWards.bind(facilitiesController));
router.put('/wards/:id', allowRoles('ADMIN'), facilitiesController.updateWard.bind(facilitiesController));

// ─── Beds ──────────────────────────────────────────────────────────────────────
router.post('/beds', allowRoles('ADMIN'), facilitiesController.createBed.bind(facilitiesController));
router.get('/beds', facilitiesController.listBeds.bind(facilitiesController));
router.put('/beds/:id/status', allowRoles('ADMIN', 'NURSE', 'DOCTOR'), facilitiesController.updateBedStatus.bind(facilitiesController));

// ─── Users ─────────────────────────────────────────────────────────────────────
router.post('/users', allowRoles('ADMIN'), facilitiesController.createUser.bind(facilitiesController));
router.get('/users', allowRoles('ADMIN'), facilitiesController.listUsers.bind(facilitiesController));
router.get('/users/:id', allowRoles('ADMIN'), facilitiesController.getUser.bind(facilitiesController));
router.put('/users/:id', allowRoles('ADMIN'), facilitiesController.updateUser.bind(facilitiesController));

// ─── Roles ─────────────────────────────────────────────────────────────────────
router.get('/roles', allowRoles('ADMIN'), facilitiesController.listRoles.bind(facilitiesController));

export default router;
