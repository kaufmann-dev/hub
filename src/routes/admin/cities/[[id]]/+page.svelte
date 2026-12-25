<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import { enhance as enhanceAction } from '$app/forms';
	import { superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import { ChevronsUpDown } from '@lucide/svelte';
	import { citySchema } from '#lib/schemas.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import * as Command from '#lib/components/ui/command/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import AdminPanel from '#lib/components/admin/AdminPanel.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import type { PageData } from './$types';

	type CitySuggestion = {
		id: number;
		name: string;
		country: string;
		admin1?: string;
		timezone: string;
		latitude: number;
		longitude: number;
		label: string;
	};

	let { data }: { data: PageData } = $props();

	// svelte-ignore state_referenced_locally (Superforms is initialized once from page load data.)
	const form = superForm(data.form, { validators: zod4Client(citySchema) });
	const { form: formData, enhance } = form;

	let open = $state(false);
	let searchQuery = $state($formData.name ?? '');
	let selectedLabel = $state($formData.name ?? '');
	let suggestions = $state.raw<CitySuggestion[]>([]);
	let searchStatus = $state<'idle' | 'loading' | 'error'>('idle');
	let searchError = $state('');
	let searchTimer: ReturnType<typeof setTimeout> | undefined;
	let searchAbortController: AbortController | undefined;
	let searchRequestId = 0;

	let hasCityDetails = $derived(
		($formData.name ?? '').trim().length > 0 &&
			($formData.timezone ?? '').trim().length > 0 &&
			Number.isFinite($formData.latitude) &&
			Number.isFinite($formData.longitude)
	);

	let triggerLabel = $derived(selectedLabel || searchQuery || 'Search city');

	function hiddenNumberValue(value: number | undefined): string {
		return Number.isFinite(value) ? String(value) : '';
	}

	function clearSelectedCity(name: string) {
		selectedLabel = '';
		$formData.name = name.trim();
		$formData.timezone = '';
		$formData.latitude = Number.NaN;
		$formData.longitude = Number.NaN;
	}

	function scheduleSearch(value: string) {
		if (searchTimer) clearTimeout(searchTimer);
		searchAbortController?.abort();
		searchRequestId += 1;

		const query = value.trim();
		if (query.length < 2) {
			suggestions = [];
			searchStatus = 'idle';
			searchError = '';
			return;
		}

		searchStatus = 'loading';
		searchError = '';
		searchTimer = setTimeout(() => {
			void searchCities(query);
		}, 200);
	}

	function handleSearchInput(event: Event) {
		const target = event.currentTarget;
		if (!(target instanceof HTMLInputElement)) return;

		searchQuery = target.value;
		if (searchQuery !== selectedLabel) {
			clearSelectedCity(searchQuery);
		}
		scheduleSearch(searchQuery);
	}

	async function searchCities(query: string) {
		const requestId = ++searchRequestId;
		searchAbortController = new AbortController();

		try {
			const response = await fetch(`/admin/api/city-search?q=${encodeURIComponent(query)}`, {
				signal: searchAbortController.signal
			});
			const payload = (await response.json()) as {
				suggestions?: CitySuggestion[];
				error?: string;
			};

			if (requestId !== searchRequestId) return;

			if (!response.ok) {
				throw new Error(payload.error ?? 'City search failed');
			}

			suggestions = payload.suggestions ?? [];
			searchStatus = 'idle';
			searchError = '';
		} catch (error) {
			if (error instanceof DOMException && error.name === 'AbortError') return;
			if (requestId !== searchRequestId) return;

			suggestions = [];
			searchStatus = 'error';
			searchError = error instanceof Error ? error.message : 'City search failed';
		}
	}

	function selectSuggestion(suggestion: CitySuggestion) {
		if (searchTimer) clearTimeout(searchTimer);
		searchAbortController?.abort();
		searchRequestId += 1;
		selectedLabel = suggestion.label;
		searchQuery = suggestion.label;
		$formData.name = suggestion.name;
		$formData.timezone = suggestion.timezone;
		$formData.latitude = suggestion.latitude;
		$formData.longitude = suggestion.longitude;
		suggestions = [];
		searchStatus = 'idle';
		searchError = '';
		open = false;
	}
</script>

<svelte:head><title>{data.isEdit ? 'Edit city' : 'Add city'} · Admin</title></svelte:head>

<div class="min-h-svh bg-background text-foreground">
	<main class="mx-auto max-w-xl space-y-6 px-4 py-6">
		<AdminPanel title={data.isEdit ? 'Edit city' : 'Add city'} backHref="/admin?tab=cities">
			<form method="POST" action="?/save" {@attach fromAction(enhance)}>
				<div class="space-y-5 px-6 py-4">
					<Form.Field {form} name="name">
						<Form.Control>
							{#snippet children({ props })}
								<Form.Label>City</Form.Label>
								<input type="hidden" name={props.name} value={$formData.name ?? ''} />
								<Popover.Root bind:open>
									<Popover.Trigger
										id={props.id}
										class={buttonVariants({
											variant: 'secondary',
											class: 'w-full justify-between rounded-md bg-input px-3 font-normal'
										})}
										role="combobox"
										aria-expanded={open}
										aria-invalid={props['aria-invalid']}
									>
										<span class={['min-w-0 truncate', !hasCityDetails && 'text-muted-foreground']}>
											{triggerLabel}
										</span>
										<ChevronsUpDown class="size-4 shrink-0 text-muted-foreground" />
									</Popover.Trigger>
									<Popover.Content align="start" class="w-[min(28rem,calc(100vw-2rem))] p-2">
										<div class="space-y-2">
											<Input
												value={searchQuery}
												placeholder="Search city..."
												aria-label="Search city"
												autocomplete="off"
												oninput={handleSearchInput}
											/>
											<Command.Root shouldFilter={false} class="rounded-none p-0">
												<Command.List>
													{#if searchStatus === 'loading'}
														<Command.Loading class="px-2 py-3 text-sm text-muted-foreground">
															Searching cities...
														</Command.Loading>
													{:else if searchStatus === 'error'}
														<div class="px-2 py-3 text-sm text-destructive">{searchError}</div>
													{:else if searchQuery.trim().length < 2}
														<Command.Empty>Type at least 2 characters.</Command.Empty>
													{:else if suggestions.length === 0}
														<Command.Empty>No cities found.</Command.Empty>
													{:else}
														<Command.Group heading="Cities">
															{#each suggestions as suggestion (suggestion.id)}
																<Command.Item
																	value={suggestion.label}
																	onSelect={() => selectSuggestion(suggestion)}
																>
																	<div class="min-w-0">
																		<div class="truncate font-medium">{suggestion.label}</div>
																		<div class="truncate text-xs text-muted-foreground">
																			{suggestion.timezone}
																		</div>
																	</div>
																</Command.Item>
															{/each}
														</Command.Group>
													{/if}
												</Command.List>
											</Command.Root>
										</div>
									</Popover.Content>
								</Popover.Root>
							{/snippet}
						</Form.Control>
						<Form.FieldErrors />
					</Form.Field>

					<input type="hidden" name="timezone" value={$formData.timezone ?? ''} />
					<input type="hidden" name="latitude" value={hiddenNumberValue($formData.latitude)} />
					<input type="hidden" name="longitude" value={hiddenNumberValue($formData.longitude)} />
				</div>
				<div class="flex justify-end gap-2 px-6 pt-2 pb-6">
					{#if data.isEdit}
						<Button type="submit" variant="destructive" form="delete-item" class="mr-auto">
							Delete
						</Button>
					{/if}
					<a href="/admin?tab=cities" class={buttonVariants({ variant: 'secondary' })}>Cancel</a>
					<Form.Button disabled={!hasCityDetails}>{data.isEdit ? 'Save' : 'Create'}</Form.Button>
				</div>
			</form>
			{#if data.isEdit}
				<form
					id="delete-item"
					method="POST"
					action="?/delete"
					{@attach fromAction(enhanceAction)}
				></form>
			{/if}
		</AdminPanel>
	</main>
</div>
