<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import { enhance, type SubmitFunction } from '$app/forms';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import {
		Plus,
		Pencil,
		Trash2,
		RefreshCw,
		LogOut,
		Eye,
		EyeOff,
		Heart,
		Star,
		ArrowLeft,
		Archive,
		Lock,
		RotateCcw
	} from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { SOURCES, TRIGGERS, type DndEvent } from 'svelte-dnd-action';
	import {
		flattenZoneIds,
		groupValueById,
		replaceZone,
		sameOrder,
		sameRecord,
		toSortItems,
		type AdminSortItem,
		type SortZones
	} from '#lib/admin/reorder.js';
	import AdminSortableList from '#lib/components/admin/AdminSortableList.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import type { PageData } from './$types';

	type AdminTab = 'websites' | 'projects' | 'cities' | 'markets';
	type WebsiteKind = 'personal' | 'third_party';
	type Row = { id: number };
	type WebsiteZones = SortZones<WebsiteKind>;
	type SortEvent = CustomEvent<DndEvent<AdminSortItem>>;

	const adminTabs = ['websites', 'projects', 'cities', 'markets'] as const;
	const websiteGroupOrder = ['personal', 'third_party'] as const;
	const toastIds = {
		faviconRefresh: 'admin-favicon-refresh',
		projectSync: 'admin-project-sync',
		marketImport: 'admin-market-import',
		reorder: 'admin-reorder'
	} as const;

	let { data }: { data: PageData } = $props();
	let syncing = $state(false);
	let refreshingFavicons = $state(false);
	let importingMarkets = $state(false);
	let savingReorder = $state<AdminTab | null>(null);
	let websiteOrder = $state.raw<number[] | null>(null);
	let projectOrder = $state.raw<number[] | null>(null);
	let cityOrder = $state.raw<number[] | null>(null);
	let marketOrder = $state.raw<number[] | null>(null);
	let websiteKindOverrides = $state.raw<Record<string, WebsiteKind>>({});
	let websiteDraft = $state.raw<WebsiteZones | null>(null);
	let projectDraft = $state.raw<AdminSortItem[] | null>(null);
	let cityDraft = $state.raw<AdminSortItem[] | null>(null);
	let marketDraft = $state.raw<AdminSortItem[] | null>(null);
	let activeTab = $derived(normalizeTab(page.url.searchParams.get('tab')));
	let displayedWebsites = $derived(
		orderedRows(data.websites, websiteOrder).map((site) => ({
			...site,
			kind: websiteKindFor(site)
		}))
	);
	let personalWebsites = $derived(displayedWebsites.filter((site) => site.kind === 'personal'));
	let thirdPartyWebsites = $derived(
		displayedWebsites.filter((site) => site.kind === 'third_party')
	);
	let websiteGroups = $derived([
		{
			id: 'personal' as const,
			title: 'Personal websites',
			emptyLabel: 'Drop personal websites here'
		},
		{
			id: 'third_party' as const,
			title: 'Third-party websites',
			emptyLabel: 'Drop third-party websites here'
		}
	]);
	let baseWebsiteZones = $derived<WebsiteZones>({
		personal: toSortItems(
			personalWebsites,
			(site) => site.title,
			(site) => site.hidden
		),
		third_party: toSortItems(
			thirdPartyWebsites,
			(site) => site.title,
			(site) => site.hidden
		)
	});
	let websiteZones = $derived(websiteDraft ?? baseWebsiteZones);
	let websiteById = $derived(new Map(displayedWebsites.map((site) => [site.id, site])));
	let displayedProjects = $derived(orderedRows(data.projects, projectOrder));
	let allHidden = $derived(displayedProjects.every((p) => p.hidden));
	let projectItems = $derived(
		projectDraft ??
			toSortItems(
				displayedProjects,
				(project) => project.name,
				(project) => project.hidden
			)
	);
	let projectById = $derived(new Map(displayedProjects.map((project) => [project.id, project])));
	let displayedCities = $derived(orderedRows(data.cities, cityOrder));
	let displayedMarkets = $derived(orderedRows(data.markets, marketOrder));
	let cityItems = $derived(
		cityDraft ??
			toSortItems(
				displayedCities,
				(city) => city.name,
				(city) => city.hidden
			)
	);
	let marketItems = $derived(
		marketDraft ??
			toSortItems(
				displayedMarkets,
				(market) => market.market.title,
				(market) => market.hidden
			)
	);
	let cityById = $derived(new Map(displayedCities.map((city) => [city.id, city])));
	let marketById = $derived(new Map(displayedMarkets.map((market) => [market.id, market])));

	function normalizeTab(tab: string | null): AdminTab {
		return adminTabs.includes(tab as AdminTab) ? (tab as AdminTab) : 'websites';
	}

	function setActiveTab(tab: string) {
		const nextTab = normalizeTab(tab);
		goto(resolve(`admin?tab=${nextTab}`), { shallow: true, replace: true, state: page.state });
	}

	/** Action URLs do not carry the open tab, so landing on them would lose it and the scroll position. */
	type ActionData = Record<string, unknown> | undefined;
	const stayOnPage: SubmitFunction<ActionData, ActionData> = () => {
		return ({ update }) => update({ navigate: false });
	};

	function orderedRows<T extends Row>(rows: T[], order: number[] | null): T[] {
		if (!order) return rows;

		const rowsById = new Map(rows.map((row) => [row.id, row]));
		const ordered = order.flatMap((id) => {
			const row = rowsById.get(id);
			return row ? [row] : [];
		});
		const orderedIds = new Set(order);
		return [...ordered, ...rows.filter((row) => !orderedIds.has(row.id))];
	}

	function asWebsiteKind(kind: string): WebsiteKind {
		return kind === 'third_party' ? 'third_party' : 'personal';
	}

	function websiteKindFor(site: PageData['websites'][number]): WebsiteKind {
		return websiteKindOverrides[String(site.id)] ?? asWebsiteKind(site.kind);
	}

	function websiteKindById(overrides = websiteKindOverrides): Record<string, WebsiteKind> {
		return Object.fromEntries(
			data.websites.map((site) => [
				String(site.id),
				overrides[String(site.id)] ?? asWebsiteKind(site.kind)
			])
		);
	}

	function currentIds(type: AdminTab): number[] {
		if (type === 'websites') {
			return [...personalWebsites, ...thirdPartyWebsites].map((row) => row.id);
		}
		if (type === 'projects') return displayedProjects.map((row) => row.id);
		if (type === 'markets') return displayedMarkets.map((row) => row.id);
		return displayedCities.map((row) => row.id);
	}

	function setOrder(type: AdminTab, ids: number[] | null) {
		if (type === 'websites') {
			websiteOrder = ids;
		} else if (type === 'projects') {
			projectOrder = ids;
		} else if (type === 'cities') {
			cityOrder = ids;
		} else {
			marketOrder = ids;
		}
	}

	function reorderBody(type: AdminTab, ids: number[], websiteKinds = websiteKindOverrides) {
		if (type === 'websites') return { type, ids, kindById: websiteKindById(websiteKinds) };
		return { type, ids };
	}

	function clearDraft(type: AdminTab) {
		if (type === 'websites') websiteDraft = null;
		else if (type === 'projects') projectDraft = null;
		else if (type === 'cities') cityDraft = null;
		else marketDraft = null;
	}

	async function persistReorder(
		type: AdminTab,
		nextIds: number[],
		nextWebsiteKinds = websiteKindById()
	) {
		const previousIds = currentIds(type);
		const previousWebsiteKindOverrides = websiteKindOverrides;
		const orderChanged = !sameOrder(previousIds, nextIds);
		const groupChanged = type === 'websites' && !sameRecord(websiteKindById(), nextWebsiteKinds);

		if (!orderChanged && !groupChanged) {
			clearDraft(type);
			return;
		}

		setOrder(type, nextIds);
		if (type === 'websites') websiteKindOverrides = nextWebsiteKinds;
		savingReorder = type;
		try {
			const response = await fetch('/admin/api/reorder', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(reorderBody(type, nextIds, nextWebsiteKinds))
			});

			if (!response.ok) throw new Error('Reorder failed');
		} catch {
			setOrder(type, previousIds);
			websiteKindOverrides = previousWebsiteKindOverrides;
			toast.error('Order could not be saved. The previous order was restored.', {
				id: toastIds.reorder
			});
		} finally {
			clearDraft(type);
			savingReorder = null;
		}
	}

	function updateWebsiteDraft(group: WebsiteKind, items: AdminSortItem[]): WebsiteZones {
		const next = replaceZone(websiteDraft ?? websiteZones, group, items);
		websiteDraft = next;
		return next;
	}

	function commitWebsites(zones: WebsiteZones) {
		void persistReorder(
			'websites',
			flattenZoneIds(zones, websiteGroupOrder),
			groupValueById(zones, { personal: 'personal', third_party: 'third_party' })
		);
	}

	function handleWebsiteConsider(group: WebsiteKind, event: SortEvent) {
		const zones = updateWebsiteDraft(group, event.detail.items);
		const { source, trigger } = event.detail.info;
		if (trigger === TRIGGERS.DRAG_STARTED) toast.dismiss(toastIds.reorder);
		if (source === SOURCES.KEYBOARD && trigger === TRIGGERS.DRAG_STOPPED) {
			commitWebsites(zones);
		}
	}

	function handleWebsiteFinalize(group: WebsiteKind, event: SortEvent) {
		const zones = updateWebsiteDraft(group, event.detail.items);
		const { source, trigger } = event.detail.info;
		if (source !== SOURCES.POINTER) return;
		if (trigger === TRIGGERS.DROPPED_OUTSIDE_OF_ANY) {
			websiteDraft = null;
		} else if (trigger === TRIGGERS.DROPPED_INTO_ZONE) {
			commitWebsites(zones);
		}
	}

	function handleProjectConsider(event: SortEvent) {
		projectDraft = [...event.detail.items];
		const { source, trigger } = event.detail.info;
		if (trigger === TRIGGERS.DRAG_STARTED) toast.dismiss(toastIds.reorder);
		if (source === SOURCES.KEYBOARD && trigger === TRIGGERS.DRAG_STOPPED) {
			void persistReorder('projects', flattenZoneIds({ projects: projectDraft }, ['projects']));
		}
	}

	function handleProjectFinalize(event: SortEvent) {
		projectDraft = [...event.detail.items];
		const { source, trigger } = event.detail.info;
		if (source !== SOURCES.POINTER) return;
		if (trigger === TRIGGERS.DROPPED_OUTSIDE_OF_ANY) {
			projectDraft = null;
		} else if (trigger === TRIGGERS.DROPPED_INTO_ZONE) {
			void persistReorder('projects', flattenZoneIds({ projects: projectDraft }, ['projects']));
		}
	}

	function handleCityConsider(event: SortEvent) {
		cityDraft = [...event.detail.items];
		const { source, trigger } = event.detail.info;
		if (trigger === TRIGGERS.DRAG_STARTED) toast.dismiss(toastIds.reorder);
		if (source === SOURCES.KEYBOARD && trigger === TRIGGERS.DRAG_STOPPED) {
			void persistReorder('cities', flattenZoneIds({ cities: cityDraft }, ['cities']));
		}
	}

	function handleCityFinalize(event: SortEvent) {
		cityDraft = [...event.detail.items];
		const { source, trigger } = event.detail.info;
		if (source !== SOURCES.POINTER) return;
		if (trigger === TRIGGERS.DROPPED_OUTSIDE_OF_ANY) {
			cityDraft = null;
		} else if (trigger === TRIGGERS.DROPPED_INTO_ZONE) {
			void persistReorder('cities', flattenZoneIds({ cities: cityDraft }, ['cities']));
		}
	}

	function handleMarketConsider(event: SortEvent) {
		marketDraft = [...event.detail.items];
		const { source, trigger } = event.detail.info;
		if (trigger === TRIGGERS.DRAG_STARTED) toast.dismiss(toastIds.reorder);
		if (source === SOURCES.KEYBOARD && trigger === TRIGGERS.DRAG_STOPPED) {
			void persistReorder('markets', flattenZoneIds({ markets: marketDraft }, ['markets']));
		}
	}

	function handleMarketFinalize(event: SortEvent) {
		marketDraft = [...event.detail.items];
		const { source, trigger } = event.detail.info;
		if (source !== SOURCES.POINTER) return;
		if (trigger === TRIGGERS.DROPPED_OUTSIDE_OF_ANY) {
			marketDraft = null;
		} else if (trigger === TRIGGERS.DROPPED_INTO_ZONE) {
			void persistReorder('markets', flattenZoneIds({ markets: marketDraft }, ['markets']));
		}
	}

	// On phones the buttons share one row over the full width.
	const toolbar =
		'flex gap-2 sm:justify-end max-sm:*:flex-1 max-sm:[&_:is(a,button)]:w-full max-sm:[&_:is(a,button)]:px-2 max-[22rem]:[&_svg]:hidden';
