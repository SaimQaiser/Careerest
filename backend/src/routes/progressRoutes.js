import { Router } from 'express';
import { getUserProgress, getDashboard } from '../controllers/progressController.js';

const router = Router();

router.get('/user-progress', getUserProgress);
router.get('/dashboard', getDashboard);

export default router;
