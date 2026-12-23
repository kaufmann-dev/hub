<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import { superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import { ArrowLeft, Star } from '@lucide/svelte';
	import { projectSchema } from '#lib/schemas.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// svelte-ignore state_referenced_locally (Superforms is initialized once from page load data.)
	const form = superForm(data.form, { validators: zod4Client(projectSchema) });
	const { form: formData, enhance } = form;
</script>

<svelte:head><title>Edit project · Admin</title></svelte:head>

<div class="min-h-svh bg-background text-foreground">
	<main class="mx-auto max-w-xl px-4 py-8">
		<div class="mb-2 flex items-center gap-3">
			<a
				href="/admin?tab=projects"
				class={buttonVariants({ variant: 'ghost', size: 'icon' })}
				aria-label="Back"
			>
				<ArrowLeft />
			</a>
			<h1 class="text-2xl font-semibold">{data.project.name}</h1>
		</div>
		<p
			class="mb-6 flex items-center gap-2 pl-11 text-sm text-muted-foreground pointer-coarse:pl-14"
		>
			<a
				href={data.project.url}
				target="_blank"
				rel="noopener noreferrer"
				class="text-brand hover:text-brand-strong hover:underline"
			>
				{data.project.fullName}
			</a>
			<span class="inline-flex items-center gap-1">
				<Star class="size-3" />{data.project.stars}
			</span>
		</p>

		<form method="POST" {@attach fromAction(enhance)} class="space-y-4">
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

			<div class="flex gap-2">
				<Form.Button>Save</Form.Button>
				<a href="/admin?tab=projects" class={buttonVariants({ variant: 'outline' })}>Cancel</a>
			</div>
		</form>
	</main>
</div>
