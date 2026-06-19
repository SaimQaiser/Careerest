import { findUserByEmail, findUserById, createUser, setUserAdmin, toPublicUser } from '../models/userModel.js';
import { getProfile } from '../models/profileModel.js';
import { hashPassword, verifyPassword, signToken, isAdminEmail } from '../services/authService.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Promote the user to admin if their email is in the allowlist (idempotent). */
async function syncAdmin(user) {
  if (isAdminEmail(user.email) && !user.is_admin) {
    const updated = await setUserAdmin(user.id, true);
    return updated || { ...user, is_admin: true };
  }
  return user;
}

/** POST /auth/register  { name, email, password } */
export async function register(req, res, next) {
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    if (!name || !EMAIL_RE.test(email) || password.length < 6) {
      return res.status(400).json({
        error: 'Name, a valid email, and a password of at least 6 characters are required.',
      });
    }

    if (await findUserByEmail(email)) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await hashPassword(password);
    let user = await createUser({ name, email, passwordHash, provider: 'email' });
    user = await syncAdmin(user);
    const token = signToken(user);

    res.status(201).json({ token, user: toPublicUser(user), onboardingComplete: false });
  } catch (err) {
    next(err);
  }
}

/** POST /auth/login  { email, password } */
export async function login(req, res, next) {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    let user = await findUserByEmail(email);
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    user = await syncAdmin(user);
    const token = signToken(user);
    const profile = await getProfile(user.id);
    res.json({
      token,
      user: toPublicUser(user),
      onboardingComplete: Boolean(profile?.onboarding_complete),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/oauth  { provider, name, email }
 * Stubbed social sign-in: in production this exchanges an OAuth code,
 * here it trusts a verified profile from the client SDK and upserts.
 */
export async function oauth(req, res, next) {
  try {
    const provider = ['google', 'github'].includes(req.body.provider) ? req.body.provider : null;
    const email = (req.body.email || '').trim().toLowerCase();
    const name = (req.body.name || '').trim() || email.split('@')[0];
    if (!provider || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'A provider and verified email are required.' });
    }

    let user = await findUserByEmail(email);
    if (!user) user = await createUser({ name, email, provider });

    user = await syncAdmin(user);
    const token = signToken(user);
    const profile = await getProfile(user.id);
    res.json({
      token,
      user: toPublicUser(user),
      onboardingComplete: Boolean(profile?.onboarding_complete),
    });
  } catch (err) {
    next(err);
  }
}

/** GET /auth/me — current user + onboarding flag. */
export async function me(req, res, next) {
  try {
    const user = await findUserById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const profile = await getProfile(req.userId);
    res.json({ user, onboardingComplete: Boolean(profile?.onboarding_complete) });
  } catch (err) {
    next(err);
  }
}
