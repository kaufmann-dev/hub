<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import { enhance as enhanceAction } from '$app/forms';
	import { superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import { websiteSchema } from '#lib/schemas.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import AdminPanel from '#lib/components/admin/AdminPanel.svelte';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import IconOverrideForm from './IconOverrideForm.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// svelte-ignore state_referenced_locally (Superforms is initialized once from page load data.)
	const form = superForm(data.form, { validators: zod4Client(websiteSchema) });
	const { form: formData, enhance } = form;
	const kindLabel = $derived($formData.kind === 'third_party' ? 'Third-party' : 'Personal');
</script>

<svelte:head><title>{data.isEdit ? 'Edit website' : 'Add website'} · Admin</title></svelte:head>

<div class="min-h-svh bg-background text-foreground">
	<main class="mx-auto max-w-xl space-y-6 px-4 py-6">
		<AdminPanel title={data.isEdit ? 'Edit website' : 'Add website'} backHref="/admin?tab=websites">
			<form method="POST" action="?/save" {@attach fromAction(enhance)}>
				<div class="space-y-5 px-6 py-4">
					<Form.Field {form} name="title">
						<Form.Control>
							{#snippet children({ props })}
								<Form.Label>Title</Form.Label>
								<Input {...props} bind:value={$formData.title} />
							{/snippet}
						</Form.Control>
						<Form.FieldErrors />
					</Form.Field>

					<Form.Field {form} name="url">
						<Form.Control>
							{#snippet children({ props })}
								<Form.Label>URL</Form.Label>
								<Input
									{...props}
									type="url"
									placeholder="https://example.com"
									bind:value={$formData.url}
								/>
							{/snippet}
						</Form.Control>
						<Form.FieldErrors />
					</Form.Field>

					<Form.Field {form} name="description">
						<Form.Control>
							{#snippet children({ props })}
								<Form.Label>Description</Form.Label>
								<Textarea {...props} bind:value={$formData.description} />
							{/snippet}
						</Form.Control>
						<Form.FieldErrors />
					</Form.Field>

					<Form.Field {form} name="kind">
						<Form.Control>
							{#snippet children({ props })}
								<Form.Label>Kind</Form.Label>
								<Select.Root type="single" name={props.name} bind:value={$formData.kind}>
									<Select.Trigger
										id={props.id}
										class="w-full"
										aria-invalid={props['aria-invalid']}
										aria-describedby={props['aria-describedby']}
									>
										{kindLabel}
									</Select.Trigger>
									<Select.Content>
										<Select.Item value="personal" label="Personal">Personal</Select.Item>
										<Select.Item value="third_party" label="Third-party">Third-party</Select.Item>
									</Select.Content>
								</Select.Root>
							{/snippet}
						</Form.Control>
						<Form.FieldErrors />
					</Form.Field>
				</div>
				<div class="flex justify-end gap-2 px-6 pt-2 pb-6">
					{#if data.isEdit}
						<Button type="submit" variant="destructive" form="delete-item" class="mr-auto">
							Delete
						</Button>
					{/if}
					<a href="/admin?tab=websites" class={buttonVariants({ variant: 'secondary' })}>Cancel</a>
					<Form.Button>{data.isEdit ? 'Save' : 'Create'}</Form.Button>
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

		{#if data.isEdit}
			<IconOverrideForm
				iconForm={data.iconForm}
				websiteId={data.websiteId}
				iconVersion={data.iconVersion}
				hasIconOverride={data.hasIconOverride}
			/>
		{/if}
	</main>
</div>
