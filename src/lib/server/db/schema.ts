import {
	pgTable,
	serial,
	integer,
	text,
	boolean,
	timestamp,
	doublePrecision,
	customType,
	index
} from 'drizzle-orm/pg-core';

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
	dataType: () => 'bytea'
});

/** Personal and third-party websites shown on the hub. */
export const website = pgTable('website', {
	id: serial('id').primaryKey(),
	title: text('title').notNull(),
	url: text('url').notNull(),
	description: text('description'),
	/** 'personal' | 'third_party' */
	kind: text('kind').notNull().default('personal'),
	/** Shown first on the hub. */
	favorite: boolean('favorite').notNull().default(false),
	hidden: boolean('hidden').notNull().default(false),

	sortOrder: integer('sort_order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

/** Locally cached discovered favicon for a website. */
export const websiteFavicon = pgTable('website_favicon', {
	websiteId: integer('website_id')
		.primaryKey()
		.references(() => website.id, { onDelete: 'cascade' }),
	data: bytea('data'),
	contentType: text('content_type'),
	sourceUrl: text('source_url'),
	darkData: bytea('dark_data'),
	darkContentType: text('dark_content_type'),
	darkSourceUrl: text('dark_source_url'),
	checkedAt: timestamp('checked_at', { withTimezone: true }).notNull().defaultNow()
});

/** Admin-uploaded icon that replaces the discovered favicon; untouched by favicon refreshes. */
export const websiteIconOverride = pgTable('website_icon_override', {
	websiteId: integer('website_id')
		.primaryKey()
		.references(() => website.id, { onDelete: 'cascade' }),
	data: bytea('data').notNull(),
	contentType: text('content_type').notNull(),
	darkData: bytea('dark_data'),
	darkContentType: text('dark_content_type'),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

/** Last server-side reachability check for a visible website. */
export const websiteHealth = pgTable('website_health', {
	websiteId: integer('website_id')
		.primaryKey()
		.references(() => website.id, { onDelete: 'cascade' }),
	healthy: boolean('healthy').notNull(),
	statusCode: integer('status_code'),
	/** 'http' | 'timeout' | 'network' | 'blocked' | 'redirect' */
	failureKind: text('failure_kind'),
	checkedAt: timestamp('checked_at', { withTimezone: true }).notNull().defaultNow()
});

/** GitHub repositories synced from the configured account, with editable overrides. */
export const githubProject = pgTable('github_project', {
	id: serial('id').primaryKey(),
	/** GitHub numeric repo id — upsert key for syncing. */
	repoId: integer('repo_id').notNull().unique(),
	// --- synced fields (overwritten on each sync) ---
	name: text('name').notNull(),
	fullName: text('full_name').notNull(),
	url: text('url').notNull(),
	description: text('description'),
	homepage: text('homepage'),
	language: text('language'),
	stars: integer('stars').notNull().default(0),
	topics: text('topics').array(),
	pushedAt: timestamp('pushed_at', { withTimezone: true }),
	/** Dependabot alerts on/off; null when the token cannot read the setting. */
	dependabotAlerts: boolean('dependabot_alerts'),
	archived: boolean('archived').notNull().default(false),
	private: boolean('private').notNull().default(false),
	syncedAt: timestamp('synced_at', { withTimezone: true }).notNull().defaultNow(),
	// --- user overrides (preserved across syncs) ---
	descriptionOverride: text('description_override'),
	/** Shown first on the hub. */
	favorite: boolean('favorite').notNull().default(false),
	hidden: boolean('hidden').notNull().default(false),
	sortOrder: integer('sort_order').notNull().default(0)
});

/** Cities for which the hub shows a live clock and current weather. */
export const city = pgTable('city', {
	id: serial('id').primaryKey(),
	name: text('name').notNull(),
	/** IANA timezone, e.g. "Europe/Vienna". */
	timezone: text('timezone').notNull(),
	latitude: doublePrecision('latitude').notNull(),
	longitude: doublePrecision('longitude').notNull(),
	/** Shown first on the hub. */
	favorite: boolean('favorite').notNull().default(false),
	hidden: boolean('hidden').notNull().default(false),
	sortOrder: integer('sort_order').notNull().default(0)
});

/** Canonical exchange catalog owned by the project. */
export const supportedMarket = pgTable('supported_market', {
	id: serial('id').primaryKey(),
	slug: text('slug').notNull().unique(),
	title: text('title').notNull(),
	city: text('city').notNull(),
	country: text('country').notNull(),
	timezone: text('timezone').notNull(),
	/** `date-holidays` country/region code; null when the exchange calendar is defined by rules alone. */
	holidayCalendarCode: text('holiday_calendar_code'),
	weekendDays: text('weekend_days').array().notNull()
});

/** One or more regular local-time sessions for a supported market. */
export const supportedMarketSession = pgTable('supported_market_session', {
	id: serial('id').primaryKey(),
	marketId: integer('market_id')
		.notNull()
		.references(() => supportedMarket.id, { onDelete: 'cascade' }),
	sortOrder: integer('sort_order').notNull().default(0),
	startTime: text('start_time').notNull(),
	endTime: text('end_time').notNull()
});

/**
 * Recurring exchange calendar rules in `date-holidays` rule syntax (e.g. `easter -2`).
 * `kind = "closed"` blocks every matching day.
 * `kind = "session"` replaces the regular schedule with one or more rows for matching weekdays.
 * `kind = "ignore"` removes that rule from the market's public holiday calendar.
 */
export const supportedMarketClosure = pgTable('supported_market_closure', {
	id: serial('id').primaryKey(),
	marketId: integer('market_id')
		.notNull()
		.references(() => supportedMarket.id, { onDelete: 'cascade' }),
	rule: text('rule').notNull(),
	kind: text('kind').notNull(),
	reason: text('reason').notNull(),
	sortOrder: integer('sort_order').notNull().default(0),
	startTime: text('start_time'),
	endTime: text('end_time')
});

/** Curated exchange watchlist shown on the hub. */
export const marketWatchlist = pgTable('market_watchlist', {
	id: serial('id').primaryKey(),
	supportedMarketId: integer('supported_market_id')
		.notNull()
		.references(() => supportedMarket.id, { onDelete: 'cascade' })
		.unique(),
	/** Shown first on the hub. */
	favorite: boolean('favorite').notNull().default(false),
	hidden: boolean('hidden').notNull().default(false),
	sortOrder: integer('sort_order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

/** Server-side admin session created after OIDC login; the cookie holds only the opaque token. */
export const appSession = pgTable(
	'app_session',
	{
		tokenHash: text('token_hash').primaryKey(),
		/** Raw ID token kept only as id_token_hint for RP-initiated logout. */
		idToken: text('id_token').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		lastActiveAt: timestamp('last_active_at', { withTimezone: true }).notNull(),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull()
	},
	(table) => [index('app_session_expires_at_idx').on(table.expiresAt)]
);

/** Short-lived OIDC authorization transaction (state/nonce/PKCE) bound to the browser flow cookie. */
export const oidcTransaction = pgTable(
	'oidc_transaction',
	{
		stateHash: text('state_hash').primaryKey(),
		browserTokenHash: text('browser_token_hash').notNull(),
		nonce: text('nonce').notNull(),
		codeVerifier: text('code_verifier').notNull(),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('oidc_transaction_expires_at_idx').on(table.expiresAt)]
);

export type Website = typeof website.$inferSelect;
export type WebsiteFavicon = typeof websiteFavicon.$inferSelect;
export type WebsiteIconOverride = typeof websiteIconOverride.$inferSelect;
export type WebsiteHealth = typeof websiteHealth.$inferSelect;
export type GithubProject = typeof githubProject.$inferSelect;
export type City = typeof city.$inferSelect;
export type SupportedMarket = typeof supportedMarket.$inferSelect;
export type SupportedMarketSession = typeof supportedMarketSession.$inferSelect;
export type SupportedMarketClosure = typeof supportedMarketClosure.$inferSelect;
export type MarketWatchlist = typeof marketWatchlist.$inferSelect;
export type AppSession = typeof appSession.$inferSelect;
export type OidcTransaction = typeof oidcTransaction.$inferSelect;
