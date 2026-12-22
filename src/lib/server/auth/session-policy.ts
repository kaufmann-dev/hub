export const SESSION_IDLE_MS = 24 * 60 * 60 * 1000;
export const SESSION_ABSOLUTE_MS = 7 * 24 * 60 * 60 * 1000;
export const USER_ACTIVITY_PATH = '/auth/activity';
export const USER_ACTIVITY_HEADER = 'x-hub-user-activity';
export const USER_ACTIVITY_HEADER_VALUE = 'true';

export interface SessionTimes {
	createdAt: Date;
	lastActiveAt: Date;
	expiresAt: Date;
}

export function idleExpiresAt(session: Pick<SessionTimes, 'lastActiveAt'>): Date {
	return new Date(session.lastActiveAt.getTime() + SESSION_IDLE_MS);
}

export function effectiveExpiresAt(session: SessionTimes): Date {
	const idleExpiry = idleExpiresAt(session);
	return idleExpiry < session.expiresAt ? idleExpiry : session.expiresAt;
}

export function isSessionExpired(session: SessionTimes, now: Date): boolean {
	return effectiveExpiresAt(session).getTime() <= now.getTime();
}

export function newSessionTimes(now: Date): SessionTimes {
	return {
		createdAt: now,
		lastActiveAt: now,
		expiresAt: new Date(now.getTime() + SESSION_ABSOLUTE_MS)
	};
}

export function touchedSessionTimes(session: SessionTimes, now: Date): SessionTimes | null {
	if (isSessionExpired(session, now)) return null;
	return { ...session, lastActiveAt: now };
}

/**
 * Admin pages and their actions, which need a session. This is checked in the `handle` hook because
 * a data request can skip layout loads. Admin API routes answer with their own 403 instead.
 */
export function isGuardedAdminPage(routeId: string | null): boolean {
	if (routeId !== '/admin' && !routeId?.startsWith('/admin/')) return false;
	return routeId !== '/admin/login' && !routeId.startsWith('/admin/api/');
}

/**
 * Idle timeout resets only on this explicit, same-origin, user-driven signal —
 * never on navigation, polling, prefetch, or other passive traffic.
 */
export function isTrustedActivityRequest(
	request: Request,
	url: URL,
	expectedOrigin: string
): boolean {
	if (request.method !== 'POST' || url.pathname !== USER_ACTIVITY_PATH) return false;
	if (request.headers.get(USER_ACTIVITY_HEADER) !== USER_ACTIVITY_HEADER_VALUE) return false;
	if (request.headers.get('origin') !== expectedOrigin) return false;
	const fetchSite = request.headers.get('sec-fetch-site');
	return fetchSite === null || fetchSite === 'same-origin';
}
