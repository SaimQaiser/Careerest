import { Router } from 'express';
import { getRole } from '../controllers/careerController.js';
import { completeRole } from '../controllers/simulationController.js';

const router = Router();

router.get('/:roleId', getRole);
router.post('/:roleId/complete', completeRole);

export default router;
