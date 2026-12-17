import { Router } from 'express';
import { locationLimiter } from '../middleware/rateLimiters.js';
import { searchLocations } from '../services/location.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get(
  '/search',
  locationLimiter,
  asyncHandler(async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const results = q.length >= 2 ? await searchLocations(q) : [];
    res.json({ success: true, results });
  })
);

export default router;
