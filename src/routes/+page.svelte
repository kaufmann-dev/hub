<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		Search,
		Star,
		ExternalLink,
		Settings,
		Sun,
		Moon,
		Landmark,
		Info,
		ShieldCheck,
		ShieldOff,
		Archive,
		Lock,
		Globe
	} from '@lucide/svelte';
	import { toggleMode } from 'mode-watcher';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import IconTooltip from '#lib/components/hub/IconTooltip.svelte';
	import { clock } from '#lib/clock.svelte.js';
	import { faviconUrls } from '#lib/favicon.js';
	import WeatherIcon from '#lib/components/hub/WeatherIcon.svelte';
	import GithubMark from '#lib/components/hub/GithubMark.svelte';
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

	// "/" focuses the filter unless the user is already typing in a field.
	function onKeydown(e: KeyboardEvent) {
		const target = e.target as HTMLElement | null;
		const typing = target && ['INPUT', 'TEXTAREA'].includes(target.tagName);
		if (e.key === '/' && !typing) {
			e.preventDefault();
			filterInput?.focus();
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
	<header class="sticky top-0 z-20 border-b bg-background/80 backdrop-blur">
		<div class="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
			<div class="relative flex-1">
				<Search
					class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
				/>
				<Input
					bind:ref={filterInput}
					bind:value={q}
					placeholder="Filter websites, projects and markets…  (press /)"
					class="pl-9"
					aria-label="Filter"
				/>
			</div>
			<Button variant="ghost" size="icon" onclick={toggleMode} aria-label="Toggle theme">
				<Sun class="size-4 dark:hidden" />
				<Moon class="hidden size-4 dark:block" />
			</Button>

			<Button variant="outline" size="sm" href={resolve('admin')}>
				<Settings class="size-4" />
				<span class="hidden sm:inline">Admin</span>
			</Button>
		</div>
	</header>

	<main class="mx-auto w-full max-w-6xl flex-1 space-y-10 px-4 py-8">
		<!-- City clocks + weather -->
		{#if data.cities.length}
			<section aria-labelledby="cities">
				<h2
					id="cities"
					class="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase"
				>
					Cities
				</h2>

				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{#each data.cities as city (city.id)}
						{const weather = $derived(weatherByCity[city.id])}
						<div
							class="flex items-center justify-between rounded-xl border bg-card p-5 text-card-foreground"
						>
							<div>
								<div class="text-sm font-medium text-muted-foreground">{city.name}</div>
								<div class="font-mono text-3xl tabular-nums">{timeIn(city.timezone)}</div>
								<div class="text-xs text-muted-foreground">{dateIn(city.timezone)}</div>
							</div>
							{#if weather}
								<div class="flex flex-col items-center">
									<WeatherIcon icon={weather.icon} class="size-7 text-muted-foreground" />
									<div class="mt-1 text-xl font-semibold">{weather.temperature}{weather.unit}</div>
									<div class="text-xs text-muted-foreground">{weather.label}</div>
								</div>
							{/if}
						</div>
					{/each}
				</div>
			</section>
		{/if}

		<!-- Market status -->
		{#if filteredMarkets.length}
			<section aria-labelledby="markets">
				<h2
					id="markets"
					class="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase"
				>
					Markets
				</h2>

				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{#each filteredMarkets as market (market.id)}
						{const status = $derived(liveStatus(market, now))}
						<div class="rounded-xl border bg-card p-4 text-card-foreground">
							<div class="flex items-start justify-between gap-3">
								<div class="min-w-0">
									<div class="flex items-center gap-2 font-medium">
										<Landmark class="size-4 shrink-0 text-muted-foreground" />
										<span class="truncate">{market.title}</span>
									</div>
									<div class="mt-1 truncate text-sm text-muted-foreground">
										{market.city}, {market.country}
									</div>
								</div>
								<div class="flex shrink-0 flex-col items-end gap-1">
									<div
										class={[
											'inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-xs font-medium',
											status === 'open'
												? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
												: 'bg-muted/60 text-muted-foreground'
										]}
									>
										<span
											class={[
												'size-1.5 rounded-full',
												status === 'open' ? 'bg-emerald-500' : 'bg-muted-foreground/60'
											]}
										></span>
										{marketStatusLabel(status)}
									</div>
									<div class="text-xs text-muted-foreground">{liveCountdown(market, now)}</div>
								</div>
							</div>
							<div
								class="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground"
							>
								<span class="font-mono tabular-nums">{market.hoursLabel}</span>
								{#if market.supplementalDetail}
									<IconTooltip
										message={market.supplementalDetail}
										class="-my-2 -mr-1 hover:text-foreground"
										aria-label={`Schedule detail for ${market.title}`}
									>
										<Info class="size-3.5" />
									</IconTooltip>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</section>
		{/if}

		<!-- Websites -->
		{#if filteredWebsites.length}
			{#each websiteGroups as group (group.id)}
				<section aria-labelledby={`websites-${group.id}`}>
					<h2
						id={`websites-${group.id}`}
						class="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase"
					>
						{group.title}
					</h2>

					<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{#each group.websites as site (site.id)}
							{const favicon = $derived(faviconUrls(site.id, site.iconVersion))}
							<div
								class="group relative flex flex-col rounded-xl border bg-card p-4 text-card-foreground hover:border-primary/50"
							>
								<a
									href={site.url}
									target="_blank"
									rel="noopener noreferrer"
									class="flex items-start gap-3"
								>
									<WebsiteIcon lightSrc={favicon.light} darkSrc={favicon.dark} />
									<span class="min-w-0 flex-1">
										<span
											class={[
												'flex w-full items-center gap-2 font-medium',
												site.kind === 'personal' && 'pr-6'
											]}
										>
											<span class="flex min-w-0 items-center gap-1.5">
												<span class="truncate">{site.title}</span>
												<ExternalLink
													class="size-3.5 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100"
												/>
											</span>
										</span>
										{#if site.description}
											<span class="line-clamp-2 text-sm text-muted-foreground">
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
										class="absolute top-4 right-2"
									>
										<span
											class={[
												'size-2 rounded-full',
												health?.state === 'healthy'
													? 'bg-emerald-500'
													: health?.state === 'unhealthy'
														? 'bg-red-500'
														: 'bg-muted-foreground/50'
											]}
										></span>
									</IconTooltip>
								{/if}
							</div>
						{/each}
					</div>
				</section>
			{/each}
		{:else if data.websites.length}
			<section>
				<p class="text-sm text-muted-foreground">No websites match "{q}".</p>
			</section>
		{/if}

		<!-- GitHub projects -->
		<section>
			<div class="mb-3 flex items-center justify-between gap-3">
				<h2 class="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
					GitHub projects
				</h2>
				{#if data.projects.length}
					<ProjectFilters bind:visibility={visibilityFilter} bind:status={statusFilter} />
				{/if}
			</div>
			{#if filteredProjects.length}
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{#each filteredProjects as project (project.id)}
						<div
							class={[
								'group relative isolate flex flex-col rounded-xl border bg-card p-4 text-card-foreground',
								project.favorite
									? 'border-rose-500/40 hover:border-rose-500/80 dark:border-rose-400/40 dark:hover:border-rose-400/80'
									: 'hover:border-primary/50'
							]}
						>
							{#if project.favorite}<FavoriteHearts />{/if}
							<div class="flex items-center justify-between gap-2">
								<a
									href={project.url}
									target="_blank"
									rel="noopener noreferrer"
									class="flex min-w-0 items-center gap-2 font-medium"
								>
									<GithubMark class="size-4 shrink-0" />
									<span class="truncate">{project.name}</span>
								</a>
								<div class="-mr-1 flex shrink-0 items-center">
									{#if project.archived}
										<IconTooltip message="Archived repository" data-archived class="text-amber-500">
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
											class={project.dependabotAlerts ? 'text-emerald-500' : 'text-red-500'}
										>
											<DependabotIcon class="size-4" />
										</IconTooltip>
									{/if}
								</div>
							</div>
							{#if project.descriptionOverride ?? project.description}
								<p class="mt-1 line-clamp-2 flex-1 text-sm text-muted-foreground">
									{project.descriptionOverride ?? project.description}
								</p>
							{/if}
							<div class="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
								{#if project.language}
									<span>{project.language}</span>
								{/if}
								<span class="inline-flex items-center gap-1">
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
										class="ml-auto inline-flex items-center gap-1 hover:text-foreground"
									>
										<ExternalLink class="size-3" /> Site
									</a>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{:else if data.projects.length}
				<p class="text-sm text-muted-foreground">
					{searchedProjects.length
						? 'No projects match the current filters.'
						: `No projects match "${q}".`}
				</p>
			{:else}
				<p class="text-sm text-muted-foreground">
					No projects to show. Open
					<a class="underline" href={resolve('admin')}>Admin</a>
					to sync or unhide projects.
				</p>
			{/if}
		</section>
	</main>

	<!-- Footer -->
	<footer class="border-t">
		<div class="mx-auto flex max-w-6xl items-center justify-center gap-4 px-4 py-6 text-sm">
			<a
				href="https://legal.kaufmann.dev/imprint?site=hub.kaufmann.dev"
				target="_blank"
				rel="noopener noreferrer"
				class="text-muted-foreground hover:text-foreground"
			>
				Imprint
			</a>
			<span class="text-muted-foreground">·</span>
			<a
				href="https://legal.kaufmann.dev/privacy?site=hub.kaufmann.dev"
				target="_blank"
				rel="noopener noreferrer"
				class="text-muted-foreground hover:text-foreground"
			>
				Privacy
			</a>
		</div>
	</footer>
</div>
