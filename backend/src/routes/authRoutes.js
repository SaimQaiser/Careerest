import { Router } from 'express';
import { register, login, oauth, me } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/oauth', oauth);
router.get('/me', requireAuth, me);

export default router;
