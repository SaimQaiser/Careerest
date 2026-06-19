import { Router } from 'express';
import {
  start,
  next,
  answer,
  complete,
  getOne,
  personality,
  matches,
} from '../controllers/assessmentController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.post('/start', start);
router.get('/personality', personality);
router.get('/matches', matches);
router.get('/:id', getOne);
router.get('/:id/next', next);
router.post('/:id/answer', answer);
router.post('/:id/complete', complete);

export default router;
