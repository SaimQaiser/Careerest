import { Router } from 'express';
import {
  listPostings, getBattery, submitModule, submitCoding, myResults,
} from '../controllers/prescreenController.js';

// Note: the /prescreen mount applies requireAuth to every route here.
const router = Router();

router.get('/postings', listPostings);
router.get('/postings/:postingId/module/:module', getBattery);
router.post('/postings/:postingId/module/:module/submit', submitModule);
router.post('/coding/:exerciseId/submit', submitCoding);
router.get('/postings/:postingId/results', myResults);

export default router;
