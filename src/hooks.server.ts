import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { readSession } from '#lib/server/auth/session.js';
import { isGuardedAdminPage } from '#lib/server/auth/session-policy.js';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.session = await readSession(event.cookies);
	event.locals.isAdmin = event.locals.session !== null;
	if (!event.locals.isAdmin && isGuardedAdminPage(event.route.id)) redirect(303, '/admin/login');
	return resolve(event);
};
