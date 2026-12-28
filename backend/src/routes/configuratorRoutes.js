import express from 'express';
import { calculateConfiguration } from '../controllers/configuratorController.js';
import { rateLimit } from '../middleware/security.js';

const router = express.Router();

router.post('/calculate', rateLimit({ windowMs: 15 * 60 * 1000, max: 60 }), calculateConfiguration);

export default router;
