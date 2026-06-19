import { Router } from 'express';
import { answerScenario } from '../controllers/simulationController.js';

const router = Router();

router.post('/answer', answerScenario);

export default router;
