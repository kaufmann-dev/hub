/** Sessions end this long after sign-in and are never extended. */
export const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

export interface SessionTimes {
	createdAt: Date;
	expiresAt: Date;
}

export function newSessionTimes(now: Date): SessionTimes {
	return { createdAt: now, expiresAt: new Date(now.getTime() + SESSION_LIFETIME_MS) };
}

export function isSessionExpired(session: Pick<SessionTimes, 'expiresAt'>, now: Date): boolean {
	return session.expiresAt.getTime() <= now.getTime();
}

/**
 * Admin pages and their actions, which need a session. This is checked in the `handle` hook because
 * a data request can skip layout loads. Admin API routes answer with their own 403 instead.
 */
export function isGuardedAdminPage(routeId: string | null): boolean {
	if (routeId !== '/admin' && !routeId?.startsWith('/admin/')) return false;
	return routeId !== '/admin/login' && !routeId.startsWith('/admin/api/');
}
