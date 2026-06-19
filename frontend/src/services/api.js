import axios from 'axios';
import { getToken, useAuthStore } from '../store/authStore.js';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the bearer token to every request.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401, drop the session (route guards bounce the user to /login).
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(err);
  }
);

/** Unwrap a friendly error message from an axios error. */
export const apiError = (err, fallback = 'Something went wrong') =>
  err?.response?.data?.error || err?.message || fallback;

// ------------------------------------------------------------
// Auth
// ------------------------------------------------------------
export const register = (payload) => api.post('/auth/register', payload).then((r) => r.data);
export const login = (payload) => api.post('/auth/login', payload).then((r) => r.data);
export const oauthLogin = (payload) => api.post('/auth/oauth', payload).then((r) => r.data);
export const fetchMe = () => api.get('/auth/me').then((r) => r.data);

// ------------------------------------------------------------
// Onboarding
// ------------------------------------------------------------
export const fetchOnboarding = () => api.get('/onboarding').then((r) => r.data);
export const saveOnboarding = (payload) => api.put('/onboarding', payload).then((r) => r.data);

// ------------------------------------------------------------
// Assessment + personality + matches
// ------------------------------------------------------------
export const startAssessment = () => api.post('/assessment/start').then((r) => r.data);
export const nextQuestion = (id) => api.get(`/assessment/${id}/next`).then((r) => r.data);
export const answerQuestion = (id, body) =>
  api.post(`/assessment/${id}/answer`, body).then((r) => r.data);
export const completeAssessment = (id) =>
  api.post(`/assessment/${id}/complete`).then((r) => r.data);
export const fetchPersonality = () => api.get('/assessment/personality').then((r) => r.data);
export const fetchMatches = () => api.get('/assessment/matches').then((r) => r.data);

// ------------------------------------------------------------
// Careers / Simulation / Progress (existing MVP)
// ------------------------------------------------------------
export const fetchCareers = () => api.get('/careers').then((r) => r.data);
export const fetchScenarios = (careerId) =>
  api.get(`/careers/${careerId}/scenarios`).then((r) => r.data);
export const fetchRoles = (careerId) =>
  api.get(`/careers/${careerId}/roles`).then((r) => r.data);
export const fetchRole = (roleId) =>
  api.get(`/roles/${roleId}`).then((r) => r.data);
export const completeRole = (roleId, body) =>
  api.post(`/roles/${roleId}/complete`, body).then((r) => r.data);
export const submitAnswer = (optionId, userId) =>
  api.post('/simulation/answer', { optionId, userId }).then((r) => r.data);
export const fetchUserProgress = (params = {}) =>
  api.get('/user-progress', { params }).then((r) => r.data);
export const fetchDashboard = (params = {}) =>
  api.get('/dashboard', { params }).then((r) => r.data);

// ------------------------------------------------------------
// Admin — careers / roles / questions (requires an admin token)
// ------------------------------------------------------------
export const adminOverview = () => api.get('/admin/overview').then((r) => r.data);

export const adminCreateCareer = (body) => api.post('/admin/careers', body).then((r) => r.data);
export const adminUpdateCareer = (id, body) => api.put(`/admin/careers/${id}`, body).then((r) => r.data);
export const adminDeleteCareer = (id) => api.delete(`/admin/careers/${id}`).then((r) => r.data);

export const adminCreateRole = (careerId, body) =>
  api.post(`/admin/careers/${careerId}/roles`, body).then((r) => r.data);
export const adminUpdateRole = (roleId, body) => api.put(`/admin/roles/${roleId}`, body).then((r) => r.data);
export const adminDeleteRole = (roleId) => api.delete(`/admin/roles/${roleId}`).then((r) => r.data);

export const adminFetchQuestions = (roleId) => api.get(`/admin/roles/${roleId}/questions`).then((r) => r.data);
export const adminCreateQuestion = (roleId, body) =>
  api.post(`/admin/roles/${roleId}/questions`, body).then((r) => r.data);
export const adminUpdateQuestion = (questionId, body) =>
  api.put(`/admin/questions/${questionId}`, body).then((r) => r.data);
export const adminDeleteQuestion = (questionId) =>
  api.delete(`/admin/questions/${questionId}`).then((r) => r.data);
