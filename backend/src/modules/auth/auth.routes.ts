import { Router } from 'express';
import { authController } from './auth.controller';
import { authenticate } from '../../middleware/auth';

const router = Router();

// POST /api/auth/login
router.post('/login', authController.login.bind(authController));

// POST /api/auth/refresh
router.post('/refresh', authController.refresh.bind(authController));

// POST /api/auth/logout (protected)
router.post('/logout', authenticate, authController.logout.bind(authController));

// GET /api/auth/me (protected)
router.get('/me', authenticate, authController.me.bind(authController));

// PATCH /api/auth/me (protected)
router.patch('/me', authenticate, authController.updateProfile.bind(authController));

// POST /api/auth/change-password (protected)
router.post(
  '/change-password',
  authenticate,
  authController.changePassword.bind(authController)
);

export default router;
