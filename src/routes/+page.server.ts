import { asc, desc, eq, getTableColumns } from 'drizzle-orm';
import { db } from '#lib/server/db/index.js';
import {
	website,
	websiteFavicon,
	websiteIconOverride,
	websiteHealth,
	githubProject,
	city
} from '#lib/server/db/schema.js';
import { getWeather } from '#lib/server/weather.js';
import { syncIfStale } from '#lib/server/github.js';
import { projectOrderBy } from '#lib/server/project-order.js';
import { refreshStaleFavicons } from '#lib/server/favicon.js';
import { iconVersion } from '#lib/server/icon-override.js';
import { getWatchedMarketStatuses } from '#lib/server/markets.js';
import {
	healthSnapshot,
	refreshStaleWebsiteHealth,
	WEBSITE_HEALTH_MAX_AGE_MS
} from '#lib/server/website-health.js';
import type { PageServerLoad } from './$types';

const PROJECTS_MAX_AGE_MS = 6 * 60 * 60 * 1000; // re-sync if older than 6h
const FAVICONS_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export const load: PageServerLoad = async () => {
	// Best-effort background refresh of GitHub projects; never blocks the response.
	void syncIfStale(PROJECTS_MAX_AGE_MS).catch((err) =>
		console.error('GitHub stale-check error:', err)
	);
	void refreshStaleFavicons(FAVICONS_MAX_AGE_MS).catch((err) =>
		console.error('Favicon stale-check error:', err)
	);
	void refreshStaleWebsiteHealth(WEBSITE_HEALTH_MAX_AGE_MS).catch((err) =>
		console.error('Website health stale-check error:', err)
	);

	const [websiteRows, projects, cities, markets] = await Promise.all([
		db
			.select({
				...getTableColumns(website),
				iconVersion,
				healthy: websiteHealth.healthy,
				healthStatusCode: websiteHealth.statusCode,
				healthFailureKind: websiteHealth.failureKind,
				healthCheckedAt: websiteHealth.checkedAt
			})
			.from(website)
			.leftJoin(websiteFavicon, eq(website.id, websiteFavicon.websiteId))
			.leftJoin(websiteIconOverride, eq(website.id, websiteIconOverride.websiteId))
			.leftJoin(websiteHealth, eq(website.id, websiteHealth.websiteId))
			.where(eq(website.hidden, false))
			.orderBy(desc(website.favorite), asc(website.sortOrder), asc(website.title)),
		db
			.select()
			.from(githubProject)
			.where(eq(githubProject.hidden, false))
			.orderBy(desc(githubProject.favorite), ...projectOrderBy),
		db
			.select()
			.from(city)
			.where(eq(city.hidden, false))
			.orderBy(desc(city.favorite), asc(city.sortOrder), asc(city.name)),
		getWatchedMarketStatuses()
	]);
	const websites = websiteRows.map(
		({ healthy, healthStatusCode, healthFailureKind, healthCheckedAt, ...row }) => ({
			...row,
			health: healthSnapshot(healthy, healthStatusCode, healthFailureKind, healthCheckedAt)
		})
	);

	const weather = await Promise.all(
		cities.map(async (c) => ({ cityId: c.id, weather: await getWeather(c) }))
	);
	const weatherByCity = Object.fromEntries(weather.map((w) => [w.cityId, w.weather]));
	return {
		websites,
		projects,
		cities,
		weatherByCity,
		markets
	};
};