export const adminGenerateQuestion = (roleId, body) =>
  api.post(`/admin/roles/${roleId}/generate`, body).then((r) => r.data);

// ------------------------------------------------------------
// Pre-screening — candidate facing (requires auth)
// ------------------------------------------------------------
export const fetchPostings = () => api.get('/prescreen/postings').then((r) => r.data);
export const fetchBattery = (postingId, module) =>
  api.get(`/prescreen/postings/${postingId}/module/${module}`).then((r) => r.data);
export const submitPrescreenModule = (postingId, module, body) =>
  api.post(`/prescreen/postings/${postingId}/module/${module}/submit`, body).then((r) => r.data);
export const submitCoding = (exerciseId, body) =>
  api.post(`/prescreen/coding/${exerciseId}/submit`, body).then((r) => r.data);
export const fetchMyPrescreenResults = (postingId) =>
  api.get(`/prescreen/postings/${postingId}/results`).then((r) => r.data);

// ------------------------------------------------------------
// Job postings (company-owned) — admin token
// ------------------------------------------------------------
export const adminListPostings = () => api.get('/admin/postings').then((r) => r.data);
export const adminGetPosting = (postingId) => api.get(`/admin/postings/${postingId}`).then((r) => r.data);
export const adminCreatePosting = (body) => api.post('/admin/postings', body).then((r) => r.data);
export const adminUpdatePosting = (postingId, body) => api.put(`/admin/postings/${postingId}`, body).then((r) => r.data);
export const adminDeletePosting = (postingId) => api.delete(`/admin/postings/${postingId}`).then((r) => r.data);

export const adminListCandidates = () => api.get('/admin/candidates').then((r) => r.data);
export const adminGetAssignments = (postingId) =>
  api.get(`/admin/postings/${postingId}/assignments`).then((r) => r.data);
export const adminAssignCandidate = (postingId, body) =>
  api.post(`/admin/postings/${postingId}/assignments`, body).then((r) => r.data);
export const adminUnassignCandidate = (postingId, userId) =>
  api.delete(`/admin/postings/${postingId}/assignments/${userId}`).then((r) => r.data);

// ------------------------------------------------------------
// Pre-screening — HR configuration per posting (admin token)
// ------------------------------------------------------------
export const adminPrescreenOverview = (postingId) =>
  api.get(`/admin/postings/${postingId}/prescreen`).then((r) => r.data);
export const adminSavePrescreenConfig = (postingId, module, body) =>
  api.put(`/admin/postings/${postingId}/prescreen/${module}/config`, body).then((r) => r.data);
export const adminPrescreenResults = (postingId) =>
  api.get(`/admin/postings/${postingId}/prescreen/results`).then((r) => r.data);

export const adminPrescreenQuestions = (postingId, module) =>
  api.get(`/admin/postings/${postingId}/prescreen/${module}/questions`).then((r) => r.data);
export const adminPrescreenCreateQuestion = (postingId, module, body) =>
  api.post(`/admin/postings/${postingId}/prescreen/${module}/questions`, body).then((r) => r.data);
export const adminPrescreenImport = (postingId, module, body) =>
  api.post(`/admin/postings/${postingId}/prescreen/${module}/import`, body).then((r) => r.data);
export const adminPrescreenGenerate = (postingId, module, body) =>
  api.post(`/admin/postings/${postingId}/prescreen/${module}/generate`, body).then((r) => r.data);
export const adminPrescreenUpdateQuestion = (questionId, body) =>
  api.put(`/admin/prescreen/questions/${questionId}`, body).then((r) => r.data);
export const adminPrescreenDeleteQuestion = (questionId) =>
  api.delete(`/admin/prescreen/questions/${questionId}`).then((r) => r.data);

export const adminCodingExercises = (postingId) =>
  api.get(`/admin/postings/${postingId}/prescreen/coding/exercises`).then((r) => r.data);
export const adminCreateCoding = (postingId, body) =>
  api.post(`/admin/postings/${postingId}/prescreen/coding/exercises`, body).then((r) => r.data);
export const adminUpdateCoding = (exerciseId, body) =>
  api.put(`/admin/prescreen/coding/${exerciseId}`, body).then((r) => r.data);
export const adminDeleteCoding = (exerciseId) =>
  api.delete(`/admin/prescreen/coding/${exerciseId}`).then((r) => r.data);

export default api;
