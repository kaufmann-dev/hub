<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import {
		Search,
		Star,
		ExternalLink,
		Settings,
		Sun,
		Moon,
		Info,
		ShieldCheck,
		ShieldOff,
		Archive,
		Lock,
		Globe
	} from '@lucide/svelte';
	import { toggleMode } from 'mode-watcher';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import IconTooltip from '#lib/components/hub/IconTooltip.svelte';
	import { clock } from '#lib/clock.svelte.js';
	import { faviconUrls } from '#lib/favicon.js';
	import WeatherIcon from '#lib/components/hub/WeatherIcon.svelte';
	import CardGrid from '#lib/components/hub/CardGrid.svelte';
	import WebsiteIcon from '#lib/components/hub/WebsiteIcon.svelte';
	import FavoriteHearts from '#lib/components/hub/FavoriteHearts.svelte';
	import ProjectFilters, {
		type ProjectStatus,
		type ProjectVisibility
	} from '#lib/components/hub/ProjectFilters.svelte';
	import type { WebsiteHealthRefreshResponse, WebsiteHealthSnapshot } from '#lib/website-health.js';
	import type { Attachment } from 'svelte/attachments';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let q = $state('');
	let filterInput = $state<HTMLInputElement | null>(null);
	let refreshedWebsiteHealth = $state.raw<WebsiteHealthRefreshResponse['healthByWebsiteId'] | null>(
		null
	);

	const refreshWebsiteHealth: Attachment<HTMLElement> = () => {
		const controller = new AbortController();
		void (async () => {
			try {
				const response = await fetch(resolve('api/website-health/refresh'), {
					method: 'POST',
					headers: { accept: 'application/json' },
					signal: controller.signal
				});
				if (!response.ok) return;
				const body = (await response.json()) as WebsiteHealthRefreshResponse;
				refreshedWebsiteHealth = body.healthByWebsiteId;
			} catch {
				// Best-effort: retain the cached server-rendered result.
			}
		})();
		return () => controller.abort();
	};

	function healthFor(site: PageData['websites'][number]): WebsiteHealthSnapshot | null {
		const key = String(site.id);
		if (refreshedWebsiteHealth && Object.hasOwn(refreshedWebsiteHealth, key)) {
			return refreshedWebsiteHealth[key] ?? null;
		}
		return site.health;
	}

	function checkedAtLabel(checkedAt: string): string {
		return checkedAt.replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC');
	}

	function healthLabel(health: WebsiteHealthSnapshot | null): string {
		if (!health) return 'Status not checked yet';
		const checked = `checked ${checkedAtLabel(health.checkedAt)}`;
		if (health.state === 'healthy') {
			return `Available${health.statusCode ? ` — HTTP ${health.statusCode}` : ''} — ${checked}`;
		}

		const detail =
			health.failureKind === 'http' && health.statusCode
				? `HTTP ${health.statusCode}`
				: health.failureKind === 'timeout'
					? 'timed out'
					: health.failureKind === 'blocked'
						? 'URL is not publicly reachable'
						: health.failureKind === 'redirect'
							? 'invalid redirect'
							: 'connection failed';
		return `Unavailable — ${detail} — ${checked}`;
	}

	// Weather is fetched server-side for the first paint, then refreshed on the
	// client so a long-open tab does not show stale conditions. The server caches
	// upstream calls (~15 min), so polling here is cheap. `refreshedWeather` holds
	// the latest client fetch and overrides the server value once available.
	let refreshedWeather = $state<PageData['weatherByCity'] | null>(null);
	const weatherByCity = $derived(refreshedWeather ?? data.weatherByCity);
	const WEATHER_REFRESH_MS = 10 * 60 * 1000;

	async function refreshWeather() {
		try {
			const res = await fetch(resolve('api/weather'));
			if (!res.ok) return;
			const body = (await res.json()) as { weatherByCity: PageData['weatherByCity'] };
			refreshedWeather = body.weatherByCity;
		} catch {
			// Best-effort: keep the last known weather on any failure.
		}
	}

	const refreshWeatherWhileMounted: Attachment<HTMLElement> = () => {
		const interval = setInterval(refreshWeather, WEATHER_REFRESH_MS);
		return () => clearInterval(interval);
	};

	function refreshWeatherWhenVisible() {
		// Timers are throttled or paused while backgrounded.
		if (document.visibilityState === 'visible') void refreshWeather();
	}

	const needle = $derived(q.trim().toLowerCase());

	function matches(...fields: (string | null | undefined)[]): boolean {
		if (!needle) return true;
		return fields.some((f) => f?.toLowerCase().includes(needle));
	}

	const filteredWebsites = $derived(
		data.websites.filter((w) => matches(w.title, w.description, w.url))
	);
	const personalWebsites = $derived(filteredWebsites.filter((w) => w.kind === 'personal'));
	const thirdPartyWebsites = $derived(filteredWebsites.filter((w) => w.kind === 'third_party'));
	const websiteGroups = $derived(
		[
			{ id: 'personal' as const, title: 'Personal websites', websites: personalWebsites },
			{ id: 'third_party' as const, title: 'Third-party websites', websites: thirdPartyWebsites }
		].filter((group) => group.websites.length > 0)
	);
	let visibilityFilter = $state<ProjectVisibility[]>([]);
	// Archived projects stay out of the way until their filter is turned on.
	let statusFilter = $state<ProjectStatus[]>(['dependabot-on', 'dependabot-off']);

	type ProjectEntry = PageData['projects'][number];

	/** A project whose Dependabot state is unknown needs both Dependabot filters on. */
	function projectStatuses(p: ProjectEntry): ProjectStatus[] {
		if (p.archived) return ['archived'];
		if (p.dependabotAlerts === null) return ['dependabot-on', 'dependabot-off'];
		return [p.dependabotAlerts ? 'dependabot-on' : 'dependabot-off'];
	}

	// Empty group = no restriction; OR within a group, AND across groups.
	function matchesProjectFilters(p: ProjectEntry): boolean {
		const visibility: ProjectVisibility = p.private ? 'private' : 'public';
		if (visibilityFilter.length && !visibilityFilter.includes(visibility)) return false;
		return (
			!statusFilter.length || projectStatuses(p).every((status) => statusFilter.includes(status))
		);
	}

	const searchedProjects = $derived(
		data.projects.filter((p) =>
			matches(p.name, p.descriptionOverride ?? p.description, p.language, p.fullName)
		)
	);
	const filteredProjects = $derived(searchedProjects.filter(matchesProjectFilters));
	const filteredMarkets = $derived(
		data.markets.filter((m) =>
			matches(
				m.title,
				m.city,
				m.country,
				liveStatus(m, now),
				liveCountdown(m, now),
				m.hoursLabel,
				m.supplementalDetail
			)
		)
	);

	let isMac = $state(false);
	onMount(() => {
		isMac = /mac/i.test(navigator.platform);
	});

	// Ctrl+K, or ⌘K on a Mac, focuses the filter.
	function onKeydown(e: KeyboardEvent) {
		const modifier = isMac ? e.metaKey : e.ctrlKey;
		if (modifier && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			filterInput?.focus();
			filterInput?.select();
		}
	}

	function timeIn(tz: string): string {
		return new Intl.DateTimeFormat('en-GB', {
			timeZone: tz,
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
			hour12: false
		}).format(clock.now);
	}

	function dateIn(tz: string): string {
		return new Intl.DateTimeFormat('en-GB', {
			timeZone: tz,
			weekday: 'short',
			day: 'numeric',
			month: 'short'
		}).format(clock.now);
	}

	function marketStatusLabel(status: string): string {
		return status ? status[0].toUpperCase() + status.slice(1) : 'Unknown';
	}

	type MarketEntry = PageData['markets'][number];

	// The next upcoming transition fully determines the live status and countdown:
	// a pending `close` means the market is open now; a pending `open`/`reopen`
	// means it is closed. Recomputed every second via the reactive `now`.
	function nextTransition(market: MarketEntry, now: Date) {
		const t = now.getTime();
		return market.transitions?.find((transition) => transition.at > t) ?? null;
	}

	function liveStatus(market: MarketEntry, now: Date): 'open' | 'closed' {
		const next = nextTransition(market, now);
		if (!next) return market.currentStatus;
		return next.kind === 'close' ? 'open' : 'closed';
	}

	function liveCountdown(market: MarketEntry, now: Date): string {
		const next = nextTransition(market, now);
		if (!next) return market.countdownLabel;
		const prefix = next.kind === 'close' ? 'Closes' : next.kind === 'reopen' ? 'Reopens' : 'Opens';
		const totalMinutes = Math.max(0, Math.ceil((next.at - now.getTime()) / 60_000));
		const hours = Math.floor(totalMinutes / 60);
		const minutes = totalMinutes % 60;
		return `${prefix} in ${hours}h ${minutes.toString().padStart(2, '0')}m`;
	}

	const now = $derived(clock.now);
