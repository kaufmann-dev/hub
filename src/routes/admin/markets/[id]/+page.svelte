<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import { enhance as enhanceAction } from '$app/forms';
	import { resolve } from '$app/paths';
	import { superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import { marketWatchlistSchema } from '#lib/schemas.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import AdminPanel from '#lib/components/admin/AdminPanel.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// svelte-ignore state_referenced_locally (Superforms is initialized once from page load data.)
	const form = superForm(data.form, { validators: zod4Client(marketWatchlistSchema) });
	const { form: formData, enhance } = form;
</script>

<svelte:head><title>Edit market · Admin</title></svelte:head>

<div class="min-h-svh bg-background text-foreground">
	<main class="mx-auto max-w-xl space-y-6 px-4 py-6">
		<AdminPanel title={data.market.market.title} backHref={resolve('admin?tab=markets')}>
			{#snippet details()}
				{data.market.market.city}, {data.market.market.country}
			{/snippet}
			<form method="POST" action="?/save" {@attach fromAction(enhance)}>
				<div class="space-y-5 px-6 py-4">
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
					<Button type="submit" variant="destructive" form="delete-item" class="mr-auto">
						Delete
					</Button>
					<a href={resolve('admin?tab=markets')} class={buttonVariants({ variant: 'secondary' })}>
						Cancel
					</a>
					<Form.Button>Save</Form.Button>
				</div>
			</form>
			<form
				id="delete-item"
				method="POST"
				action="?/delete"
				{@attach fromAction(enhanceAction)}
			></form>
		</AdminPanel>
	</main>
</div>
