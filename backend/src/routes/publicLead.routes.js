import { Router } from 'express';
import { submitContactInquiry, subscribeNewsletter } from '../controllers/publicLead.controller.js';
import { bookingLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.post('/contact', bookingLimiter, submitContactInquiry);
router.post('/newsletter', bookingLimiter, subscribeNewsletter);

export default router;
