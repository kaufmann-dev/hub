import { beforeEach, describe, expect, it, vi } from 'vitest';

const mock = vi.hoisted(() => {
	const where = vi.fn(async () => undefined);
	return { where, db: { delete: vi.fn(() => ({ where })) } };
});

vi.mock('#lib/server/db/index.js', () => ({ db: mock.db }));
vi.mock('#lib/server/favicon.js', () => ({ refreshWebsiteFavicon: vi.fn() }));

const { city, marketWatchlist, website } = await import('./db/schema');
const websites = await import('../../routes/admin/websites/[[id]]/+page.server');
const cities = await import('../../routes/admin/cities/[[id]]/+page.server');
const markets = await import('../../routes/admin/markets/[id]/+page.server');

describe.each([
	{ tab: 'websites', table: website, remove: websites.actions.delete },
	{ tab: 'cities', table: city, remove: cities.actions.delete },
	{ tab: 'markets', table: marketWatchlist, remove: markets.actions.delete }
])('admin delete action for $tab', ({ tab, table, remove }) => {
	beforeEach(() => vi.clearAllMocks());

	it('returns 403 for non-admin requests', async () => {
		const result = await remove({ params: { id: '1' }, locals: { isAdmin: false } } as never);

		expect(result).toMatchObject({ status: 403 });
		expect(mock.db.delete).not.toHaveBeenCalled();
	});

	it('deletes the row and returns to its tab for admins', async () => {
		await expect(
			remove({ params: { id: '1' }, locals: { isAdmin: true } } as never)
		).rejects.toMatchObject({ status: 303, location: `/admin?tab=${tab}` });

		expect(mock.db.delete).toHaveBeenCalledWith(table);
		expect(mock.where).toHaveBeenCalledOnce();
	});
});
