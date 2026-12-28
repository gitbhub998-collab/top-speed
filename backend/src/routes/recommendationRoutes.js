import express from 'express';
import { getRecommendations } from '../controllers/recommendationController.js';
import { rateLimit } from '../middleware/security.js';

const router = express.Router();

router.post('/', rateLimit({ windowMs: 15 * 60 * 1000, max: 60 }), getRecommendations);

export default router;
