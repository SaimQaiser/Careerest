import { Router } from 'express';
import { getOnboarding, saveOnboarding } from '../controllers/onboardingController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/', getOnboarding);
router.put('/', saveOnboarding);

export default router;
