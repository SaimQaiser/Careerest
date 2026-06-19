import { verifyToken, isAdminEmail } from '../services/authService.js';
import { findUserById } from '../models/userModel.js';

/** Extract a bearer token from the Authorization header. */
function bearer(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

/** Hard gate: 401 if no valid token. Sets req.userId / req.user. */
export function requireAuth(req, res, next) {
  const token = bearer(req);
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  req.userId = Number(payload.sub);
  req.user = { id: Number(payload.sub), email: payload.email, name: payload.name };
  next();
}

/**
 * Admin gate: requires a valid token AND that the user is an admin.
 * Checks the DB flag (and the env allowlist) so it is robust against
 * tokens issued before the user was promoted.
 */
export async function requireAdmin(req, res, next) {
  try {
    const token = bearer(req);
    const payload = token ? verifyToken(token) : null;
    if (!payload) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const user = await findUserById(Number(payload.sub));
    if (!user || !(user.is_admin || isAdminEmail(user.email))) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    req.userId = user.id;
    req.user = { id: user.id, email: user.email, name: user.name, isAdmin: true };
    next();
  } catch (err) {
    next(err);
  }
}

/** Soft gate: attaches req.userId when a valid token is present, never blocks. */
export function optionalAuth(req, _res, next) {
  const token = bearer(req);
  const payload = token ? verifyToken(token) : null;
  if (payload) {
    req.userId = Number(payload.sub);
    req.user = { id: Number(payload.sub), email: payload.email, name: payload.name };
  }
  next();
}
