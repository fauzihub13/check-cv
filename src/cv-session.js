import { randomBytes } from 'node:crypto';
import { cvSources, jobSources } from './cv-sources.js';

const sessions = new Map();
const idleMs = 15 * 60_000;

export function closeSession(token) {
  const session = sessions.get(token);
  if (!session) return;
  sessions.delete(token);
  clearTimeout(session.timer);
  session.active?.abort();
}

export function getSession(token) {
  const session = sessions.get(token);
  if (session) {
    clearTimeout(session.timer);
    session.timer = setTimeout(() => closeSession(token), idleMs);
    session.timer.unref();
    sessions.delete(token);
    sessions.set(token, session);
  }
  return session;
}

export function createSession(cv, job) {
  const token = randomBytes(32).toString('base64url');
  const parts = cvSources(cv);
  const target = jobSources(job);
  const field = target.position || parts.filter(part => part.section === 'profile').map(part => part.safe).join(' ');
  const info = {
    token, eligible: parts.some(part => part.safe.split(/\s+/).length >= 3) || parts.length >= 2,
    technical: /\b(?:software|developer|programmer|engineer|devops|teknisi|data (?:analyst|scientist)|analis data|informatika|cybersecurity)\b/i.test(field),
    canMatch: target.parts.length > 0, position: target.position, company: target.company,
  };
  if (sessions.size >= 50) closeSession(sessions.keys().next().value);
  sessions.set(token, {
    info, cv, results: new Map(),
    inputs: {
      review: { cv: parts, job: [] },
      match: { cv: parts, job: target.parts, position: target.position },
    },
  });
  return getSession(token);
}
