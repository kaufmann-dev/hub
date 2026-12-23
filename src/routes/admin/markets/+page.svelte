<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import { resolve } from '$app/paths';
	import { superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import { ArrowLeft } from '@lucide/svelte';
	import { marketCreateSchema } from '#lib/schemas.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { NativeSelect } from '#lib/components/ui/native-select/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// svelte-ignore state_referenced_locally (Superforms is initialized once from page load data.)
	const form = superForm(data.form, { validators: zod4Client(marketCreateSchema) });
	const { form: formData, enhance } = form;

	function optionLabel(market: PageData['availableMarkets'][number]): string {
		return `${market.title} · ${market.city}, ${market.country}`;
	}

	let selectedMarket = $derived(
		data.availableMarkets.find((market) => String(market.id) === $formData.supportedMarketId)
	);
</script>

<svelte:head><title>Add market · Admin</title></svelte:head>

<div class="min-h-svh bg-background text-foreground">
	<main class="mx-auto max-w-xl px-4 py-8">
		<div class="mb-6 flex items-center gap-3">
			<a
				href={resolve('admin?tab=markets')}
				class={buttonVariants({ variant: 'ghost', size: 'icon' })}
				aria-label="Back"
			>
				<ArrowLeft />
			</a>
			<h1 class="text-2xl font-semibold">Add market</h1>
		</div>

		{#if data.availableMarkets.length}
			<form method="POST" {@attach fromAction(enhance)} class="space-y-4">
				<Form.Field {form} name="supportedMarketId">
					<Form.Control>
						{#snippet children({ props })}
							<Form.Label>Exchange</Form.Label>
							<NativeSelect {...props} bind:value={$formData.supportedMarketId} class="w-full">
								<option value="">Select an exchange</option>
								{#each data.availableMarkets as market (market.id)}
									<option value={String(market.id)}>{optionLabel(market)}</option>
								{/each}
							</NativeSelect>
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>

				<Form.Field {form} name="hidden">
					<div class="flex items-center justify-between rounded-lg border p-3">
						<Form.Control>
							{#snippet children({ props })}
								<Form.Label>Hidden from hub</Form.Label>
								<Switch {...props} bind:checked={$formData.hidden} />
							{/snippet}
						</Form.Control>
					</div>
					<Form.FieldErrors />
				</Form.Field>

				{#if selectedMarket}
					<div class="rounded-lg border bg-card p-3 text-sm">
						<p class="font-medium">{selectedMarket.title}</p>
						<p class="mt-1 text-muted-foreground">
							{selectedMarket.city}, {selectedMarket.country}
						</p>
					</div>
				{/if}

				<div class="flex gap-2">
					<Form.Button>Create</Form.Button>

					<a href={resolve('admin?tab=markets')} class={buttonVariants({ variant: 'outline' })}>
						Cancel
					</a>
				</div>
			</form>
		{:else}
			<div class="rounded-lg border p-4">
				<p class="text-sm text-muted-foreground">
					All canonical exchanges are already configured in the watchlist.
				</p>
				<a
					href={resolve('admin?tab=markets')}
					class={buttonVariants({ variant: 'outline', class: 'mt-4' })}
				>
					Back to markets
				</a>
			</div>
		{/if}
	</main>
</div>