</script>

<svelte:window onkeydown={onKeydown} />
<svelte:document onvisibilitychange={refreshWeatherWhenVisible}></svelte:document>

<svelte:head>
	<title>Hub</title>
	<meta name="description" content="Personal hub: websites, GitHub projects, clocks and weather." />
</svelte:head>

<div
	class="flex min-h-svh flex-col bg-background text-foreground"
	{@attach refreshWebsiteHealth}
	{@attach refreshWeatherWhileMounted}
>
	<!-- Filter bar (sticky, top) -->
	<header class="sticky top-0 z-20 bg-background">
		<div class="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3">
			<InputGroup.Root class="flex-1 rounded-full">
				<InputGroup.Input
					bind:ref={filterInput}
					bind:value={q}
					placeholder="Filter websites, projects and markets…"
					aria-label="Filter"
					aria-keyshortcuts="Control+K Meta+K"
				/>
				<InputGroup.Addon class="pr-0.5 pl-4">
					<Search />
				</InputGroup.Addon>
				<InputGroup.Addon align="inline-end" class="pointer-coarse:hidden" aria-hidden="true">
					<Kbd>{isMac ? '⌘K' : 'Ctrl K'}</Kbd>
				</InputGroup.Addon>
			</InputGroup.Root>
			<Button variant="ghost" size="icon" onclick={toggleMode} aria-label="Toggle theme">
				<Sun class="size-4.5 dark:hidden" />
				<Moon class="hidden size-4.5 dark:block" />
			</Button>

			<Button variant="secondary" href={resolve('admin')}>
				<Settings />
				<span class="hidden sm:inline">Admin</span>
			</Button>
		</div>
	</header>

	<main class="mx-auto w-full max-w-6xl flex-1 space-y-10 px-4 pt-4 pb-10">
		<!-- City clocks + weather -->
		{#if data.cities.length}
			<section aria-labelledby="cities">
				<h2 id="cities" class="mb-3 text-base font-semibold">Cities</h2>

				<CardGrid>
					{#each data.cities as city (city.id)}
						{const weather = $derived(weatherByCity[city.id])}
						<li class={['isolate p-4', city.favorite && 'bg-favorite-soft!']}>
							{#if city.favorite}<FavoriteHearts />{/if}
							<div class="flex items-baseline justify-between gap-3">
								<span class="truncate font-medium">{city.name}</span>
								<span class="text-3xl font-medium tracking-tight tabular-nums">
									{timeIn(city.timezone)}
								</span>
							</div>
							<div
								class="mt-0.5 flex items-center justify-between gap-3 text-xs text-muted-foreground"
							>
								<span class="whitespace-nowrap">{dateIn(city.timezone)}</span>
								{#if weather}
									<span class="flex min-w-0 items-center gap-1.5">
										<WeatherIcon icon={weather.icon} class="size-4 shrink-0" />
										<span class="font-medium whitespace-nowrap text-foreground tabular-nums">
											{weather.temperature}{weather.unit}
										</span>
										<span class="truncate">{weather.label}</span>
									</span>
								{/if}
							</div>
						</li>
					{/each}
				</CardGrid>
			</section>
		{/if}

		<!-- Market status -->
		{#if filteredMarkets.length}
			<section aria-labelledby="markets">
				<h2 id="markets" class="mb-3 text-base font-semibold">Markets</h2>

				<CardGrid>
					{#each filteredMarkets as market (market.id)}
						{const status = $derived(liveStatus(market, now))}
						<li class={['isolate p-4', market.favorite && 'bg-favorite-soft!']}>
							{#if market.favorite}<FavoriteHearts />{/if}
							<div class="flex items-center justify-between gap-3">
								<span class="truncate font-medium">{market.title}</span>
								<Badge variant={status === 'open' ? 'success' : 'secondary'}>
									{marketStatusLabel(status)}
								</Badge>
							</div>
							<div class="mt-0.5 flex justify-between gap-3 text-xs text-muted-foreground">
								<span class="truncate">{market.city}, {market.country}</span>
								<span class="shrink-0 tabular-nums">{liveCountdown(market, now)}</span>
							</div>
							<div class="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
								<span class="tabular-nums">{market.hoursLabel}</span>
								{#if market.supplementalDetail}
									<IconTooltip
										message={market.supplementalDetail}
										class="-my-1 hover:text-foreground"
										aria-label={`Schedule detail for ${market.title}`}
									>
										<Info class="size-3.5" />
									</IconTooltip>
								{/if}
							</div>
						</li>
					{/each}
				</CardGrid>
			</section>
		{/if}

		<!-- Websites -->
		{#if filteredWebsites.length}
			{#each websiteGroups as group (group.id)}
				<section aria-labelledby={`websites-${group.id}`}>
					<h2 id={`websites-${group.id}`} class="mb-3 text-base font-semibold">
						{group.title}
					</h2>

					<CardGrid>
						{#each group.websites as site (site.id)}
							{const favicon = $derived(faviconUrls(site.id, site.iconVersion))}
							<li
								class={[
									'group isolate hover:bg-[linear-gradient(var(--muted),var(--muted))]',
									site.favorite && 'bg-favorite-soft!'
								]}
							>
								{#if site.favorite}<FavoriteHearts />{/if}
								<a
									href={site.url}
									target="_blank"
									rel="noopener noreferrer"
									class={[
										'flex h-full gap-3 rounded-lg -outline-offset-2',
										site.kind === 'personal' ? 'pr-12' : 'pr-4'
									]}
								>
									<WebsiteIcon lightSrc={favicon.light} darkSrc={favicon.dark} />
									<span class="min-w-0 flex-1 self-center py-3">
										<span class="flex items-center gap-1.5 font-medium">
											<span class="truncate">{site.title}</span>
											<ExternalLink
												class="size-3.5 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100"
											/>
										</span>
										{#if site.description}
											<span class="line-clamp-2 text-xs text-muted-foreground">
												{site.description}
											</span>
										{/if}
									</span>
								</a>
								{#if site.kind === 'personal'}
									{const health = $derived(healthFor(site))}
									<IconTooltip
										message={healthLabel(health)}
										data-health-status={health?.state ?? 'unknown'}
										class="absolute top-1/2 right-2.5 -translate-y-1/2"
									>
										<span
											class={[
												'size-2 rounded-full',
												health?.state === 'healthy'
													? 'bg-success'
													: health?.state === 'unhealthy'
														? 'bg-destructive'
														: 'bg-muted-foreground'
											]}
										></span>
									</IconTooltip>
								{/if}
							</li>
						{/each}
					</CardGrid>
				</section>
			{/each}
		{:else if data.websites.length}
			<section>
				<p class="text-sm text-muted-foreground">No websites match "{q}".</p>
			</section>
		{/if}

		<!-- GitHub projects -->
		<section>
			<div class="mb-3 flex flex-wrap items-center justify-between gap-x-2">
				<h2 class="text-base font-semibold whitespace-nowrap">GitHub projects</h2>
				{#if data.projects.length}
					<ProjectFilters bind:visibility={visibilityFilter} bind:status={statusFilter} />
				{/if}
			</div>
			{#if filteredProjects.length}
				<CardGrid>
					{#each filteredProjects as project (project.id)}
						<li class={['isolate flex flex-col p-4', project.favorite && 'bg-favorite-soft!']}>
							{#if project.favorite}<FavoriteHearts />{/if}
							<div class="flex items-center justify-between gap-2">
								<a
									href={project.url}
									target="_blank"
									rel="noopener noreferrer"
									class="truncate font-medium -outline-offset-2 hover:underline"
								>
									{project.name}
								</a>
								<div class="-my-1 -mr-1 flex shrink-0 items-center">
									{#if project.archived}
										<IconTooltip message="Archived repository" data-archived class="text-warning">
											<Archive class="size-4" />
										</IconTooltip>
									{:else if project.dependabotAlerts !== null}
										{const DependabotIcon = $derived(
											project.dependabotAlerts ? ShieldCheck : ShieldOff
										)}
										{const dependabotLabel = $derived(
											`Dependabot alerts ${project.dependabotAlerts ? 'enabled' : 'disabled'}`
										)}
										<IconTooltip
											message={dependabotLabel}
											data-dependabot-alerts={project.dependabotAlerts ? 'enabled' : 'disabled'}
											class={project.dependabotAlerts ? 'text-success' : 'text-destructive'}
										>
											<DependabotIcon class="size-4" />
										</IconTooltip>
									{/if}
								</div>
							</div>
							{#if project.descriptionOverride ?? project.description}
								<p class="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
									{project.descriptionOverride ?? project.description}
								</p>
							{/if}
							<div class="mt-auto flex items-center gap-3 pt-2 text-xs text-muted-foreground">
								{#if project.language}
									<span>{project.language}</span>
								{/if}
								<span class="inline-flex items-center gap-1 tabular-nums">
									<Star class="size-3" />
									{project.stars}
								</span>
								{#if project.private}
									<span class="inline-flex items-center gap-1" data-visibility="private">
										<Lock class="size-3" />Private
									</span>
								{:else}
									<span class="inline-flex items-center gap-1" data-visibility="public">
										<Globe class="size-3" />Public
									</span>
								{/if}
								{#if project.homepage}
									<a
										href={project.homepage}
										target="_blank"
										rel="noopener noreferrer"
										class="ml-auto inline-flex items-center gap-1 hover:text-foreground hover:underline"
									>
										<ExternalLink class="size-3" /> Site
									</a>
								{/if}
							</div>
						</li>
					{/each}
				</CardGrid>
			{:else if data.projects.length}
				<p class="text-sm text-muted-foreground">
					{searchedProjects.length
						? 'No projects match the current filters.'
						: `No projects match "${q}".`}
				</p>
			{:else}
				<p class="text-sm text-muted-foreground">
					No projects to show. Open
					<a class="text-primary-ink underline hover:text-foreground" href={resolve('admin')}>
						Admin
					</a>
					to sync or unhide projects.
				</p>
			{/if}
		</section>
	</main>

	<!-- Footer -->
	<footer>
		<div
			class="mx-auto flex max-w-6xl items-center justify-center px-4 py-3 text-xs pointer-coarse:py-2.5"
		>
			<a
				href="https://legal.kaufmann.dev/imprint?site=hub.kaufmann.dev"
				target="_blank"
				rel="noopener noreferrer"
				class="rounded-md p-3 text-muted-foreground hover:text-foreground pointer-coarse:py-3.5"
			>
				Imprint
			</a>
			<a
				href="https://legal.kaufmann.dev/privacy?site=hub.kaufmann.dev"
				target="_blank"
				rel="noopener noreferrer"
				class="rounded-md p-3 text-muted-foreground hover:text-foreground pointer-coarse:py-3.5"
			>
				Privacy
			</a>
		</div>
	</footer>
</div>
