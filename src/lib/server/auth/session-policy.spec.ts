import { describe, expect, test } from 'vitest';
import { isGuardedAdminPage, isSessionExpired, newSessionTimes } from './session-policy';

const START = new Date('2026-07-20T08:00:00.000Z');

describe('OIDC application session policy', () => {
	test('ends exactly 30 days after sign-in', () => {
		const session = newSessionTimes(START);

		expect(session.expiresAt).toEqual(new Date('2026-08-19T08:00:00.000Z'));
		expect(isSessionExpired(session, new Date(session.expiresAt.getTime() - 1))).toBe(false);
		expect(isSessionExpired(session, session.expiresAt)).toBe(true);
	});
});

describe('admin page guard', () => {
	test.each(['/admin', '/admin/websites/[[id]]', '/admin/projects/[id]'])(
		'guards %s',
		(routeId) => {
			expect(isGuardedAdminPage(routeId)).toBe(true);
		}
	);

	test.each([null, '/', '/admin/login', '/admin/api/reorder', '/auth/login'])(
		'leaves %s to its own checks',
		(routeId) => {
			expect(isGuardedAdminPage(routeId)).toBe(false);
		}
	);
});