</script>

<svelte:head><title>Admin · Hub</title></svelte:head>

<div class="min-h-svh bg-background text-foreground">
	<header class="border-b bg-card">
		<div class="mx-auto flex max-w-5xl items-center justify-between px-4 py-2">
			<div class="-ml-2 flex items-center gap-2">
				<a
					href={resolve('/')}
					class={buttonVariants({ variant: 'ghost', size: 'icon' })}
					aria-label="Back to hub"
				>
					<ArrowLeft />
				</a>
				<h1 class="text-base font-semibold">Hub admin</h1>
			</div>
			<form method="POST" action="/auth/logout">
				<Button type="submit" variant="outline">
					<LogOut class="size-4" /> Logout
				</Button>
			</form>
		</div>
	</header>

	<main class="mx-auto max-w-5xl px-4 py-6">
		<Tabs.Root value={activeTab} onValueChange={setActiveTab}>
			<Tabs.List class="no-scrollbar overflow-x-auto overflow-y-hidden">
				<Tabs.Trigger value="websites">Websites ({data.websites.length})</Tabs.Trigger>
				<Tabs.Trigger value="projects">Projects ({data.projects.length})</Tabs.Trigger>
				<Tabs.Trigger value="cities">Cities ({data.cities.length})</Tabs.Trigger>
				<Tabs.Trigger value="markets">Markets ({data.markets.length})</Tabs.Trigger>
			</Tabs.List>

			<!-- Websites -->
			<Tabs.Content value="websites" class="space-y-4 pt-2">
				<div class={toolbar}>
					<form
						method="POST"
						action="?/refreshFavicons"
						{@attach fromAction(enhance, () => () => {
							refreshingFavicons = true;
							toast.dismiss(toastIds.faviconRefresh);
							return async ({ result, update }) => {
								try {
									if (result.type === 'success') {
										const refreshed = (result.data?.refreshed as number | undefined) ?? 0;
										const failed = (result.data?.failed as { title: string }[] | undefined) ?? [];
										const message = `Refreshed ${refreshed} icons${failed.length ? `; ${failed.length} failed.` : '.'}`;
										if (failed.length === 0) {
											toast.success(message, { id: toastIds.faviconRefresh });
										} else {
											toast.warning(message, {
												id: toastIds.faviconRefresh,
												description: `${failed.length === 1 ? 'Failed website' : 'Failed websites'}: ${failed.map((site) => site.title).join(', ')}`,
												duration: 8000
											});
										}
									} else {
										toast.error('Icon refresh failed.', { id: toastIds.faviconRefresh });
									}
									await update({ navigate: false });
								} finally {
									refreshingFavicons = false;
								}
							};
						})}
					>
						<Button type="submit" variant="outline" disabled={refreshingFavicons}>
							<RefreshCw class={['size-4', refreshingFavicons && 'animate-spin']} />
							{refreshingFavicons ? 'Refreshing…' : 'Refresh icons'}
						</Button>
					</form>

					<a href={resolve('admin/websites')} class={buttonVariants()}>
						<Plus class="size-4" />Add website
					</a>
				</div>
				<div class="space-y-6">
					{#each websiteGroups as group (group.id)}
						<section class="space-y-2" aria-labelledby={`websites-${group.id}`}>
							<h2 id={`websites-${group.id}`} class="text-sm font-medium">
								{group.title}
							</h2>
							<AdminSortableList
								items={websiteZones[group.id]}
								label={group.title}
								zoneType="admin-websites"
								disabled={savingReorder === 'websites'}
								emptyLabel={group.emptyLabel}
								onConsider={(event) => handleWebsiteConsider(group.id, event)}
								onFinalize={(event) => handleWebsiteFinalize(group.id, event)}
							>
								{#snippet row(item)}
									{const site = $derived(websiteById.get(item.rowId))}
									{#if site}
										<div class="min-w-0 flex-1">
											<div class="truncate font-medium">{site.title}</div>
											<div class="truncate text-xs text-muted-foreground">
												{site.url.replace(/^https?:\/\/|\/$/g, '')}
											</div>
										</div>
										<form
											method="POST"
											action="?/toggleWebsiteHidden"
											{@attach fromAction(enhance, () => stayOnPage)}
										>
											<input type="hidden" name="id" value={site.id} />
											<input type="hidden" name="hidden" value={(!site.hidden).toString()} />
											<Button
												type="submit"
												variant="ghost"
												size="icon-sm"
												aria-label={site.hidden ? 'Show' : 'Hide'}
											>
												{#if site.hidden}<EyeOff />{:else}<Eye />{/if}
											</Button>
										</form>
										<a
											href={resolve(`admin/websites/${site.id}`)}
											class={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
											aria-label="Edit"
										>
											<Pencil />
										</a>
										<form
											method="POST"
											action="?/deleteWebsite"
											{@attach fromAction(enhance, () => stayOnPage)}
										>
											<input type="hidden" name="id" value={site.id} />
											<Button
												type="submit"
												variant="ghost"
												size="icon-sm"
												class="hover:text-destructive"
												aria-label="Delete"
											>
												<Trash2 />
											</Button>
										</form>
									{/if}
								{/snippet}
							</AdminSortableList>
						</section>
					{/each}
				</div>
			</Tabs.Content>

			<!-- Projects -->
			<Tabs.Content value="projects" class="space-y-4 pt-2">
				<div class={toolbar}>
					<form
						method="POST"
						action="?/setAllProjectsHidden"
						{@attach fromAction(enhance, () => stayOnPage)}
					>
						<input type="hidden" name="hidden" value={(!allHidden).toString()} />
						<Button type="submit" variant="outline">
							{#if allHidden}
								<Eye class="size-4" />
								<span>Show all<span class="max-sm:sr-only">&nbsp;projects</span></span>
							{:else}
								<EyeOff class="size-4" />
								<span>Hide all<span class="max-sm:sr-only">&nbsp;projects</span></span>
							{/if}
						</Button>
					</form>
					<form
						method="POST"
						action="?/resetProjectOrder"
						{@attach fromAction(enhance, () => () => {
							return async ({ result, update }) => {
								await update({ navigate: false });
								projectOrder = null;
								if (result.type === 'success') toast.success('Project order reset.');
								else toast.error('Resetting the project order failed.');
							};
						})}
					>
						<Button type="submit" variant="outline" disabled={savingReorder === 'projects'}>
							<RotateCcw class="size-4" /> Reset order
						</Button>
					</form>
					<form
						method="POST"
						action="?/syncNow"
						{@attach fromAction(enhance, () => () => {
							syncing = true;
							toast.dismiss(toastIds.projectSync);
							return async ({ result, update }) => {
								try {
									if (result.type === 'success') {
										const synced = (result.data?.synced as number | undefined) ?? 0;

										toast.success(`Synced ${synced} projects.`, { id: toastIds.projectSync });
									} else {
										toast.error('Sync failed. Check server logs.', {
											id: toastIds.projectSync
										});
									}
									await update({ navigate: false });
								} finally {
									syncing = false;
								}
							};
						})}
					>
						<Button type="submit" disabled={syncing}>
							<RefreshCw class={['size-4', syncing && 'animate-spin']} />
							{syncing ? 'Syncing…' : 'Sync now'}
						</Button>
					</form>
				</div>
				<AdminSortableList
					items={projectItems}
					label="Projects"
					zoneType="admin-projects"
					disabled={savingReorder === 'projects'}
					emptyLabel="No projects synced yet"
					onConsider={handleProjectConsider}
					onFinalize={handleProjectFinalize}
				>
					{#snippet row(item)}
						{const project = $derived(projectById.get(item.rowId))}
						{#if project}
							<div class="min-w-0 flex-1">
								<div class="sm:flex sm:items-center sm:gap-2">
									<div class="truncate font-medium">{project.name}</div>
									<div class="flex items-center gap-1 max-sm:mt-0.5 sm:shrink-0 sm:gap-2">
										<span
											class="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground max-sm:mr-1"
										>
											<Star class="size-3" />{project.stars}
										</span>
										{#if project.language}
											<Badge variant="secondary" class="min-w-0 shrink">
												<span class="truncate">{project.language}</span>
											</Badge>
										{/if}
										{#if project.archived}
											<Badge variant="warning" class="max-sm:px-1.5">
												<Archive class="size-3" /><span class="max-sm:sr-only">Archived</span>
											</Badge>
										{/if}
										{#if project.private}
											<Badge variant="secondary" class="max-sm:px-1.5">
												<Lock class="size-3" /><span class="max-sm:sr-only">Private</span>
											</Badge>
										{/if}
									</div>
								</div>
								<div class="truncate text-xs text-muted-foreground max-sm:hidden">
									{project.descriptionOverride ?? project.description ?? '—'}
								</div>
							</div>
							<form
								method="POST"
								action="?/toggleProjectFavorite"
								{@attach fromAction(enhance, () => stayOnPage)}
							>
								<input type="hidden" name="id" value={project.id} />
								<input type="hidden" name="favorite" value={(!project.favorite).toString()} />
								<Button
									type="submit"
									variant="ghost"
									size="icon-sm"
									aria-label={project.favorite ? 'Remove from favorites' : 'Add to favorites'}
								>
									<Heart class={project.favorite ? 'fill-current text-favorite' : undefined} />
								</Button>
							</form>
							<form
								method="POST"
								action="?/toggleProjectHidden"
								{@attach fromAction(enhance, () => stayOnPage)}
							>
								<input type="hidden" name="id" value={project.id} />
								<input type="hidden" name="hidden" value={(!project.hidden).toString()} />
								<Button
									type="submit"
									variant="ghost"
									size="icon-sm"
									aria-label={project.hidden ? 'Show' : 'Hide'}
								>
									{#if project.hidden}<EyeOff />{:else}<Eye />{/if}
								</Button>
							</form>
							<a
								href={resolve(`admin/projects/${project.id}`)}
								class={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
								aria-label="Edit"
							>
								<Pencil />
							</a>
						{/if}
					{/snippet}
				</AdminSortableList>
			</Tabs.Content>

			<!-- Cities -->
			<Tabs.Content value="cities" class="space-y-4 pt-2">
				<div class={toolbar}>
					<a href={resolve('admin/cities')} class={buttonVariants()}>
						<Plus class="size-4" />Add city
					</a>
				</div>
				<AdminSortableList
					items={cityItems}
					label="Cities"
					zoneType="admin-cities"
					disabled={savingReorder === 'cities'}
					emptyLabel="No cities yet"
					onConsider={handleCityConsider}
					onFinalize={handleCityFinalize}
				>
					{#snippet row(item)}
						{const c = $derived(cityById.get(item.rowId))}
						{#if c}
							<div class="min-w-0 flex-1">
								<div class="truncate font-medium">{c.name}</div>
								<div class="truncate text-xs text-muted-foreground">
									{c.timezone}<span class="max-sm:hidden"> · {c.latitude}, {c.longitude}</span>
								</div>
							</div>
							<form
								method="POST"
								action="?/toggleCityHidden"
								{@attach fromAction(enhance, () => stayOnPage)}
							>
								<input type="hidden" name="id" value={c.id} />
								<input type="hidden" name="hidden" value={(!c.hidden).toString()} />
								<Button
									type="submit"
									variant="ghost"
									size="icon-sm"
									aria-label={c.hidden ? 'Show' : 'Hide'}
								>
									{#if c.hidden}<EyeOff />{:else}<Eye />{/if}
								</Button>
							</form>
							<a
								href={resolve(`admin/cities/${c.id}`)}
								class={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
								aria-label="Edit"
							>
								<Pencil />
							</a>
							<form
								method="POST"
								action="?/deleteCity"
								{@attach fromAction(enhance, () => stayOnPage)}
							>
								<input type="hidden" name="id" value={c.id} />
								<Button
									type="submit"
									variant="ghost"
									size="icon-sm"
									class="hover:text-destructive"
									aria-label="Delete"
								>
									<Trash2 />
								</Button>
							</form>
						{/if}
					{/snippet}
				</AdminSortableList>
			</Tabs.Content>

			<!-- Markets -->
			<Tabs.Content value="markets" class="space-y-4 pt-2">
				<div class={toolbar}>
					<form
						method="POST"
						action="?/importSupportedMarkets"
						{@attach fromAction(enhance, () => () => {
							importingMarkets = true;
							toast.dismiss(toastIds.marketImport);
							return async ({ result, update }) => {
								try {
									if (result.type === 'success') {
										const imported = (result.data?.imported as number | undefined) ?? 0;
										if (imported === 0) {
											toast.info('All canonical markets are already configured.', {
												id: toastIds.marketImport
											});
										} else {
											toast.success(`Imported ${imported} canonical markets.`, {
												id: toastIds.marketImport
											});
										}
									} else {
										toast.error('Market import failed. Check server logs.', {
											id: toastIds.marketImport
										});
									}
									await update({ navigate: false });
								} finally {
									importingMarkets = false;
								}
							};
						})}
					>
						<Button type="submit" variant="outline" disabled={importingMarkets}>
							<RefreshCw class={['size-4', importingMarkets && 'animate-spin']} />
							{#if importingMarkets}
								Importing…
							{:else}
								<span>Import all<span class="max-sm:sr-only">&nbsp;canonical markets</span></span>
							{/if}
						</Button>
					</form>

					<a href={resolve('admin/markets')} class={buttonVariants()}>
						<Plus class="size-4" />Add market
					</a>
				</div>
				<AdminSortableList
					items={marketItems}
					label="Markets"
					zoneType="admin-markets"
					disabled={savingReorder === 'markets'}
					emptyLabel="No markets configured"
					onConsider={handleMarketConsider}
					onFinalize={handleMarketFinalize}
				>
					{#snippet row(item)}
						{const market = $derived(marketById.get(item.rowId))}
						{#if market}
							<div class="min-w-0 flex-1">
								<div class="truncate font-medium">{market.market.title}</div>
								<div class="truncate text-xs text-muted-foreground">
									{market.market.city}, {market.market.country}
								</div>
							</div>
							<form
								method="POST"
								action="?/toggleMarketHidden"
								{@attach fromAction(enhance, () => stayOnPage)}
							>
								<input type="hidden" name="id" value={market.id} />
								<input type="hidden" name="hidden" value={(!market.hidden).toString()} />
								<Button
									type="submit"
									variant="ghost"
									size="icon-sm"
									aria-label={market.hidden ? 'Show' : 'Hide'}
								>
									{#if market.hidden}<EyeOff />{:else}<Eye />{/if}
								</Button>
							</form>
							<a
								href={resolve(`admin/markets/${market.id}`)}
								class={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
								aria-label="Edit"
							>
								<Pencil />
							</a>
							<form
								method="POST"
								action="?/deleteMarket"
								{@attach fromAction(enhance, () => stayOnPage)}
							>
								<input type="hidden" name="id" value={market.id} />
								<Button
									type="submit"
									variant="ghost"
									size="icon-sm"
									class="hover:text-destructive"
									aria-label="Delete"
								>
									<Trash2 />
								</Button>
							</form>
						{/if}
					{/snippet}
				</AdminSortableList>
			</Tabs.Content>
		</Tabs.Root>
	</main>
</div>
