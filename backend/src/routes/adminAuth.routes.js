import { Router } from 'express';
import {
  adminChangePassword,
  adminForgotPassword,
  adminResetPassword,
  adminUpdateProfile,
} from '../controllers/account.controller.js';
import { adminLogin, adminLogout, adminMe } from '../controllers/auth.controller.js';
import { requireAdmin } from '../middleware/auth.js';
import { forgotLimiter, loginLimiter, resetLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.post('/login', loginLimiter, adminLogin);
router.post('/logout', adminLogout);
router.post('/forgot-password', forgotLimiter, adminForgotPassword);
router.post('/reset-password', resetLimiter, adminResetPassword);
router.get('/me', requireAdmin, adminMe);
router.put('/profile', requireAdmin, adminUpdateProfile);
router.post('/change-password', requireAdmin, adminChangePassword);

export default router;
