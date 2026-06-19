import { Router } from 'express';
import {
  overview,
  addCareer, editCareer, removeCareer,
  addRole, editRole, removeRole,
  listQuestions, addQuestion, editQuestion, removeQuestion, generateQuestion,
} from '../controllers/adminController.js';
import {
  getPostingPrescreen, saveConfig,
  listQuestions as psListQuestions, addQuestion as psAddQuestion,
  editQuestion as psEditQuestion, removeQuestion as psRemoveQuestion,
  importQuestions as psImportQuestions, generateQuestion as psGenerateQuestion,
  listCoding, addCoding, editCoding, removeCoding,
  results as psResults,
} from '../controllers/prescreenAdminController.js';
import {
  listAll as listPostings, getOne as getPosting, create as createPosting,
  update as updatePosting, remove as removePosting,
  candidates as listCandidates, getAssignments, assign, unassign,
} from '../controllers/jobPostingController.js';

// Note: the /admin mount applies requireAdmin to every route here.
const router = Router();

router.get('/overview', overview);

router.post('/careers', addCareer);
router.put('/careers/:id', editCareer);
router.delete('/careers/:id', removeCareer);

router.post('/careers/:careerId/roles', addRole);
router.put('/roles/:roleId', editRole);
router.delete('/roles/:roleId', removeRole);

router.get('/roles/:roleId/questions', listQuestions);
router.post('/roles/:roleId/questions', addQuestion);
router.post('/roles/:roleId/generate', generateQuestion);
router.put('/questions/:questionId', editQuestion);
router.delete('/questions/:questionId', removeQuestion);

// ------------------------------------------------------------
// Job postings (company-owned) — all under requireAdmin
// ------------------------------------------------------------
router.get('/candidates', listCandidates);

router.get('/postings', listPostings);
router.post('/postings', createPosting);
router.get('/postings/:postingId', getPosting);
router.put('/postings/:postingId', updatePosting);
router.delete('/postings/:postingId', removePosting);

// Assignments (which candidate takes which tests)
router.get('/postings/:postingId/assignments', getAssignments);
router.post('/postings/:postingId/assignments', assign);
router.delete('/postings/:postingId/assignments/:userId', unassign);

// ------------------------------------------------------------
// Pre-screening configuration (per posting)
// ------------------------------------------------------------
router.get('/postings/:postingId/prescreen', getPostingPrescreen);
router.put('/postings/:postingId/prescreen/:module/config', saveConfig);
router.get('/postings/:postingId/prescreen/results', psResults);

// MCQ modules (hr_assessment | technical | cognitive)
router.get('/postings/:postingId/prescreen/:module/questions', psListQuestions);
router.post('/postings/:postingId/prescreen/:module/questions', psAddQuestion);
router.post('/postings/:postingId/prescreen/:module/import', psImportQuestions);
router.post('/postings/:postingId/prescreen/:module/generate', psGenerateQuestion);
router.put('/prescreen/questions/:questionId', psEditQuestion);
router.delete('/prescreen/questions/:questionId', psRemoveQuestion);

// Coding module
router.get('/postings/:postingId/prescreen/coding/exercises', listCoding);
router.post('/postings/:postingId/prescreen/coding/exercises', addCoding);
router.put('/prescreen/coding/:exerciseId', editCoding);
router.delete('/prescreen/coding/:exerciseId', removeCoding);

export default router;
