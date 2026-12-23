<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import { resolve } from '$app/paths';
	import { superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import { marketCreateSchema } from '#lib/schemas.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { NativeSelect } from '#lib/components/ui/native-select/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import AdminPanel from '#lib/components/admin/AdminPanel.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// svelte-ignore state_referenced_locally (Superforms is initialized once from page load data.)
	const form = superForm(data.form, { validators: zod4Client(marketCreateSchema) });
	const { form: formData, enhance } = form;

	function optionLabel(market: PageData['availableMarkets'][number]): string {
		return `${market.title} · ${market.city}, ${market.country}`;
	}
</script>

<svelte:head><title>Add market · Admin</title></svelte:head>

<div class="min-h-svh bg-background text-foreground">
	<main class="mx-auto max-w-xl space-y-6 px-4 py-6">
		<AdminPanel title="Add market" backHref={resolve('admin?tab=markets')}>
			{#if data.availableMarkets.length}
				<form method="POST" {@attach fromAction(enhance)}>
					<div class="space-y-5 px-6 py-4">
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
							<div class="flex items-center gap-3">
								<Form.Control>
									{#snippet children({ props })}
										<Switch {...props} bind:checked={$formData.hidden} />
										<Form.Label>Hidden from hub</Form.Label>
									{/snippet}
								</Form.Control>
							</div>
							<Form.FieldErrors />
						</Form.Field>
					</div>
					<div class="flex justify-end gap-2 px-6 pt-2 pb-6">
						<a href={resolve('admin?tab=markets')} class={buttonVariants({ variant: 'secondary' })}>
							Cancel
						</a>
						<Form.Button>Create</Form.Button>
					</div>
				</form>
			{:else}
				<p class="px-6 py-4 text-muted-foreground">
					All canonical exchanges are already configured in the watchlist.
				</p>
				<div class="flex justify-end gap-2 px-6 pt-2 pb-6">
					<a href={resolve('admin?tab=markets')} class={buttonVariants({ variant: 'secondary' })}>
						Back to markets
					</a>
				</div>
			{/if}
		</AdminPanel>
	</main>
</div>
