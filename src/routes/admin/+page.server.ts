import { fail } from '@sveltejs/kit';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import { website, githubProject, city, marketWatchlist } from '#lib/server/db/schema.js';
import { syncGithubProjects } from '#lib/server/github.js';
import { projectOrderBy } from '#lib/server/project-order.js';
import { refreshAllWebsiteFavicons } from '#lib/server/favicon.js';
import {
	getConfiguredMarkets,
	getSupportedMarkets,
	unconfiguredSupportedMarkets
} from '#lib/server/markets.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [websites, projects, cities, markets, supportedMarkets] = await Promise.all([
		db.select().from(website).orderBy(asc(website.sortOrder), asc(website.title)),
		db
			.select()
			.from(githubProject)
			.orderBy(...projectOrderBy),
		db.select().from(city).orderBy(asc(city.sortOrder), asc(city.name)),
		getConfiguredMarkets(),
		getSupportedMarkets()
	]);
	const availableMarkets = unconfiguredSupportedMarkets(markets, supportedMarkets);
	return { websites, projects, cities, markets, availableMarkets };
};

function idFrom(form: FormData): number | null {
	const id = Number(form.get('id'));
	return Number.isInteger(id) && id > 0 ? id : null;
}

async function nextMarketSortOrder(): Promise<number> {
	const [last] = await db
		.select({ sortOrder: marketWatchlist.sortOrder })
		.from(marketWatchlist)
		.orderBy(desc(marketWatchlist.sortOrder))
		.limit(1);
	return (last?.sortOrder ?? -1) + 1;
}

export const actions: Actions = {
	toggleWebsiteHidden: async ({ request, locals }) => {
		if (!locals.isAdmin) return fail(403);
		const form = await request.formData();
		const id = idFrom(form);
		if (!id) return fail(400);
		const hidden = form.get('hidden') === 'true';
		await db.update(website).set({ hidden }).where(eq(website.id, id));
		return { success: true };
	},

	toggleCityHidden: async ({ request, locals }) => {
		if (!locals.isAdmin) return fail(403);
		const form = await request.formData();
		const id = idFrom(form);
		if (!id) return fail(400);
		const hidden = form.get('hidden') === 'true';
		await db.update(city).set({ hidden }).where(eq(city.id, id));
		return { success: true };
	},

	toggleProjectHidden: async ({ request, locals }) => {
		if (!locals.isAdmin) return fail(403);
		const form = await request.formData();
		const id = idFrom(form);
		if (!id) return fail(400);
		const hidden = form.get('hidden') === 'true';
		await db.update(githubProject).set({ hidden }).where(eq(githubProject.id, id));
		return { success: true };
	},

	toggleWebsiteFavorite: async ({ request, locals }) => {
		if (!locals.isAdmin) return fail(403);
		const form = await request.formData();
		const id = idFrom(form);
		if (!id) return fail(400);
		const favorite = form.get('favorite') === 'true';
		await db.update(website).set({ favorite }).where(eq(website.id, id));
		return { success: true };
	},

	toggleProjectFavorite: async ({ request, locals }) => {
		if (!locals.isAdmin) return fail(403);
		const form = await request.formData();
		const id = idFrom(form);
		if (!id) return fail(400);
		const favorite = form.get('favorite') === 'true';
		await db.update(githubProject).set({ favorite }).where(eq(githubProject.id, id));
		return { success: true };
	},

	toggleCityFavorite: async ({ request, locals }) => {
		if (!locals.isAdmin) return fail(403);
		const form = await request.formData();
		const id = idFrom(form);
		if (!id) return fail(400);
		const favorite = form.get('favorite') === 'true';
		await db.update(city).set({ favorite }).where(eq(city.id, id));
		return { success: true };
	},

	toggleMarketFavorite: async ({ request, locals }) => {
		if (!locals.isAdmin) return fail(403);
		const form = await request.formData();
		const id = idFrom(form);
		if (!id) return fail(400);
		const favorite = form.get('favorite') === 'true';
		await db.update(marketWatchlist).set({ favorite }).where(eq(marketWatchlist.id, id));
		return { success: true };
	},

	toggleMarketHidden: async ({ request, locals }) => {
		if (!locals.isAdmin) return fail(403);
		const form = await request.formData();
		const id = idFrom(form);
		if (!id) return fail(400);
		const hidden = form.get('hidden') === 'true';
		await db.update(marketWatchlist).set({ hidden }).where(eq(marketWatchlist.id, id));
		return { success: true };
	},

	importSupportedMarkets: async ({ locals }) => {
		if (!locals.isAdmin) return fail(403);
		const [rows, supportedMarkets] = await Promise.all([
			db.select().from(marketWatchlist),
			getSupportedMarkets()
		]);
		const missing = unconfiguredSupportedMarkets(rows, supportedMarkets);
		const startSortOrder = await nextMarketSortOrder();

		if (missing.length > 0) {
			await db.insert(marketWatchlist).values(
				missing.map((market, index) => ({
					supportedMarketId: market.id,
					sortOrder: startSortOrder + index
				}))
			);
		}

		return { success: true, imported: missing.length };
	},

	setAllProjectsHidden: async ({ request, locals }) => {
		if (!locals.isAdmin) return fail(403);
		const form = await request.formData();
		const hidden = form.get('hidden') === 'true';
		await db.update(githubProject).set({ hidden });
		return { success: true };
	},

	resetProjectOrder: async ({ locals }) => {
		if (!locals.isAdmin) return fail(403);
		await db.update(githubProject).set({ sortOrder: 0 });
		return { success: true };
	},

	syncNow: async ({ locals }) => {
		if (!locals.isAdmin) return fail(403);
		try {
			const count = await syncGithubProjects();
			return { success: true, synced: count };
		} catch (err) {
			console.error('GitHub sync error:', err);
			return fail(502, { syncFailed: true });
		}
	},

	refreshFavicons: async ({ locals }) => {
		if (!locals.isAdmin) return fail(403);
		const counts = await refreshAllWebsiteFavicons();
		return { success: true, ...counts };
	}
};
