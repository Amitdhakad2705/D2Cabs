import { Router } from 'express';
import { validateCoupon } from '../controllers/coupon.controller.js';
import { quote } from '../controllers/fare.controller.js';
import { quoteLimiter } from '../middleware/rateLimiters.js';

const router = Router();
router.post('/quote', quoteLimiter, quote); // public: the homepage needs prices before login
router.post('/validate-coupon', quoteLimiter, validateCoupon);

export default router;
