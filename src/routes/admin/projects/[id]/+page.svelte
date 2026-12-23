<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import { superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import { Star } from '@lucide/svelte';
	import { projectSchema } from '#lib/schemas.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import AdminPanel from '#lib/components/admin/AdminPanel.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// svelte-ignore state_referenced_locally (Superforms is initialized once from page load data.)
	const form = superForm(data.form, { validators: zod4Client(projectSchema) });
	const { form: formData, enhance } = form;
</script>

<svelte:head><title>Edit project · Admin</title></svelte:head>

<div class="min-h-svh bg-background text-foreground">
	<main class="mx-auto max-w-xl space-y-6 px-4 py-6">
		<AdminPanel title={data.project.name} backHref="/admin?tab=projects">
			{#snippet details()}
				<span class="flex items-center gap-2">
					<a
						href={data.project.url}
						target="_blank"
						rel="noopener noreferrer"
						class="truncate text-primary-ink hover:text-foreground hover:underline"
					>
						{data.project.fullName}
					</a>
					<span class="inline-flex items-center gap-1 tabular-nums">
						<Star class="size-3" />{data.project.stars}
					</span>
				</span>
			{/snippet}
			<form method="POST" {@attach fromAction(enhance)}>
				<div class="space-y-5 px-6 py-4">
					<Form.Field {form} name="descriptionOverride">
						<Form.Control>
							{#snippet children({ props })}
								<Form.Label>Description override</Form.Label>
								<Textarea
									{...props}
									placeholder={data.project.description ?? 'Custom description shown on the hub'}
									bind:value={$formData.descriptionOverride}
								/>
							{/snippet}
						</Form.Control>
						<Form.Description>Leave empty to use the synced GitHub description.</Form.Description>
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
					<a href="/admin?tab=projects" class={buttonVariants({ variant: 'secondary' })}>Cancel</a>
					<Form.Button>Save</Form.Button>
				</div>
			</form>
		</AdminPanel>
	</main>
</div>
