import { Router } from 'express';
import { listCareers, listScenarios, listRoles } from '../controllers/careerController.js';

const router = Router();

router.get('/', listCareers);
router.get('/:id/scenarios', listScenarios);
router.get('/:id/roles', listRoles);

export default router;
